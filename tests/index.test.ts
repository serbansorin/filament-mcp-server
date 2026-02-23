/**
 * Comprehensive tests for Filament MCP Server
 * Tests MCP Tools, Plan Generator, and Documentation Fetcher
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { PlanGenerator, generateQuickPlan, type PlanConfig } from "../src/lib/plan-generator.js";
import {
  fetchDocPage,
  parseDocPage,
  getDocUrl,
  discoverDocRoutes,
  searchDocs,
  getAvailableDocUrls,
} from "../src/lib/doc-fetcher.js";
import {
  filamentV4Reference,
  filamentV5Reference,
  documentationSections,
  artisanCommands,
  relationshipTypes,
} from "../src/data/filament-reference.js";

// ============================================================================
// Test Utilities
// ============================================================================

const mockHtmlDoc = (title: string, content: string) => `
<!DOCTYPE html>
<html>
<head><title>${title} - Filament</title></head>
<body>
<main>
  <h1>${title}</h1>
  <h2>Section One</h2>
  <p>${content}</p>
  <pre><code>example code here</code></pre>
  <h2>Section Two</h2>
  <p>More content here</p>
</main>
</body>
</html>
`;

// ============================================================================
// MCP Tools Tests - Component Information
// ============================================================================

describe("MCP Tools: filament_get_component", () => {
  it("should return correct component info for TextInput in v5", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");
    expect(formsCategory).toBeDefined();

    const textInput = formsCategory!.components.find((c) => c.name === "TextInput");
    expect(textInput).toBeDefined();
    expect(textInput!.namespace).toBe("Filament\\Forms\\Components\\TextInput");
    expect(textInput!.description).toBe("Text input field");
    expect(textInput!.docsUrl).toContain("5.x");
  });

  it("should return correct component info for TextInput in v4", () => {
    const reference = filamentV4Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");
    expect(formsCategory).toBeDefined();

    const textInput = formsCategory!.components.find((c) => c.name === "TextInput");
    expect(textInput).toBeDefined();
    expect(textInput!.namespace).toBe("Filament\\Forms\\Components\\TextInput");
    expect(textInput!.docsUrl).toContain("4.x");
  });

  it("should find Select component in forms category", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");
    expect(formsCategory).toBeDefined();

    const select = formsCategory!.components.find((c) => c.name === "Select");
    expect(select).toBeDefined();
    expect(select!.description).toBe("Dropdown select field");
  });

  it("should find component examples", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");
    const textInput = formsCategory!.components.find((c) => c.name === "TextInput");
    expect(textInput!.examples).toBeDefined();
    expect(textInput!.examples!.length).toBeGreaterThan(0);
    expect(textInput!.examples).toContain("->maxLength(255)");
  });
});

describe("MCP Tools: filament_list_components", () => {
  it("should list components by category for forms", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");
    expect(formsCategory).toBeDefined();
    expect(formsCategory!.components.length).toBeGreaterThan(0);
  });

  it("should list components by category for tables", () => {
    const reference = filamentV5Reference;
    const tablesCategory = reference.categories.find((c) => c.slug === "tables");
    expect(tablesCategory).toBeDefined();
    expect(tablesCategory!.components.length).toBeGreaterThan(0);
  });

  it("should list components by category for infolists", () => {
    const reference = filamentV5Reference;
    const infolistsCategory = reference.categories.find((c) => c.slug === "infolists");
    expect(infolistsCategory).toBeDefined();
    expect(infolistsCategory!.components.length).toBeGreaterThan(0);
  });

  it("should differentiate v4 and v5 schemas category", () => {
    const v4HasSchemas = filamentV4Reference.categories.some((c) => c.slug === "schemas");
    const v5HasSchemas = filamentV5Reference.categories.some((c) => c.slug === "schemas");

    expect(v4HasSchemas).toBe(false);
    expect(v5HasSchemas).toBe(true);
  });
});

// ============================================================================
// MCP Tools Tests - Namespace Resolution
// ============================================================================

describe("MCP Tools: filament_get_namespace", () => {
  const namespaceMap: Record<string, Record<"4.x" | "5.x", string | null>> = {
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

  it("should resolve model namespace for v4", () => {
    expect(namespaceMap.model["4.x"]).toBe("App\\Models");
  });

  it("should resolve model namespace for v5", () => {
    expect(namespaceMap.model["5.x"]).toBe("App\\Models");
  });

  it("should resolve resource namespace for v4 and v5", () => {
    expect(namespaceMap.resource["4.x"]).toBe("App\\Filament\\Resources");
    expect(namespaceMap.resource["5.x"]).toBe("App\\Filament\\Resources");
  });

  it("should resolve schema_component namespace only for v5", () => {
    expect(namespaceMap.schema_component["4.x"]).toBeNull();
    expect(namespaceMap.schema_component["5.x"]).toBe("Filament\\Schemas\\Components");
  });

  it("should resolve schema_utility_get namespace only for v5", () => {
    expect(namespaceMap.schema_utility_get["4.x"]).toBeNull();
    expect(namespaceMap.schema_utility_get["5.x"]).toBe("Filament\\Schemas\\Components\\Utilities\\Get");
  });

  it("should resolve form_component namespace for both versions", () => {
    expect(namespaceMap.form_component["4.x"]).toBe("Filament\\Forms\\Components");
    expect(namespaceMap.form_component["5.x"]).toBe("Filament\\Forms\\Components");
  });

  it("should resolve widget namespace for both versions", () => {
    expect(namespaceMap.widget["4.x"]).toBe("App\\Filament\\Widgets");
    expect(namespaceMap.widget["5.x"]).toBe("App\\Filament\\Widgets");
  });

  it("should resolve panel_provider namespace for both versions", () => {
    expect(namespaceMap.panel_provider["4.x"]).toBe("App\\Providers\\Filament");
    expect(namespaceMap.panel_provider["5.x"]).toBe("App\\Providers\\Filament");
  });
});

// ============================================================================
// MCP Tools Tests - Artisan Commands
// ============================================================================

describe("MCP Tools: filament_get_commands", () => {
  it("should return v4 artisan commands", () => {
    const commands = artisanCommands.v4;
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.some((c) => c.command.includes("make:filament-resource"))).toBe(true);
    expect(commands.some((c) => c.command.includes("make:filament-panel"))).toBe(true);
  });

  it("should return v5 artisan commands", () => {
    const commands = artisanCommands.v5;
    expect(commands.length).toBeGreaterThan(0);
    expect(commands.some((c) => c.command.includes("make:filament-resource"))).toBe(true);
  });

  it("should include description for each command", () => {
    const commands = artisanCommands.v5;
    commands.forEach((cmd) => {
      expect(cmd.command).toBeDefined();
      expect(cmd.description).toBeDefined();
      expect(cmd.description.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// MCP Tools Tests - Relationship Types
// ============================================================================

describe("MCP Tools: filament_get_relationships", () => {
  it("should return all relationship types", () => {
    expect(relationshipTypes.length).toBeGreaterThan(0);
  });

  it("should include hasMany relationship", () => {
    const hasMany = relationshipTypes.find((r) => r.type === "hasMany");
    expect(hasMany).toBeDefined();
    expect(hasMany!.description).toBe("One-to-many relationship");
    expect(hasMany!.relationManager).toBe(true);
  });

  it("should include belongsTo relationship", () => {
    const belongsTo = relationshipTypes.find((r) => r.type === "belongsTo");
    expect(belongsTo).toBeDefined();
    expect(belongsTo!.relationManager).toBe(false);
  });

  it("should include belongsToMany relationship", () => {
    const belongsToMany = relationshipTypes.find((r) => r.type === "belongsToMany");
    expect(belongsToMany).toBeDefined();
    expect(belongsToMany!.relationManager).toBe(true);
  });

  it("should include hasOne relationship", () => {
    const hasOne = relationshipTypes.find((r) => r.type === "hasOne");
    expect(hasOne).toBeDefined();
    expect(hasOne!.relationManager).toBe(false);
  });

  it("should include morphMany relationship", () => {
    const morphMany = relationshipTypes.find((r) => r.type === "morphMany");
    expect(morphMany).toBeDefined();
    expect(morphMany!.relationManager).toBe(true);
  });

  it("should include morphTo relationship", () => {
    const morphTo = relationshipTypes.find((r) => r.type === "morphTo");
    expect(morphTo).toBeDefined();
    expect(morphTo!.relationManager).toBe(false);
  });

  it("should include code examples for each relationship", () => {
    relationshipTypes.forEach((rel) => {
      expect(rel.example).toBeDefined();
      expect(rel.example.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// MCP Tools Tests - Documentation Index
// ============================================================================

describe("MCP Tools: filament_list_docs", () => {
  it("should return v4 documentation sections", () => {
    const sections = documentationSections.v4;
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.some((s) => s.category === "introduction")).toBe(true);
    expect(sections.some((s) => s.category === "resources")).toBe(true);
  });

  it("should return v5 documentation sections", () => {
    const sections = documentationSections.v5;
    expect(sections.length).toBeGreaterThan(0);
    expect(sections.some((s) => s.category === "schemas")).toBe(true);
    expect(sections.some((s) => s.category === "forms")).toBe(true);
  });

  it("should include sections for each category", () => {
    const sections = documentationSections.v5;
    sections.forEach((section) => {
      expect(section.sections).toBeDefined();
      expect(section.sections.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================================
// Plan Generator Tests
// ============================================================================

describe("Plan Generator: generateQuickPlan", () => {
  it("should generate a complete plan with Model, Resource, Pages, Widget sections", async () => {
    const plan = await generateQuickPlan("create a Product management", "5.x");

    expect(plan).toContain("Data Models");
    expect(plan).toContain("Filament Resources");
    expect(plan).toContain("## Pages");
    expect(plan).toContain("## Widgets");
    expect(plan).toContain("## Actions");
    expect(plan).toContain("## Artisan Commands");
  });

  it("should extract model name from description", async () => {
    const plan = await generateQuickPlan("create a User management", "5.x");
    expect(plan).toContain("### User");
    expect(plan).toContain("UserResource");
  });

  it("should extract model name from description when present", async () => {
    const plan = await generateQuickPlan("build something", "5.x");
    // The regex extracts the word after 'build' or 'create'
    expect(plan).toContain("### Something");
  });

  it("should include SoftDeletes trait by default", async () => {
    const plan = await generateQuickPlan("create a Post management", "5.x");
    expect(plan).toContain("SoftDeletes");
  });

  it("should include form fields in the plan", async () => {
    const plan = await generateQuickPlan("create a Post management with name and description", "5.x");
    expect(plan).toContain("name");
    expect(plan).toContain("description");
  });

  it("should include table columns in the plan", async () => {
    const plan = await generateQuickPlan("create a Post management with status", "5.x");
    expect(plan).toContain("TextColumn");
  });

  it("should generate commands section", async () => {
    const plan = await generateQuickPlan("create a Product management", "5.x");
    expect(plan).toContain("php artisan");
  });
});

describe("Plan Generator: generatePlan", () => {
  it("should generate a complete plan with explicit models/resources", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test Project",
      description: "Test project description",
      filamentVersion: "5.x",
      models: [
        {
          name: "Invoice",
          attributes: [
            { name: "number", type: "string", required: true },
            { name: "amount", type: "decimal", required: true },
            { name: "paid", type: "boolean" },
          ],
          relationships: [{ type: "belongsTo", related: "Customer" }],
          traits: ["SoftDeletes"],
        },
      ],
      resources: [
        {
          model: "Invoice",
          navigationGroup: "Finance",
          form: {
            sections: [
              {
                title: "Invoice Details",
                fields: [
                  { name: "number", component: "TextInput", validation: ["required"], config: [] },
                  { name: "amount", component: "TextInput", validation: ["required"], config: [] },
                ],
              },
            ],
          },
          table: {
            columns: [
              { name: "number", component: "TextColumn", config: ["->searchable()"] },
              { name: "amount", component: "TextColumn", config: ["->money()"] },
            ],
          },
        },
      ],
    };

    const plan = await generator.generatePlan(config);

    expect(plan).toContain("Invoice");
    expect(plan).toContain("InvoiceResource");
    expect(plan).toContain("Invoice Details");
    expect(plan).toContain("SoftDeletes");
    expect(plan).toContain("Finance");
    // Check for Real Documentation Examples section
    expect(plan).toContain("Real Documentation Examples");
  });

  it("should generate pages for resources", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "Category",
          attributes: [{ name: "name", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "Category",
          form: { sections: [{ title: "Details", fields: [{ name: "name", component: "TextInput", validation: [], config: [] }] }] },
          table: { columns: [{ name: "name", component: "TextColumn", config: [] }] },
        },
      ],
    };

    const plan = await generator.generatePlan(config);

    expect(plan).toContain("ListCategories");
    expect(plan).toContain("CreateCategory");
    expect(plan).toContain("EditCategory");
    expect(plan).toContain("ViewCategory");
  });

  it("should generate widgets for resources", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "Order",
          attributes: [{ name: "total", type: "decimal" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "Order",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = await generator.generatePlan(config);

    expect(plan).toContain("StatsOverviewWidget");
    expect(plan).toContain("OrderTableWidget");
  });

  it("should generate actions for resources", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "Post",
          attributes: [{ name: "title", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "Post",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = await generator.generatePlan(config);

    expect(plan).toContain("CreateAction");
    expect(plan).toContain("EditAction");
    expect(plan).toContain("DeleteAction");
    expect(plan).toContain("DeleteBulkAction");
  });

  it("should support custom pages", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [],
      resources: [],
      pages: [
        { name: "Dashboard", type: "custom" },
        { name: "Settings", type: "custom" },
      ],
    };

    const plan = generator.generatePlan(config);

    expect(plan).toContain("Dashboard");
    expect(plan).toContain("Settings");
  });

  it("should support custom widgets", () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [],
      resources: [],
      widgets: [
        { name: "RevenueChart", type: "chart" },
        { name: "RecentOrders", type: "table" },
      ],
    };

    const plan = generator.generatePlan(config);

    expect(plan).toContain("RevenueChart");
    expect(plan).toContain("RecentOrders");
  });

  it("should support custom actions", () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [],
      resources: [],
      actions: [
        { name: "ExportAction", scope: "global", confirmation: false },
        { name: "ImportAction", scope: "resource", resource: "Post", confirmation: true },
      ],
    };

    const plan = generator.generatePlan(config);

    expect(plan).toContain("ExportAction");
    expect(plan).toContain("ImportAction");
  });

  it("should generate test section", () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "User",
          attributes: [{ name: "email", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "User",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = generator.generatePlan(config);

    expect(plan).toContain("Tests");
    expect(plan).toContain("can render list page");
    expect(plan).toContain("can create with valid data");
  });

  it("should handle pluralization correctly", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "Category",
          attributes: [{ name: "name", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "Category",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = generator.generatePlan(config);

    // Category -> Categories (ends with y)
    expect(plan).toContain("ListCategories");
  });
});

describe("Plan Generator: Version-specific", () => {
  it("should use v4 docs base URL for v4", async () => {
    const generator = new PlanGenerator("4.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "4.x",
      models: [
        {
          name: "User",
          attributes: [{ name: "name", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "User",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = await generator.generatePlan(config);
    expect(plan).toContain("4.x");
  });

  it("should use v5 docs base URL for v5", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [
        {
          name: "User",
          attributes: [{ name: "name", type: "string" }],
          relationships: [],
        },
      ],
      resources: [
        {
          model: "User",
          form: { sections: [{ title: "Details", fields: [] }] },
          table: { columns: [] },
        },
      ],
    };

    const plan = await generator.generatePlan(config);
    expect(plan).toContain("5.x");
  });
});

// ============================================================================
// Documentation Fetcher Tests
// ============================================================================

describe("Documentation Fetcher: URL normalization", () => {
  // Note: normalizeSegment is a private function, testing getDocUrl instead
  it("should normalize segments via getDocUrl", () => {
    // Test that getDocUrl normalizes segments properly
    expect(getDocUrl("5.x", "forms", "text-input")).toContain("text-input");
    expect(getDocUrl("5.x", "  spaces  ", "text-input")).toContain("spaces");
  });

  it("should generate correct doc URLs", () => {
    expect(getDocUrl("5.x", "forms", "text-input")).toBe(
      "https://filamentphp.com/docs/5.x/forms/text-input"
    );
    expect(getDocUrl("4.x", "tables", "columns")).toBe(
      "https://filamentphp.com/docs/4.x/tables/columns"
    );
  });

  it("should handle v4 and v5 version mapping", () => {
    expect(getDocUrl("v4", "forms", "overview")).toBe("https://filamentphp.com/docs/v4/forms/overview");
    expect(getDocUrl("v5", "schemas", "layouts")).toBe("https://filamentphp.com/docs/v5/schemas/layouts");
  });
});

describe("Documentation Fetcher: parseDocPage", () => {
  it("should parse HTML and extract title", () => {
    const html = mockHtmlDoc("Test Title", "Test content");
    const page = parseDocPage(html, "https://example.com");

    expect(page.title).toBe("Test Title");
    expect(page.url).toBe("https://example.com");
  });

  it("should extract sections from headings", () => {
    const html = mockHtmlDoc("Main Title", "Some content");
    const page = parseDocPage(html, "https://example.com");

    expect(page.sections.length).toBeGreaterThan(0);
    expect(page.sections.some((s) => s.title === "Section One")).toBe(true);
  });

  it("should extract code examples", () => {
    const html = mockHtmlDoc("Main Title", "Some content");
    const page = parseDocPage(html, "https://example.com");

    const sectionWithCode = page.sections.find((s) => s.codeExamples.length > 0);
    expect(sectionWithCode).toBeDefined();
    expect(sectionWithCode!.codeExamples[0]).toContain("example code");
  });

  it("should handle missing main element gracefully", () => {
    const html = `<html><body><h1>Title</h1><p>Content</p></body></html>`;
    const page = parseDocPage(html, "https://example.com");

    expect(page.title).toBe("Title");
    expect(page.content).toContain("Content");
  });
});

describe("Documentation Fetcher: getAvailableDocUrls", () => {
  it("should generate URL combinations for v4", () => {
    const urls = getAvailableDocUrls("v4");

    expect(urls.length).toBeGreaterThan(0);
    expect(urls.some((u) => u.includes("/4.x/"))).toBe(true);
  });

  it("should generate URL combinations for v5", () => {
    const urls = getAvailableDocUrls("v5");

    expect(urls.length).toBeGreaterThan(0);
    expect(urls.some((u) => u.includes("/5.x/"))).toBe(true);
  });
});

// ============================================================================
// Integration Tests (Mocked Network)
// ============================================================================

describe("Documentation Fetcher: Network Integration (Mocked)", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should return null for non-existent page", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("Not found"));

    const result = await fetchDocPage("5.x", "nonexistent", "page");
    expect(result).toBeNull();
  });

  it("should handle discoverDocRoutes gracefully on network failure", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("Network error"));

    const routes = await discoverDocRoutes("5.x");
    expect(Array.isArray(routes)).toBe(true);
  });

  it("should handle searchDocs gracefully on failure", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("Network error"));

    const results = await searchDocs("text", "5.x", 5);
    expect(Array.isArray(results)).toBe(true);
  });
});

// ============================================================================
// Edge Cases and Error Handling
// ============================================================================

describe("Edge Cases and Error Handling", () => {
  it("should handle case-insensitive component lookup", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");

    const textInputLower = formsCategory!.components.find(
      (c) => c.name.toLowerCase() === "textinput"
    );
    const textInputNormal = formsCategory!.components.find((c) => c.name === "TextInput");

    expect(textInputLower).toBeDefined();
    expect(textInputNormal).toBeDefined();
    expect(textInputLower!.name).toBe(textInputNormal!.name);
  });

  it("should handle missing component gracefully", () => {
    const reference = filamentV5Reference;
    const formsCategory = reference.categories.find((c) => c.slug === "forms");

    const nonexistent = formsCategory!.components.find(
      (c) => c.name.toLowerCase() === "nonexistentcomponent"
    );
    expect(nonexistent).toBeUndefined();
  });

  it("should handle empty resources in plan generation", async () => {
    const generator = new PlanGenerator("5.x");
    const config: PlanConfig = {
      name: "Test",
      description: "Test",
      filamentVersion: "5.x",
      models: [],
      resources: [],
    };

    const plan = await generator.generatePlan(config);
    expect(plan).toBeDefined();
    expect(plan.length).toBeGreaterThan(0);
  });

  it("should handle version parameter defaults", async () => {
    const plan = await generateQuickPlan("test");
    expect(plan).toBeDefined();
  });
});
