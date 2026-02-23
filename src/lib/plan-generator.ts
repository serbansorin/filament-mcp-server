import { filamentV4Reference, filamentV5Reference, type VersionReference } from "../data/filament-reference.js";
import { fetchDocPage, type DocPage } from "./doc-fetcher.js";

export interface PlanConfig {
  name: string;
  description: string;
  filamentVersion: "4.x" | "5.x";
  models: ModelDefinition[];
  resources: ResourceDefinition[];
  pages?: PageDefinition[];
  widgets?: WidgetDefinition[];
  actions?: ActionDefinition[];
  features?: string[];
}

export interface PageDefinition {
  name: string;
  type: "list" | "create" | "edit" | "view" | "custom";
  resource?: string;
}

export interface WidgetDefinition {
  name: string;
  type: "stats" | "chart" | "table" | "custom";
  resource?: string;
}

export interface ActionDefinition {
  name: string;
  scope: "resource" | "table" | "bulk" | "global";
  resource?: string;
  confirmation?: boolean;
}

export interface ModelDefinition {
  name: string;
  attributes: AttributeDefinition[];
  relationships: ModelRelationship[];
  traits?: string[];
}

export interface AttributeDefinition {
  name: string;
  type: string;
  required?: boolean;
  enum?: string[];
}

export interface ModelRelationship {
  type: string;
  related: string;
}

export interface ResourceDefinition {
  model: string;
  navigationGroup?: string;
  form: FormDefinition;
  table: TableDefinition;
}

export interface FormDefinition {
  columns?: number;
  sections: FormSection[];
}

export interface FormSection {
  title: string;
  columns?: number;
  fields: FieldDefinition[];
}

export interface FieldDefinition {
  name: string;
  component: string;
  validation: string[];
  config: string[];
}

export interface TableDefinition {
  columns: ColumnDefinition[];
  filters?: FilterDefinition[];
}

export interface ColumnDefinition {
  name: string;
  component: string;
  config: string[];
}

export interface FilterDefinition {
  name: string;
  component: string;
  config: string[];
}

type AttributeType = "string" | "text" | "integer" | "bigInteger" | "decimal" | "float" | "boolean" | "date" | "datetime" | "timestamp" | "json" | "uuid" | "email" | "password" | "url" | "phone";

interface ParsedField {
  name: string;
  type: AttributeType;
  required: boolean;
  isName: boolean;
  isDescription: boolean;
  isStatus: boolean;
  isSlug: boolean;
  isEmail: boolean;
  isPassword: boolean;
  isUrl: boolean;
  isDate: boolean;
  isBoolean: boolean;
  isImage: boolean;
  isForeignKey: boolean;
}

interface ParsedRelationship {
  type: string;
  related: string;
}

interface ParsedIntent {
  modelName: string;
  fields: ParsedField[];
  relationships: ParsedRelationship[];
  features: string[];
}

export class PlanGenerator {
  private version: "4.x" | "5.x";
  private reference: VersionReference;
  private docCache: Map<string, DocPage | null> = new Map();

  constructor(version: "4.x" | "5.x") {
    this.version = version;
    this.reference = version === "4.x" ? filamentV4Reference : filamentV5Reference;
  }

  async generatePlan(config: PlanConfig): Promise<string> {
    const sections: string[] = [];
    sections.push(this.generateOverview(config));
    sections.push(this.generateModels(config.models));
    sections.push(this.generateMigrations(config.models));
    sections.push(this.generateResources(config.resources));
    sections.push(this.generateModelClasses(config.models));
    sections.push(this.generateRelationManagers(config));
    sections.push(this.generatePages(config));
    sections.push(this.generateWidgets(config));
    sections.push(this.generateActions(config));
    sections.push(this.generateCommands(config));
    sections.push(this.generatePanelConfig(config));
    sections.push(this.generateTests(config.resources));
    sections.push(await this.generateDocExamples(config));
    return sections.join("\n\n---\n\n");
  }

  private generateOverview(config: PlanConfig): string {
    return `# ${config.name} - Filament v${this.version.replace(".x", "")} Implementation Plan

## Overview

${config.description}

**Filament Version:** ${config.filamentVersion}
**Generated:** ${new Date().toISOString().split('T')[0]}

**Key Features:**
${config.features ? config.features.map(f => `- ${f}`).join("\n") : "  - Standard CRUD operations\n  - List/Create/Edit/View pages\n  - Table with sorting and filtering\n  - Form with validation\n  - Soft deletes"}

---`;
  }

  private generateCommands(config: PlanConfig): string {
    let output = "## Artisan Commands\n\nRun these commands to scaffold the application:\n\n```bash\n";
    const commands: string[] = [];

    // Panel command
    commands.push("# Create Filament panel");
    commands.push(`php artisan make:filament-panel admin --no-interaction`);

    // Model commands
    output += "# Create models with migrations and factories\n";
    for (const model of config.models) {
      commands.push(`php artisan make:model ${model.name} -mf --no-interaction`);
    }

    // Resource commands
    output += "\n# Create Filament resources\n";
    for (const resource of config.resources) {
      const flags = ["--view", "--soft-deletes"];
      commands.push(`php artisan make:filament-resource ${resource.model} ${flags.join(" ")} --no-interaction`);
    }

    // Relation manager commands
    const relations = this.getAllRelationships(config);
    if (relations.length > 0) {
      output += "\n# Create relation managers\n";
      for (const rel of relations) {
        commands.push(`php artisan make:filament-relation-manager ${rel.related}Resource ${rel.model} ${rel.type} --no-interaction`);
      }
    }

    // Custom pages
    const pages = this.resolvePages(config);
    const customPages = pages.filter(p => p.type === "custom");
    if (customPages.length > 0) {
      output += "\n# Create custom pages\n";
      for (const page of customPages) {
        commands.push(`php artisan make:filament-page ${page.name} --panel=admin --no-interaction`);
      }
    }

    // Widgets
    const widgets = this.resolveWidgets(config);
    if (widgets.length > 0) {
      output += "\n# Create widgets\n";
      for (const widget of widgets) {
        commands.push(`php artisan make:filament-widget ${widget.name} --panel=admin --no-interaction`);
      }
    }

    output += Array.from(commands).join("\n") + "\n```\n\n---";
    return output;
  }

  private getAllRelationships(config: PlanConfig): Array<{model: string, type: string, related: string}> {
    const relations: Array<{model: string, type: string, related: string}> = [];
    for (const model of config.models) {
      for (const rel of model.relationships) {
        relations.push({ model: model.name, type: rel.type, related: rel.related });
      }
    }
    return relations;
  }

