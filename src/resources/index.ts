import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { filamentV4Reference, filamentV5Reference, artisanCommands, documentationSections } from "../data/filament-reference.js";

export function registerFilamentResources(server: McpServer): void {
  server.resource("filament-v4-components", "filament://reference/v4/components", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v4 Components\n\n${filamentV4Reference.categories.map(c => `## ${c.name}\n${c.components.map(comp => `- **${comp.name}**: ${comp.description}`).join("\n")}`).join("\n\n")}` }],
  }));

  server.resource("filament-v5-components", "filament://reference/v5/components", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v5 Components\n\n${filamentV5Reference.categories.map(c => `## ${c.name}\n${c.components.map(comp => `- **${comp.name}**: ${comp.description}`).join("\n")}`).join("\n\n")}` }],
  }));

  server.resource("filament-v4-commands", "filament://reference/v4/commands", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v4 Commands\n\n\`\`\`bash\n${artisanCommands.v4.map(c => `${c.command}`).join("\n")}\n\`\`\`` }],
  }));

  server.resource("filament-v5-commands", "filament://reference/v5/commands", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v5 Commands\n\n\`\`\`bash\n${artisanCommands.v5.map(c => `${c.command}`).join("\n")}\n\`\`\`` }],
  }));

  server.resource("filament-v4-docs-index", "filament://docs/v4/index", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v4 Docs Index\n\n${documentationSections.v4.map(s => `## ${s.category}\n${s.sections.map(sec => `- ${sec}`).join("\n")}`).join("\n\n")}` }],
  }));

  server.resource("filament-v5-docs-index", "filament://docs/v5/index", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament v5 Docs Index\n\n${documentationSections.v5.map(s => `## ${s.category}\n${s.sections.map(sec => `- ${sec}`).join("\n")}`).join("\n\n")}` }],
  }));

  server.resource("filament-quick-reference", "filament://reference/quick", async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/markdown", text: `# Filament Quick Reference\n\n## Form Components\n- TextInput: ->maxLength(255), ->email(), ->required()\n- Select: ->options([...]), ->searchable()\n- Toggle: ->default(true)\n- DatePicker: ->format('Y-m-d')\n\n## Table Columns\n- TextColumn: ->searchable(), ->sortable()\n- IconColumn: ->boolean()\n- ToggleColumn: ->onColor('success')\n\n## Commands\n\`\`\`bash\nphp artisan make:filament-resource ModelName\nphp artisan make:filament-relation-manager Resource relation column\n\`\`\`` }],
  }));
}
