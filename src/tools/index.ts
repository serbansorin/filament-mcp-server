import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { filamentV4Reference, filamentV5Reference, documentationSections, artisanCommands, relationshipTypes } from "../data/filament-reference.js";
import { PlanGenerator, generateQuickPlan } from "../lib/plan-generator.js";
import { discoverDocRoutes, fetchDocPage, getDocUrl, searchDocs } from "../lib/doc-fetcher.js";

const versionSchema = z.enum(["4.x", "5.x"]).default("5.x");
const componentSchema = z.string().min(1).describe("Component name (e.g., TextInput, Select)");
const descriptionSchema = z.string().min(5).describe("What you want to build");

function formatErrorMessage(title: string, error: unknown, suggestion?: string): string {
  const detail = error instanceof Error ? error.message : "Unknown error";
  const hint = suggestion ? `\n\nSuggestion: ${suggestion}` : "";
  return `# ${title}\n\n${detail}${hint}`;
}

type NamespaceVersionMap = Record<"4.x" | "5.x", string | null>;

const namespaceMap: Record<string, NamespaceVersionMap> = {
  model: { "4.x": "App\\Models", "5.x": "App\\Models" },
  resource: { "4.x": "App\\Filament\\Resources", "5.x": "App\\Filament\\Resources" },
  resource_page: { "4.x": "App\\Filament\\Resources\\{Resource}\\Pages", "5.x": "App\\Filament\\Resources\\{Resource}\\Pages" },
  custom_page: { "4.x": "App\\Filament\\Pages", "5.x": "App\\Filament\\Pages" },
  widget: { "4.x": "App\\Filament\\Widgets", "5.x": "App\\Filament\\Widgets" },
  relation_manager: { "4.x": "App\\Filament\\Resources\\{Resource}\\RelationManagers", "5.x": "App\\Filament\\Resources\\{Resource}\\RelationManagers" },
  form_component: { "4.x": "Filament\\Forms\\Components", "5.x": "Filament\\Forms\\Components" },
  schema_component: { "4.x": null, "5.x": "Filament\\Schemas\\Components" },
  schema_utility_get: { "4.x": null, "5.x": "Filament\\Schemas\\Components\\Utilities\\Get" },
  schema_utility_set: { "4.x": null, "5.x": "Filament\\Schemas\\Components\\Utilities\\Set" },
  table_column: { "4.x": "Filament\\Tables\\Columns", "5.x": "Filament\\Tables\\Columns" },
  table_filter: { "4.x": "Filament\\Tables\\Filters", "5.x": "Filament\\Tables\\Filters" },
  table_action: { "4.x": "Filament\\Tables\\Actions", "5.x": "Filament\\Tables\\Actions" },
  action: { "4.x": "Filament\\Actions", "5.x": "Filament\\Actions" },
  infolist_component: { "4.x": "Filament\\Infolists\\Components", "5.x": "Filament\\Infolists\\Components" },
  panel_provider: { "4.x": "App\\Providers\\Filament", "5.x": "App\\Providers\\Filament" },
};

const namespaceClassTypeSchema = z.enum([
  "model",
  "resource",
  "resource_page",
  "custom_page",
  "widget",
  "relation_manager",
  "form_component",
  "schema_component",
  "schema_utility_get",
  "schema_utility_set",
  "table_column",
  "table_filter",
  "table_action",
  "action",
  "infolist_component",
  "panel_provider",
]);