  private generateModels(models: ModelDefinition[]): string {
    let output = "## Data Models\n\n";
    for (const model of models) {
      output += `### ${model.name}\n\n`;
      output += `| Attribute | Type | Required | Notes |\n`;
      output += `|-----------|------|----------|-------|\n`;
      for (const attr of model.attributes) {
        const notes: string[] = [];
        if (attr.name === 'id') notes.push("Primary key");
        if (attr.name === 'created_at' || attr.name === 'updated_at') notes.push("Timestamps");
        if (attr.name === 'deleted_at') notes.push("Soft delete");
        output += `| ${attr.name} | ${attr.type} | ${attr.required ? 'Yes' : 'No'} | ${notes.join(', ') || '-'} |\n`;
      }
      if (model.relationships.length > 0) {
        output += `\n**Relationships:**\n`;
        for (const rel of model.relationships) {
          output += `- ${rel.type} ${rel.related}\n`;
        }
      }
      output += "\n";
    }
    return output.trim();
  }

  private generateMigrations(models: ModelDefinition[]): string {
    let output = "## Database Migrations\n\n";
    
    for (const model of models) {
      const tableName = this.pluralize(model.name.toLowerCase());
      output += `### ${tableName} Table\n\n`;
      output += "```php\n";
      output += `// database/migrations/xxxx_xx_xx_xxxxxx_create_${tableName}_table.php\n`;
      output += `Schema::create('${tableName}', function (Blueprint $table) {\n`;
      output += `    $table->id();\n`;
      
      for (const attr of model.attributes) {
        if (attr.name === 'id' || attr.name === 'created_at' || attr.name === 'updated_at' || attr.name === 'deleted_at') {
          continue;
        }
        
        let columnDef = '';
        switch (attr.type) {
          case 'string':
          case 'email':
          case 'password':
          case 'url':
          case 'phone':
          case 'slug':
            columnDef = `$table->string('${attr.name}');`;
            break;
          case 'text':
            columnDef = `$table->text('${attr.name}');`;
            break;
          case 'integer':
            columnDef = `$table->integer('${attr.name}');`;
            break;
          case 'bigInteger':
            columnDef = `$table->bigInteger('${attr.name}');`;
            break;
          case 'decimal':
            columnDef = `$table->decimal('${attr.name}', 10, 2);`;
            break;
          case 'float':
            columnDef = `$table->float('${attr.name}');`;
            break;
          case 'boolean':
            columnDef = `$table->boolean('${attr.name}');`;
            break;
          case 'date':
            columnDef = `$table->date('${attr.name}');`;
            break;
          case 'datetime':
            columnDef = `$table->dateTime('${attr.name}');`;
            break;
          case 'timestamp':
            columnDef = `$table->timestamp('${attr.name}');`;
            break;
          case 'json':
            columnDef = `$table->json('${attr.name}');`;
            break;
          case 'uuid':
            columnDef = `$table->uuid('${attr.name}');`;
            break;
          default:
            columnDef = `$table->string('${attr.name}');`;
        }
        
        if (attr.required) {
          columnDef += " // required";
        }
        output += `    ${columnDef}\n`;
      }
      
      // Foreign keys for relationships
      for (const rel of model.relationships) {
        if (rel.type === 'belongsTo' || rel.type === 'hasMany' || rel.type === 'hasOne') {
          output += `    $table->foreignId('${this.camelToSnake(rel.related)}_id')->constrained()->onDelete('cascade');\n`;
        }
      }
      
      if (model.traits?.includes('SoftDeletes')) {
        output += `    $table->softDeletes();\n`;
      }
      
      output += `    $table->timestamps();\n`;
      output += `});\n`;
      output += "```\n\n";
    }
    
    return output.trim();
  }

  private generateModelClasses(models: ModelDefinition[]): string {
    let output = "## Model Classes\n\n";
    
    for (const model of models) {
      output += `### ${model.name}.php\n\n`;
      output += "```php\n";
      output += "<?php\n\n";
      output += `namespace App\\Models;\n\n`;
      output += "use Illuminate\\Database\\Eloquent\\Model;\n";
      output += "use Illuminate\\Database\\Eloquent\\Relations\\BelongsTo;\n";
      output += "use Illuminate\\Database\\Eloquent\\Relations\\HasMany;\n";
      output += "use Illuminate\\Database\\Eloquent\\Relations\\HasOne;\n";
      output += "use Illuminate\\Database\\Eloquent\\Relations\\BelongsToMany;\n";
      
      if (model.traits?.includes('SoftDeletes')) {
        output += "use Illuminate\\Database\\Eloquent\\SoftDeletes;\n";
      }
      
      output += "use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;\n\n";
      output += `class ${model.name} extends Model\n`;
      output += `{\n`;
      
      if (model.traits?.includes('SoftDeletes')) {
        output += `    use SoftDeletes;\n`;
      }
      output += `    use HasFactory;\n\n`;
      output += `    protected $fillable = [\n`;
      for (const attr of model.attributes) {
        if (attr.name !== 'id' && attr.name !== 'created_at' && attr.name !== 'updated_at' && attr.name !== 'deleted_at') {
          output += `        '${attr.name}',\n`;
        }
      }
      output += `    ];\n\n`;
      
      output += `    protected $casts = [\n`;
      for (const attr of model.attributes) {
        if (attr.type === 'boolean') {
          output += `        '${attr.name}' => 'boolean',\n`;
        } else if (attr.type === 'date' || attr.type === 'datetime' || attr.type === 'timestamp') {
          output += `        '${attr.name}' => 'datetime',\n`;
        } else if (attr.type === 'json') {
          output += `        '${attr.name}' => 'array',\n`;
        }
      }
      output += `    ];\n`;
      
      // Relationships
      for (const rel of model.relationships) {
        output += `\n    public function ${this.toCamelCase(rel.related)}(): ${rel.type}\n    {\n`;
        if (rel.type === 'belongsTo') {
          output += `        return $this->belongsTo(${rel.related}::class);\n`;
        } else if (rel.type === 'hasMany') {
          output += `        return $this->hasMany(${rel.related}::class);\n`;
        } else if (rel.type === 'hasOne') {
          output += `        return $this->hasOne(${rel.related}::class);\n`;
        } else if (rel.type === 'BelongsToMany') {
          output += `        return $this->belongsToMany(${rel.related}::class);\n`;
        }
        output += `    }\n`;
      }
      
      output += `}\n`;
      output += "```\n\n";
    }
    
    return output.trim();
  }

