import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerFilamentPrompts(server: McpServer): void {
  server.prompt("create_resource_plan", "Generate implementation plan for a Filament resource", {
    model_name: z.string(),
    fields: z.string().optional(),
    version: z.enum(["4.x", "5.x"]).default("5.x"),
  }, ({ model_name, fields, version }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Create a Filament ${version} implementation plan for ${model_name}.\n\nFields: ${fields || "name:string, description:text"}\n\nUse filament_generate_plan to create a detailed plan.` } }],
  }));

  server.prompt("debug_filament_issue", "Help debug a Filament issue", {
    error_message: z.string(),
    version: z.enum(["4.x", "5.x"]).default("5.x"),
  }, ({ error_message, version }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Debug this Filament ${version} issue:\n\n${error_message}\n\nUse filament_get_docs to find relevant documentation.` } }],
  }));

  server.prompt("create_relation_manager", "Generate a Filament relation manager", {
    parent_model: z.string(),
    child_model: z.string(),
    relationship_type: z.enum(["hasMany", "belongsToMany"]),
  }, ({ parent_model, child_model, relationship_type }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Create a RelationManager for:\n- Parent: ${parent_model}\n- Child: ${child_model}\n- Type: ${relationship_type}\n\nProvide the artisan command and complete code.` } }],
  }));

  server.prompt("create_custom_action", "Generate a custom Filament action", {
    action_name: z.string(),
    action_description: z.string(),
  }, ({ action_name, action_description }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Create a custom action: ${action_name}\n\nDescription: ${action_description}\n\nInclude icon, color, confirmation, and action handler.` } }],
  }));

  server.prompt("migrate_to_v5", "Help migrate Filament v4 code to v5", {
    code_snippet: z.string(),
  }, ({ code_snippet }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Migrate this v4 code to v5:\n\n\`\`\`php\n${code_snippet}\n\`\`\`\n\nShow breaking changes and v5 equivalent.` } }],
  }));

  server.prompt("create_form_with_validation", "Generate a form with validation", {
    fields: z.string(),
  }, ({ fields }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Create a Filament form with validation for:\n\n${fields}\n\nInclude proper validation rules and helper text.` } }],
  }));

  server.prompt("create_table_with_features", "Generate a table with filters and actions", {
    model_name: z.string(),
    columns: z.string(),
  }, ({ model_name, columns }) => ({
    messages: [{ role: "user", content: { type: "text", text: `Create a Filament table for ${model_name}\n\nColumns: ${columns}\n\nInclude filters, row actions, and bulk actions.` } }],
  }));
}