export function registerFilamentTools(server: McpServer): void {
  server.tool("filament_get_component", "Get detailed information about a Filament component", {
    component: componentSchema,
    version: versionSchema,
  }, async ({ component, version }) => {
    const reference = version === "4.x" ? filamentV4Reference : filamentV5Reference;
    for (const category of reference.categories) {
      const found = category.components.find(c => c.name.toLowerCase() === component.toLowerCase());
      if (found) {
        return { content: [{ type: "text", text: `# ${found.name}\n\n**Namespace:** \`${found.namespace}\`\n\n**Description:** ${found.description}\n\n**Docs:** ${found.docsUrl}\n\n**Examples:**\n\`\`\`php\n${found.examples?.join("\n") || "None"}\n\`\`\`` }] };
      }
    }
    return { content: [{ type: "text", text: `Component "${component}" not found.` }] };
  });

  server.tool("filament_list_components", "List all components in a category", {
    category: z.enum(["forms", "tables", "infolists", "actions", "schemas", "support"]),
    version: versionSchema,
  }, async ({ category, version }) => {
    const reference = version === "4.x" ? filamentV4Reference : filamentV5Reference;
    const found = reference.categories.find(c => c.slug.toLowerCase() === category.toLowerCase());
    if (!found) return { content: [{ type: "text", text: `Category "${category}" not found.` }] };
    return { content: [{ type: "text", text: `# ${found.name} Components\n\n${found.components.map(c => `- **${c.name}**: ${c.description}`).join("\n")}` }] };
  });

  server.tool("filament_get_namespace", "Get the correct namespace for a Filament class", {
    classType: namespaceClassTypeSchema,
    version: versionSchema,
  }, async ({ classType, version }) => {
    const namespace = namespaceMap[classType]?.[version] ?? null;

    if (!namespace) {
      return {
        content: [{
          type: "text",
          text: `# Namespace for ${classType}\n\nNot available in Filament ${version}.`,
        }],
      };
    }

    return {
      content: [{
        type: "text",
        text: `# Namespace for ${classType}\n\nVersion: ${version}\nNamespace: \`${namespace}\``,
      }],
    };
  });

  server.tool("filament_generate_plan", "Generate a Filament implementation plan", {
    description: descriptionSchema,
    version: versionSchema,
    models: z.array(z.object({
      name: z.string(),
      attributes: z.array(z.object({ name: z.string(), type: z.string(), required: z.boolean().optional() })).optional(),
      relationships: z.array(z.object({ type: z.string(), related: z.string() })).optional(),
    })).optional(),
  }, async ({ description, version, models }) => {
    try {
      const generator = new PlanGenerator(version);
      if (models && models.length > 0) {
        const plan = await generator.generatePlan({
          name: description,
          description,
          filamentVersion: version,
          models: models.map(m => ({
            name: m.name,
            attributes: m.attributes || [{ name: "name", type: "string", required: true }],
            relationships: m.relationships || [],
            traits: ["SoftDeletes"],
          })),
          resources: models.map(m => ({
            model: m.name,
            form: { sections: [{ title: "Details", fields: (m.attributes || []).map(a => ({ name: a.name, component: "TextInput", validation: a.required ? ["required"] : [], config: [] })) }] },
            table: { columns: (m.attributes || []).map(a => ({ name: a.name, component: "TextColumn", config: [] })) },
          })),
        });
        return { content: [{ type: "text", text: plan }] };
      }

      const plan = await generateQuickPlan(description, version);
      return { content: [{ type: "text", text: plan }] };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: formatErrorMessage("Plan Generation Failed", error, "Try a shorter description or provide explicit model names."),
        }],
      };
    }
  });

  server.tool("filament_get_commands", "Get Filament artisan commands", {
    version: versionSchema,
  }, async ({ version }) => {
    const commands = version === "4.x" ? artisanCommands.v4 : artisanCommands.v5;
    return { content: [{ type: "text", text: `# Filament ${version} Commands\n\n\`\`\`bash\n${commands.map(c => `${c.command}  # ${c.description}`).join("\n")}\n\`\`\`` }] };
  });

  server.tool("filament_get_relationships", "Get Laravel relationship types", {}, async () => {
    return { content: [{ type: "text", text: `# Relationship Types\n\n${relationshipTypes.map(r => `## ${r.type}\n${r.description}\n\`\`\`php\n${r.example}\n\`\`\`\nRelationManager: ${r.relationManager ? "Yes" : "No"}`).join("\n\n")}` }] };
  });

  server.tool("filament_get_docs", "Fetch documentation from filamentphp.com", {
    category: z.string().min(1),
    section: z.string().min(1),
    version: versionSchema,
  }, async ({ category, section, version }) => {
    try {
      const doc = await fetchDocPage(version, category, section);
      if (!doc) {
        return {
          content: [{
            type: "text",
            text: `# Documentation Not Found\n\nAttempted URL: ${getDocUrl(version, category, section)}\n\nTry using \`filament_list_docs\` to see known sections, or \`filament_discover_docs\` for live routes.`,
          }],
        };
      }

      return { content: [{ type: "text", text: `# ${doc.title}\n\nURL: ${doc.url}\n\n${doc.sections.map(s => `## ${s.title}\n\n${s.content}`).join("\n\n")}` }] };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: formatErrorMessage("Documentation Fetch Failed", error, "Retry later or query a different category/section."),
        }],
      };
    }
  });

  server.tool("filament_list_docs", "List documentation sections", {
    version: versionSchema,
  }, async ({ version }) => {
    const sections = version === "4.x" ? documentationSections.v4 : documentationSections.v5;
    return { content: [{ type: "text", text: `# Docs Index (${version})\n\n${sections.map(s => `## ${s.category}\n${s.sections.map(sec => `- ${sec}`).join("\n")}`).join("\n\n")}` }] };
  });

  server.tool("filament_discover_docs", "Discover live documentation routes from filamentphp.com", {
    version: versionSchema,
  }, async ({ version }) => {
    try {
      const routes = await discoverDocRoutes(version);

      if (routes.length === 0) {
        return {
          content: [{
            type: "text",
            text: "# No Live Routes Found\n\nCould not discover documentation routes right now. Use `filament_list_docs` for fallback static sections.",
          }],
        };
      }

      return {
        content: [{
          type: "text",
          text: `# Live Docs Routes (${version})\n\n${routes.map((route) => `- ${route.category}/${route.section} → ${route.url}`).join("\n")}`,
        }],
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: formatErrorMessage("Docs Route Discovery Failed", error, "Try again shortly or use `filament_list_docs`."),
        }],
      };
    }
  });

  server.tool("filament_search_docs", "Search Filament docs and return exact section matches", {
    query: z.string().min(2),
    version: versionSchema,
    maxResults: z.number().int().min(1).max(20).default(5),
  }, async ({ query, version, maxResults }) => {
    try {
      const matches = await searchDocs(query, version, maxResults);

      if (matches.length === 0) {
        return {
          content: [{
            type: "text",
            text: `# No Matches\n\nNo documentation matches found for "${query}" in Filament ${version}.`,
          }],
        };
      }

      return {
        content: [{
          type: "text",
          text: `# Search Results for "${query}"\n\n${matches.map((match, index) => `${index + 1}. **${match.title}**\n   - Section: ${match.sectionTitle}\n   - URL: ${match.url}\n   - Snippet: ${match.snippet}`).join("\n\n")}`,
        }],
      };
    } catch (error) {
      return {
        content: [{
          type: "text",
          text: formatErrorMessage("Docs Search Failed", error, "Try fewer words or a more specific component name."),
        }],
      };
    }
  });
}