  private generateResources(resources: ResourceDefinition[]): string {
    let output = "## Filament Resources\n\n";
    
    for (const resource of resources) {
      const pluralModel = this.pluralize(resource.model);
      output += `### ${resource.model}Resource\n\n`;
      output += "```php\n";
      output += "<?php\n\n";
      output += `namespace App\\Filament\\Resources\\${pluralModel};\n\n`;
      output += "use Filament\\Forms;\n";
      output += "use Filament\\Tables;\n";
      output += "use App\\Filament\\Resources\\${pluralModel}\\${resource.model}Resource\\Pages;\n";
      output += "use App\\Filament\\Resources\\${pluralModel}\\${resource.model}Resource\\RelationManagers;\n";
      output += "use App\\Models\\" + resource.model + ";\n";
      output += "use Filament\\Resources\\Resource;\n";
      output += "use Filament\\Tables\\Table;\n";
      output += "use Filament\\Forms\\Form;\n\n";
      output += `class ${resource.model}Resource extends Resource\n`;
      output += `{\n`;
      output += `    protected static ?string $model = ${resource.model}::class;\n\n`;
      output += `    protected static ?string $navigationIcon = 'heroicon-o-cube';\n`;
      output += `    protected static ?string $navigationLabel = '${pluralModel}';\n`;
      output += `    protected static ?string $slug = '${pluralModel.toLowerCase()}';\n`;
      output += `    protected static ?int $navigationSort = 0;\n\n`;
      output += `    public static function form(Form $form): Form\n`;
      output += `    {\n`;
      output += `        return $form\n`;
      output += `            ->schema([\n`;
      
      for (const section of resource.form.sections) {
        output += `                Forms\\Components\\Section::make('${section.title}')\n`;
        if (section.columns) {
          output += `                    ->columns(${section.columns})\n`;
        }
        output += `                    ->schema([\n`;
        
        for (const field of section.fields) {
          output += `                        ${this.generateFieldSchema(field)},\n`;
        }
        
        output += `                    ]),\n`;
      }
      
      output += `            ]);\n`;
      output += `    }\n\n`;
      output += `    public static function table(Table $table): Table\n`;
      output += `    {\n`;
      output += `        return $table\n`;
      output += `            ->columns([\n`;
      
      for (const column of resource.table.columns) {
        output += `                ${this.generateColumnSchema(column)},\n`;
      }
      
      output += `            ])\n`;
      output += `            ->filters([\n`;
      
      if (resource.table.filters) {
        for (const filter of resource.table.filters) {
          output += `                ${this.generateFilterSchema(filter)},\n`;
        }
      }
      
      output += `                Tables\\Filters\\TrashedFilter::make(),\n`;
      output += `            ])\n`;
      output += `            ->actions([\n`;
      output += `                Tables\\Actions\\EditAction::make(),\n`;
      output += `                Tables\\Actions\\DeleteAction::make(),\n`;
      output += `                Tables\\Actions\\ForceDeleteAction::make(),\n`;
      output += `                Tables\\Actions\\RestoreAction::make(),\n`;
      output += `            ])\n`;
      output += `            ->bulkActions([\n`;
      output += `                Tables\\Actions\\DeleteBulkAction::make(),\n`;
      output += `                Tables\\Actions\\RestoreBulkAction::make(),\n`;
      output += `                Tables\\Actions\\ForceDeleteBulkAction::make(),\n`;
      output += `            ]);\n`;
      output += `    }\n\n`;
      output += `    public static function getRelations(): array\n`;
      output += `    {\n`;
      output += `        return [\n`;
      output += `            // RelationManagers::class,\n`;
      output += `        ];\n`;
      output += `    }\n\n`;
      output += `    public static function getPages(): array\n`;
      output += `    {\n`;
      output += `        return [\n`;
      output += `            'index' => Pages\\List${pluralModel}::route('/'),\n`;
      output += `            'create' => Pages\\Create${resource.model}::route('/create'),\n`;
      output += `            'edit' => Pages\\Edit${resource.model}::route('/{record}/edit'),\n`;
      output += `            'view' => Pages\\View${resource.model}::route('/{record}'),\n`;
      output += `        ];\n`;
      output += `    }\n`;
      output += `}\n`;
      output += "```\n\n";
    }
    
    return output.trim();
  }

  private generateFieldSchema(field: FieldDefinition): string {
    let schema = `Forms\\Components\\${field.component}::make('${field.name}')`;
    
    if (field.validation.includes('required')) {
      schema += `\n                        ->required()`;
    }
    
    if (field.config.length > 0) {
      for (const config of field.config) {
        schema += `\n                        ->${config}`;
      }
    }
    
    return schema;
  }

  private generateColumnSchema(column: ColumnDefinition): string {
    let schema = `Tables\\Components\\${column.component}::make('${column.name}')`;
    
    if (column.config.length > 0) {
      for (const config of column.config) {
        schema += `\n                ->${config}`;
      }
    }
    
    return schema;
  }

  private generateFilterSchema(filter: FilterDefinition): string {
    return `Tables\\Filters\\${filter.component}::make('${filter.name}')`;
  }

  private generateRelationManagers(config: PlanConfig): string {
    const relations = this.getAllRelationships(config);
    
    if (relations.length === 0) {
      return "";
    }
    
    let output = "## Relation Managers\n\n";
    output += "Use these commands to generate relation managers:\n\n";
    output += "```bash\n";
    
    for (const rel of relations) {
      output += `# For ${rel.model} -> ${rel.related} (${rel.type})\n`;
      output += `php artisan make:filament-relation-manager ${rel.related}Resource ${rel.model} ${rel.type} --no-interaction\n`;
    }
    
    output += "```\n\n";
    
    // Also provide the class templates
    output += "### Relation Manager Template\n\n";
    output += "```php\n";
    output += "<?php\n\n";
    output += "namespace App\\Filament\\Resources\\{Resource}\\RelationManagers;\n\n";
    output += "use Filament\\Resources\\RelationManagers\\RelationManager;\n";
    output += "use Filament\\Tables;\n";
    output += "use Filament\\Forms;\n\n";
    output += "class {Related}RelationManager extends RelationManager\n";
    output += "{\n";
    output += "    protected static string $relationship = '{relationship}';\n\n";
    output += "    public function form(Form $form): Form\n";
    output += "    {\n";
    output += "        return $form\n";
    output += "            ->schema([\n";
    output += "                // Add form fields here\n";
    output += "            ]);\n";
    output += "    }\n\n";
    output += "    public function table(Table $table): Table\n";
    output += "    {\n";
    output += "        return $table\n";
    output += "            ->columns([\n";
    output += "                Tables\\Columns\\TextColumn::make('id'),\n";
    output += "            ])\n";
    output += "            ->filters([\n";
    output += "                // Add filters here\n";
    output += "            ])\n";
    output += "            ->headerActions([\n";
    output += "                Tables\\Actions\\CreateAction::make(),\n";
    output += "            ])\n";
    output += "            ->actions([\n";
    output += "                Tables\\Actions\\EditAction::make(),\n";
    output += "                Tables\\Actions\\DeleteAction::make(),\n";
    output += "            ])\n";
    output += "            ->bulkActions([\n";
    output += "                Tables\\Actions\\DeleteBulkAction::make(),\n";
    output += "            ]);\n";
    output += "    }\n";
    output += "}\n";
    output += "```\n\n";
    
    return output.trim();
  }

  private generatePages(config: PlanConfig): string {
    const pages = this.resolvePages(config);
    let output = "## Pages\n\n";
    
    output += "### Page Routes\n\n";
    for (const page of pages) {
      output += `- **${page.name}** (${page.type})`;
      if (page.resource) {
        output += ` - Resource: ${page.resource}`;
      }
      output += "\n";
    }
    
    // Generate page class templates
    output += "\n### Page Templates\n\n";
    
    const listPages = pages.filter(p => p.type === "list");
    for (const page of listPages) {
      const resource = page.resource?.replace('Resource', '') || 'Item';
      output += `#### List${resource}.php\n\n`;
      output += "```php\n";
      output += "<?php\n\n";
      output += "namespace App\\Filament\\Resources\\" + this.pluralize(resource) + "\\Pages;\n\n";
      output += "use App\\Filament\\Resources\\" + this.pluralize(resource) + "\\" + resource + "Resource;\n";
      output += "use Filament\\Pages\\ListRecords;\n\n";
      output += `class List${resource} extends ListRecords\n`;
      output += `{\n`;
      output += `    protected static string $resource = ${resource}Resource::class;\n`;
      output += `}\n`;
      output += "```\n\n";
    }
    
    return output.trim();
  }

  private generateWidgets(config: PlanConfig): string {
    const widgets = this.resolveWidgets(config);
    let output = "## Widgets\n\n";
    
    output += "### Widget Overview\n\n";
    for (const widget of widgets) {
      output += `- **${widget.name}** (${widget.type})`;
      if (widget.resource) {
        output += ` - Resource: ${widget.resource}`;
      }
      output += "\n";
    }
    
    output += "\n### Stats Widget Template\n\n";
    output += "```php\n";
    output += "<?php\n\n";
    output += "namespace App\\Filament\\Widgets;\n\n";
    output += "use Filament\\Widgets\\StatsOverviewWidget as BaseWidget;\n";
    output += "use Filament\\Widgets\\StatsOverviewWidget\\Stat;\n\n";
    output += "class StatsOverviewWidget extends BaseWidget\n";
    output += "{\n";
    output += "    protected function getStats(): array\n";
    output += "    {\n";
    output += "        return [\n";
    output += "            Stat::make('Total Records', ModelName::count()),\n";
    output += "            Stat::make('Active', ModelName::where('is_active', true)->count()),\n";
    output += "        ];\n";
    output += "    }\n";
    output += "}\n";
    output += "```\n";
    
    return output.trim();
  }

  private generateActions(config: PlanConfig): string {
    const actions = this.resolveActions(config);
    let output = "## Actions\n\n";
    output += "### Default Actions\n\n";
    
    for (const action of actions) {
      output += `- **${action.name}** [${action.scope}]`;
      if (action.resource) {
        output += ` on ${action.resource}`;
      }
      if (typeof action.confirmation === 'boolean') {
        output += action.confirmation ? " (requires confirmation)" : "";
      }
      output += "\n";
    }
    
    output += "\n### Custom Action Example\n\n";
    output += "```php\n";
    output += "use Filament\\Actions\\Action;\n";
    output += "use Filament\\Actions\\DeleteAction;\n";
    output += "use Filament\\Actions\\EditAction;\n\n";
    output += "public static function actions\": array\n";
    output += "{\n";
    output += "    return [\n";
    output += "        EditAction::make(),\n";
    output += "        DeleteAction::make()\n";
    output += "            ->requiresConfirmation(),\n";
    output += "        Action::make('customAction')\n";
    output += "            ->label('Custom Label')\n";
    output += "            ->action(fn() => /\\* ... \\*/)\n";
    output += "            ->requiresConfirmation(),\n";
    output += "    ];\n";
    output += "}\n";
    output += "```\n";
    
    return output.trim();
  }

  private generatePanelConfig(config: PlanConfig): string {
    let output = "## Panel Configuration\n\n";
    
    output += "### app/Providers/Filament/AdminPanelProvider.php\n\n";
    output += "```php\n";
    output += "<?php\n\n";
    output += "namespace App\\Providers\\Filament;\n\n";
    output += "use Filament\\Panel;\n";
    output += "use Filament\\PanelProvider;\n";
    output += "use Illuminate\\Foundation\\Application;\n\n";
    output += "class AdminPanelProvider extends PanelProvider\n";
    output += "{\n";
    output += "    public function panel(Panel $panel): Panel\n";
    output += "    {\n";
    output += "        return $panel\n";
    output += "            ->id('admin')\n";
    output += "            ->path('admin')\n";
    output += "            ->login()\n";
    output += "            ->colors([\n";
    output += "                'primary' => Color::Amber,\n";
    output += "            ])\n";
    output += "            ->discoverResources(in: app_path('Filament/Resources'), for: 'App\\\\Filament\\\\Resources')\n";
    output += "            ->discoverPages(in: app_path('Filament/Pages'), for: 'App\\\\Filament\\\\Pages')\n";
    output += "            ->discoverWidgets(in: app_path('Filament/Widgets'), for: 'App\\\\Filament\\\\Widgets')\n";
    output += "            ->widgets([\n";
    output += "                // Add custom widgets here\n";
    output += "            ]);\n";
    output += "    }\n";
    output += "}\n";
    output += "```\n";
    
    return output.trim();
  }

  private generateTests(resources: ResourceDefinition[]): string {
    let output = "## Tests\n\n";
    
    output += "### Test Coverage\n\n";
    output += "```bash\n";
    output += "# Run tests\n";
    output += "php artisan test\n\n";
    output += "# Run specific resource tests\n";
    output += "php artisan test --filter=*ResourceTest\n";
    output += "```\n\n";
    
    for (const resource of resources) {
      output += `#### ${resource.model}ResourceTest.php\n\n`;
      output += "```php\n";
      output += "<?php\n\n";
      output += "namespace Tests\\Feature\\Filament\\Resources;\n\n";
      output += "use App\\Models\\" + resource.model + ";\n";
      output += "use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n";
      output += "use Tests\\TestCase;\n\n";
      output += `class ${resource.model}ResourceTest extends TestCase\n`;
      output += "{\n";
      output += "    use RefreshDatabase;\n\n";
      output += "    public function test_can_list_${this.pluralize(resource.model).toLowerCase()}(): void\n";
      output += "    {\n";
      output += `        $this->actingAs(\\App\\Models\\User::factory()->create());\n`;
      output += `        ${resource.model}::factory()->count(3)->create();\n\n`;
      output += `        $this->get(/admin/${this.pluralize(resource.model).toLowerCase()})\n`;
      output += "            ->assertStatus(200);\n";
      output += "    }\n\n";
      output += "    public function test_can_create_${this.camelToSnake(resource.model)}(): void\n";
      output += "    {\n";
      output += `        $this->actingAs(\\App\\Models\\User::factory()->create());\n`;
      output += `        $data = ${resource.model}::factory()->raw();\n\n`;
      output += `        $this->post(/admin/${this.pluralize(resource.model).toLowerCase()}, $data);\n`;
      output += `        $this->assertDatabaseHas('${this.pluralize(resource.model).toLowerCase()}', $data);\n`;
      output += "    }\n\n";
      output += "    public function test_can_update_${this.camelToSnake(resource.model)}(): void\n";
      output += "    {\n";
      output += `        $this->actingAs(\\App\\Models\\User::factory()->create());\n`;
      output += `        $${this.camelToSnake(resource.model)} = ${resource.model}::factory()->create();\n`;
      output += `        $data = ${resource.model}::factory()->raw();\n\n`;
      output += `        $this->put(/admin/${this.pluralize(resource.model).toLowerCase()}/$${this.camelToSnake(resource.model)}->id, $data);\n`;
      output += `        $this->assertDatabaseHas('${this.pluralize(resource.model).toLowerCase()}', $data);\n`;
      output += "    }\n\n";
      output += "    public function test_can_delete_${this.camelToSnake(resource.model)}(): void\n";
      output += "    {\n";
      output += `        $this->actingAs(\\App\\Models\\User::factory()->create());\n`;
      output += `        $${this.camelToSnake(resource.model)} = ${resource.model}::factory()->create();\n\n`;
      output += `        $this->delete(/admin/${this.pluralize(resource.model).toLowerCase()}/$${this.camelToSnake(resource.model)}->id);\n`;
      output += `        $this->assertSoftDeleted('${this.pluralize(resource.model).toLowerCase()}', [\n`;
      output += `            'id' => $$this->${this.camelToSnake(resource.model)}->id\n`;
      output += `        ]);\n`;
      output += "    }\n";
      output += "}\n";
      output += "```\n";
    }
    
    return output.trim();
  }

  // Component to documentation mapping
  private componentDocMap: Record<string, { category: string; section: string; docSection?: string }> = {
    // Form components
    TextInput: { category: "forms", section: "text-input" },
    Textarea: { category: "forms", section: "text-input" },
    EmailInput: { category: "forms", section: "text-input" },
    PasswordInput: { category: "forms", section: "text-input" },
    SlugInput: { category: "forms", section: "text-input" },
    Toggle: { category: "forms", section: "toggle" },
    Checkbox: { category: "forms", section: "checkbox" },
    Select: { category: "forms", section: "select" },
    MultiSelect: { category: "forms", section: "select" },
    DatePicker: { category: "forms", section: "date-time-picker" },
    DateTimePicker: { category: "forms", section: "date-time-picker" },
    TimePicker: { category: "forms", section: "date-time-picker" },
    FileUpload: { category: "forms", section: "file-upload" },
    ImageUpload: { category: "forms", section: "file-upload" },
    KeyValue: { category: "forms", section: "key-value" },
    Repeater: { category: "forms", section: "repeater" },
    RichEditor: { category: "forms", section: "rich-editor" },
    TagsInput: { category: "forms", section: "tags-input" },
    
    // Table columns
    TextColumn: { category: "tables", section: "columns", docSection: "Text column" },
    IconColumn: { category: "tables", section: "columns", docSection: "Icon column" },
    ImageColumn: { category: "tables", section: "columns", docSection: "Image column" },
    BooleanColumn: { category: "tables", section: "columns", docSection: "Boolean column" },
    BadgeColumn: { category: "tables", section: "columns", docSection: "Badge column" },
    
    // Table filters
    TernaryFilter: { category: "tables", section: "filters", docSection: "Ternary filter" },
    SelectFilter: { category: "tables", section: "filters", docSection: "Select filter" },
    QueryBuilderFilter: { category: "tables", section: "filters", docSection: "Query builder" },
  };

  private async fetchDocForComponent(componentName: string): Promise<DocPage | null> {
    const cacheKey = `${this.version}|${componentName}`;
    if (this.docCache.has(cacheKey)) {
      return this.docCache.get(cacheKey) ?? null;
    }
    
    const docMapping = this.componentDocMap[componentName];
    if (!docMapping) {
      this.docCache.set(cacheKey, null);
      return null;
    }
    
    try {
      const doc = await fetchDocPage(this.version, docMapping.category, docMapping.section);
      this.docCache.set(cacheKey, doc);
      return doc;
    } catch {
      this.docCache.set(cacheKey, null);
      return null;
    }
  }

  private collectUsedComponents(config: PlanConfig): Set<string> {
    const components = new Set<string>();
    
    // Collect form components
    for (const resource of config.resources) {
      for (const section of resource.form.sections) {
        for (const field of section.fields) {
          components.add(field.component);
        }
      }
      
      // Collect table column components
      for (const column of resource.table.columns) {
        components.add(column.component);
      }
      
      // Collect filter components
      if (resource.table.filters) {
        for (const filter of resource.table.filters) {
          components.add(filter.component);
        }
      }
    }
    
    return components;
  }

  private async generateDocExamples(config: PlanConfig): Promise<string> {
    const components = this.collectUsedComponents(config);
    let output = "## Real Documentation Examples\n\n";
    output += "This section contains real code examples from the official Filament documentation.\n\n";
    
    const docPromises: Promise<{ component: string; doc: DocPage | null }>[] = [];
    
    for (const component of components) {
      const docPromise = this.fetchDocForComponent(component).then(doc => ({
        component,
        doc,
      }));
      docPromises.push(docPromise);
    }
    
    const results = await Promise.all(docPromises);
    
    for (const { component, doc } of results) {
      const mapping = this.componentDocMap[component];
      const docUrl = mapping 
        ? `https://filamentphp.com/docs/${this.version}/${mapping.category}/${mapping.section}`
        : null;
      
      output += `### ${component}\n\n`;
      
      if (docUrl) {
        output += `📖 **Documentation:** [Filament ${component} Docs](${docUrl})\n\n`;
      }
      
      if (doc && doc.sections.length > 0) {
        // Find the most relevant section
        let relevantSection = doc.sections[0];
        if (mapping?.docSection) {
          const found = doc.sections.find(s => 
            s.title.toLowerCase().includes(mapping.docSection!.toLowerCase())
          );
          if (found) relevantSection = found;
        }
        
        // Add code examples
        if (relevantSection.codeExamples.length > 0) {
          output += "**Usage Examples:**\n\n";
          // Take up to 3 most relevant examples
          const examples = relevantSection.codeExamples.slice(0, 3);
          for (const example of examples) {
            // Try to extract the most relevant part of the example
            const relevantExample = this.extractRelevantExample(example, component);
            output += "```php\n";
            output += relevantExample; 
            output += "\n```\n\n";
          }
        } else {
          // Generate example based on component type
          output += this.generateComponentExample(component);
        }
      } else {
        // Fallback: generate example based on component type
        output += this.generateComponentExample(component);
      }
      
      output += "\n";
    }
    
    // Add relationship examples if there are relationships
    const relationships = this.getAllRelationships(config);
    if (relationships.length > 0) {
      output += "### Relationships\n\n";
      output += "📖 **Documentation:** [Filament Relationships](https://filamentphp.com/docs/4.x/relationships/getting-started)\n\n";
      
      for (const rel of relationships) {
        output += `#### ${rel.type} - ${rel.related}\n\n`;
        output += "```php\n";
        
        if (rel.type === "belongsTo") {
          output += `// In ${rel.model} model:
public function ${this.toCamelCase(rel.related)}(): ${rel.type}
{
    return $this->belongsTo(${rel.related}::class);
}

// In form - Select with relationship:
Forms\Components\Select::make('${this.camelToSnake(rel.related)}_id')
    ->relationship('${this.toCamelCase(rel.related)}', 'name')
    ->required()
    ->searchable()
    ->preload();
`;
        } else if (rel.type === "hasMany") {
          output += `// In ${rel.model} model:
public function ${this.pluralize(this.toCamelCase(rel.related))}(): ${rel.type}
{
    return $this->hasMany(${rel.related}::class);
}
`;
        } else if (rel.type === "BelongsToMany") {
          output += `// In ${rel.model} model:
public function ${this.pluralize(this.toCamelCase(rel.related))}(): ${rel.type}
{
    return $this->belongsToMany(${rel.related}::class);
}

// In form - MultiSelect with relationship:
Forms\Components\MultiSelect::make('${this.camelToSnake(rel.related)}_ids')
    ->relationship('${this.pluralize(this.toCamelCase(rel.related))}', 'name')
    ->searchable()
    ->preload();
`;
        }
        
        output += "```\n\n";
      }
    }
    
    return output.trim();
  }

  private extractRelevantExample(code: string, component: string): string {
    // Try to find examples that match the component
    const lines = code.split('\n');
    const relevantLines: string[] = [];
    let inRelevantSection = false;
    
    for (const line of lines) {
      // Look for TextInput, Select, etc. in the code
      if (line.includes(component) || 
          (component === 'TextInput' && line.includes('TextInput::make')) ||
          (component === 'Select' && line.includes('Select::make'))) {
        inRelevantSection = true;
      }
      
      if (inRelevantSection) {
        relevantLines.push(line);
        // Stop after reasonable number of lines
        if (relevantLines.length > 15) break;
      }
    }
    
    if (relevantLines.length > 0) {
      return relevantLines.join('\n');
    }
    
    // Fallback: return first 10 lines
    return lines.slice(0, 10).join('\n');
  }

  private generateComponentExample(component: string): string {
    const examples: Record<string, string> = {
      TextInput: `Forms\\Components\\TextInput::make('name')
    ->required()
    ->maxLength(255)
    ->label('Name')
    ->placeholder('Enter name');`,
      
      Textarea: `Forms\\Components\\Textarea::make('description')
    ->required()
    ->rows(3)
    ->maxLength(500)
    ->label('Description')
    ->placeholder('Enter description');`,
      
      EmailInput: `Forms\\Components\\EmailInput::make('email')
    ->required()
    ->email()
    ->label('Email')
    ->placeholder('email@example.com');`,
      
      PasswordInput: `Forms\\Components\\PasswordInput::make('password')
    ->required()
    ->minLength(8)
    ->label('Password')
    ->revealable();`,
      
      Toggle: `Forms\\Components\\Toggle::make('is_active')
    ->label('Active')
    ->default(true);`,
      
      Checkbox: `Forms\\Components\\Checkbox::make('terms')
    ->label('I agree to the terms');`,
      
      Select: `Forms\\Components\\Select::make('category_id')
    ->label('Category')
    ->relationship('category', 'name')
    ->searchable()
    ->preload()
    ->required();`,
      
      MultiSelect: `Forms\\Components\\MultiSelect::make('tag_ids')
    ->label('Tags')
    ->relationship('tags', 'name')
    ->searchable();`,
      
      DatePicker: `Forms\\Components\\DatePicker::make('published_at')
    ->label('Publish Date')
    ->minDate(now())
    ->format('Y-m-d');`,
      
      DateTimePicker: `Forms\\Components\\DateTimePicker::make('scheduled_at')
    ->label('Scheduled At')
    ->secondsEnabled();`,
      
      FileUpload: `Forms\\Components\\FileUpload::make('document')
    ->label('Document')
    ->directory('uploads/documents')
    ->acceptedTypes(['pdf', 'doc', 'docx']);`,
      
      ImageUpload: `Forms\\Components\\ImageUpload::make('image')
    ->label('Image')
    ->image()
    ->directory('uploads/images')
    ->imageCropAspectRatio(16/9)
    ->imageResizeTargetWidth(1920)
    ->imageResizeTargetHeight(1080);`,
      
      KeyValue: `Forms\\Components\\KeyValue::make('metadata')
    ->label('Metadata')
    ->keyLabel('Key')
    ->valueLabel('Value');`,
      
      Repeater: `Forms\\Components\\Repeater::make('items')
    ->label('Items')
    ->schema([
        Forms\\Components\\TextInput::make('name')->required(),
        Forms\\Components\\TextInput::make('quantity')->numeric()->required(),
    ])
    ->defaultItems(1)
    ->minItems(1)
    ->maxItems(10);`,
      
      RichEditor: `Forms\\Components\\RichEditor::make('content')
    ->label('Content')
    ->toolbarButtons(['bold', 'italic', 'underline', 'link', 'bulletList', 'orderedList']);`,
      
      TagsInput: `Forms\\Components\\TagsInput::make('tags')
    ->label('Tags')
    ->suggestions(['Laravel', 'Filament', 'PHP']);`,
      
      TextColumn: `Tables\\Columns\\TextColumn::make('name')
    ->searchable()
    ->sortable()
    ->label('Name');`,
      
      IconColumn: `Tables\\Columns\\IconColumn::make('is_active')
    ->boolean()
    ->trueIcon('heroicon-o-check-circle')
    ->falseIcon('heroicon-o-x-circle')
    ->trueColor('success')
    ->falseColor('danger');`,
      
      ImageColumn: `Tables\\Columns\\ImageColumn::make('image')
    ->circular()
    ->size(40);`,
      
      BooleanColumn: `Tables\\Columns\\BooleanColumn::make('is_active')
    ->label('Active')
    ->trueLabel('Yes')
    ->falseLabel('No');`,
      
      BadgeColumn: `Tables\\Columns\\BadgeColumn::make('status')
    ->colors([
        'success' => 'published',
        'warning' => 'draft',
        'danger' => 'archived',
    ]);`,
      
      TernaryFilter: `Tables\\Filters\\TernaryFilter::make('is_active')
    ->label('Active')
    ->placeholder('All')
    ->trueLabel('Active')
    ->falseLabel('Inactive');`,
      
      SelectFilter: `Tables\\Filters\\SelectFilter::make('category')
    ->label('Category')
    ->relationship('category', 'name')
    ->searchable();`,
      
      QueryBuilderFilter: `Tables\\Filters\\QueryBuilderFilter::make('filters')
    ->label('Filters')
    ->schema([
        Tables\\Filters\\QueryBuilder \\Constraints\\TextConstraint::make('name'),
        Tables\\Filters\\QueryBuilder \\Constraints\\NumberConstraint::make('price'),
    ]);`,
    };
    
    return "```php\n" + (examples[component] || `// ${component} - See Filament documentation for usage examples`) + "\n```\n";
  }

  private pluralize(word: string): string {
    if (word.endsWith("y")) return word.slice(0, -1) + "ies";
    if (word.endsWith("s") || word.endsWith("x") || word.endsWith("ch") || word.endsWith("sh")) return word + "es";
    return word + "s";
  }

  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }

  private toCamelCase(str: string): string {
    return str.charAt(0).toLowerCase() + str.slice(1);
  }

  private resolvePages(config: PlanConfig): PageDefinition[] {
    if (config.pages && config.pages.length > 0) {
      return config.pages;
    }

    const pages: PageDefinition[] = [];
    for (const resource of config.resources) {
      pages.push(
        { name: `List${this.pluralize(resource.model)}`, type: "list", resource: `${resource.model}Resource` },
        { name: `Create${resource.model}`, type: "create", resource: `${resource.model}Resource` },
        { name: `Edit${resource.model}`, type: "edit", resource: `${resource.model}Resource` },
        { name: `View${resource.model}`, type: "view", resource: `${resource.model}Resource` },
      );
    }

    return pages;
  }

  private resolveWidgets(config: PlanConfig): WidgetDefinition[] {
    if (config.widgets && config.widgets.length > 0) {
      return config.widgets;
    }

    const widgets: WidgetDefinition[] = [];
    widgets.push({ name: "StatsOverviewWidget", type: "stats" });

    for (const resource of config.resources) {
      widgets.push({ name: `${resource.model}TableWidget`, type: "table", resource: `${resource.model}Resource` });
    }

    return widgets;
  }

  private resolveActions(config: PlanConfig): ActionDefinition[] {
    if (config.actions && config.actions.length > 0) {
      return config.actions;
    }

    const actions: ActionDefinition[] = [];
    for (const resource of config.resources) {
      actions.push(
        { name: "CreateAction", scope: "resource", resource: `${resource.model}Resource`, confirmation: false },
        { name: "EditAction", scope: "table", resource: `${resource.model}Resource`, confirmation: false },
        { name: "DeleteAction", scope: "table", resource: `${resource.model}Resource`, confirmation: true },
        { name: "DeleteBulkAction", scope: "bulk", resource: `${resource.model}Resource`, confirmation: true },
      );
    }

    return actions;
  }
}

export async function generateQuickPlan(description: string, version: "4.x" | "5.x" = "5.x"): Promise<string> {
  // Parse the description to extract intent
  const parsed = parseDescription(description);
  
  const generator = new PlanGenerator(version);
  
  const modelName = parsed.modelName;
  const attributes = parsed.fields.map(f => ({
    name: f.name,
    type: f.type,
    required: f.required,
  }));
  
  const relationships = parsed.relationships.map(r => ({
    type: r.type,
    related: r.related,
  }));
  
  // Build form sections based on parsed fields
  const formFields = parsed.fields.map(field => ({
    name: field.name,
    component: inferComponent(field),
    validation: field.required ? ["required"] : [],
    config: inferConfig(field),
  }));
  
  // Build table columns
  const tableColumns = parsed.fields.slice(0, 10).map(field => ({
    name: field.name,
    component: inferColumnComponent(field),
    config: inferColumnConfig(field),
  }));
  
  return await generator.generatePlan({
    name: `${modelName} Management`,
    description: description,
    filamentVersion: version,
    models: [{
      name: modelName,
      attributes,
      relationships,
      traits: ["SoftDeletes"],
    }],
    resources: [{
      model: modelName,
      navigationGroup: "Management",
      form: {
        sections: [{
          title: "Details",
          columns: 2,
          fields: formFields,
        }],
      },
      table: {
        columns: tableColumns,
        filters: [
          { name: "is_active", component: "TernaryFilter", config: [] },
          { name: "search", component: "QueryBuilderFilter", config: [] },
        ],
      },
    }],
    features: parsed.features,
  });
}

function parseDescription(description: string): ParsedIntent {
  const lowerDesc = description.toLowerCase();
  
  // Extract model name from common patterns
  let modelName = "Item";
  
  // Pattern: "create/update/manage a X" or "build X"
  const namePatterns = [
    /(?:create|make|build|manage|add|implement)\s+(?:a\s+)?(\w+)/i,
    /(?:for|of)\s+(\w+)/i,
    /^(\w+)\s+(?:management|system|module|feature)/i,
  ];
  
  for (const pattern of namePatterns) {
    const match = description.match(pattern);
    if (match && match[1]) {
      modelName = match[1].charAt(0).toUpperCase() + match[1].slice(1);
      if (!['a', 'an', 'the', 'for', 'with', 'and', 'or', 'but'].includes(modelName.toLowerCase())) {
        break;
      }
    }
  }
  
  // Parse fields from description
  const fields: ParsedField[] = [];
  
  const defaultField: ParsedField = {
    name: '',
    type: 'string',
    required: false,
    isName: false,
    isDescription: false,
    isStatus: false,
    isSlug: false,
    isEmail: false,
    isPassword: false,
    isUrl: false,
    isDate: false,
    isBoolean: false,
    isImage: false,
    isForeignKey: false,
  };
  
  if (lowerDesc.includes('name') || lowerDesc.includes('title')) {
    fields.push({ ...defaultField, name: "name", type: "string", required: true, isName: true });
  }
  
  if (lowerDesc.includes('description') || lowerDesc.includes('details') || lowerDesc.includes('content')) {
    fields.push({ ...defaultField, name: "description", type: "text", required: false, isDescription: true });
  }
  
  if (lowerDesc.includes('email') || lowerDesc.includes('mail')) {
    fields.push({ ...defaultField, name: "email", type: "email", required: true, isEmail: true });
  }
  
  if (lowerDesc.includes('password') || lowerDesc.includes('auth')) {
    fields.push({ ...defaultField, name: "password", type: "password", required: true, isPassword: true });
  }
  
  if (lowerDesc.includes('slug') || lowerDesc.includes('url')) {
    fields.push({ ...defaultField, name: "slug", type: "string", required: true, isSlug: true });
  }
  
  if (lowerDesc.includes('status') || lowerDesc.includes('active') || lowerDesc.includes('enabled')) {
    fields.push({ ...defaultField, name: "is_active", type: "boolean", required: false, isStatus: true });
  }
  
  if (lowerDesc.includes('image') || lowerDesc.includes('photo') || lowerDesc.includes('avatar')) {
    fields.push({ ...defaultField, name: "image", type: "string", required: false, isImage: true });
  }
  
  if (lowerDesc.includes('date') || lowerDesc.includes('time') || lowerDesc.includes('at')) {
    fields.push({ ...defaultField, name: "created_at", type: "datetime", required: false, isDate: true });
  }
  
  // Check for relationships
  const relationships: ParsedRelationship[] = [];
  
  if (lowerDesc.includes('user')) {
    relationships.push({ type: "belongsTo", related: "User" });
  }
  
  if (lowerDesc.includes('category')) {
    relationships.push({ type: "belongsTo", related: "Category" });
  }
  
  if (lowerDesc.includes('tag')) {
    relationships.push({ type: "belongsToMany", related: "Tag" });
  }
  
  // Check for features
  const features: string[] = [];
  
  if (lowerDesc.includes('crud') || lowerDesc.includes('manage')) {
    features.push("Full CRUD operations");
  }
  
  if (lowerDesc.includes('search')) {
    features.push("Search functionality");
  }
  
  if (lowerDesc.includes('filter')) {
    features.push("Advanced filtering");
  }
  
  if (lowerDesc.includes('export')) {
    features.push("Export functionality");
  }
  
  if (lowerDesc.includes('import')) {
    features.push("Import functionality");
  }
  
  // If no fields detected, provide sensible defaults
  if (fields.length === 0) {
    fields.push({ ...defaultField, name: "name", type: "string", required: true, isName: true });
    fields.push({ ...defaultField, name: "description", type: "text", required: false, isDescription: true });
    fields.push({ ...defaultField, name: "is_active", type: "boolean", required: false, isStatus: true });
  }
  
  return {
    modelName,
    fields,
    relationships,
    features: features.length > 0 ? features : ["Standard CRUD operations"],
  };
}

function inferComponent(field: ParsedField): string {
  if (field.isName) return "TextInput";
  if (field.isDescription) return "Textarea";
  if (field.isEmail) return "TextInput"; // Could also use EmailInput in v5
  if (field.isPassword) return "TextInput"; // PasswordInput in v5
  if (field.isSlug) return "TextInput"; // SlugInput in v5
  if (field.isStatus || field.isBoolean) return "Toggle";
  if (field.isImage) return "FileUpload";
  if (field.isDate) return "DateTimePicker";
  
  switch (field.type) {
    case "text":
      return "Textarea";
    case "integer":
    case "bigInteger":
    case "decimal":
    case "float":
      return "TextInput";
    case "boolean":
      return "Toggle";
    case "date":
      return "DatePicker";
    case "datetime":
      return "DateTimePicker";
    case "json":
      return "KeyValue";
    case "email":
      return "TextInput";
    case "url":
      return "TextInput";
    case "password":
      return "TextInput";
    default:
      return "TextInput";
  }
}

function inferConfig(field: ParsedField): string[] {
  const config: string[] = [];
  
  if (field.isName) {
    config.push("->maxLength(255)");
  }
  
  if (field.isDescription) {
    config.push("->rows(3)");
  }
  
  if (field.isSlug) {
    config.push("->unique()");
  }
  
  if (field.isEmail) {
    config.push("->email()");
  }
  
  if (field.isStatus || field.isBoolean) {
    config.push("->default(true)");
  }
  
  if (field.isImage) {
    config.push("->image()");
    config.push("->directory('uploads')");
  }
  
  return config;
}

function inferColumnComponent(field: ParsedField): string {
  if (field.isStatus || field.isBoolean) return "IconColumn";
  if (field.isImage) return "ImageColumn";
  if (field.isDate || field.type === "datetime") return "TextColumn";
  
  return "TextColumn";
}

function inferColumnConfig(field: ParsedField): string[] {
  const config: string[] = [];
  
  if (field.isName || field.isDescription) {
    config.push("->searchable()");
    config.push("->sortable()");
  }
  
  if (field.isStatus || field.isBoolean) {
    config.push("->boolean()");
    config.push("->trueIcon('heroicon-o-check-circle')");
    config.push("->falseIcon('heroicon-o-x-circle')");
    config.push("->colors(['success' => true, 'danger' => false])");
  }
  
  if (field.isDate || field.type === "datetime") {
    config.push("->dateTime()");
    config.push("->sortable()");
  }
  
  return config;
}
