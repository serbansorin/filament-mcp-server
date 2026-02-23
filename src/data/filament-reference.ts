export interface ComponentInfo {
  name: string;
  namespace: string;
  description: string;
  docsUrl: string;
  examples?: string[];
}

export interface CategoryInfo {
  name: string;
  slug: string;
  description: string;
  components: ComponentInfo[];
}

export interface VersionReference {
  version: string;
  baseNamespace: string;
  docsBaseUrl: string;
  categories: CategoryInfo[];
}

export const filamentV4Reference: VersionReference = {
  version: "4.x",
  baseNamespace: "Filament",
  docsBaseUrl: "https://filamentphp.com/docs/4.x",
  categories: [
    {
      name: "Forms",
      slug: "forms",
      description: "Form builder components",
      components: [
        { name: "TextInput", namespace: "Filament\\Forms\\Components\\TextInput", description: "Text input field", docsUrl: "https://filamentphp.com/docs/4.x/forms/text-input", examples: ["->maxLength(255)", "->email()", "->required()"] },
        { name: "Textarea", namespace: "Filament\\Forms\\Components\\Textarea", description: "Multi-line text input", docsUrl: "https://filamentphp.com/docs/4.x/forms/textarea", examples: ["->rows(4)", "->maxLength(5000)"] },
        { name: "Select", namespace: "Filament\\Forms\\Components\\Select", description: "Dropdown select field", docsUrl: "https://filamentphp.com/docs/4.x/forms/select", examples: ["->options([...])", "->relationship('relation', 'column')", "->searchable()"] },
        { name: "Checkbox", namespace: "Filament\\Forms\\Components\\Checkbox", description: "Boolean checkbox", docsUrl: "https://filamentphp.com/docs/4.x/forms/checkbox", examples: ["->inline()", "->default(true)"] },
        { name: "Toggle", namespace: "Filament\\Forms\\Components\\Toggle", description: "Switch toggle", docsUrl: "https://filamentphp.com/docs/4.x/forms/toggle", examples: ["->onColor('success')", "->default(true)"] },
        { name: "DatePicker", namespace: "Filament\\Forms\\Components\\DatePicker", description: "Date picker", docsUrl: "https://filamentphp.com/docs/4.x/forms/date-time-picker", examples: ["->format('Y-m-d')", "->minDate(now())"] },
        { name: "DateTimePicker", namespace: "Filament\\Forms\\Components\\DateTimePicker", description: "Date and time picker", docsUrl: "https://filamentphp.com/docs/4.x/forms/date-time-picker", examples: ["->format('Y-m-d H:i:s')"] },
        { name: "FileUpload", namespace: "Filament\\Forms\\Components\\FileUpload", description: "File upload", docsUrl: "https://filamentphp.com/docs/4.x/forms/file-upload", examples: ["->disk('s3')", "->image()"] },
        { name: "RichEditor", namespace: "Filament\\Forms\\Components\\RichEditor", description: "WYSIWYG editor", docsUrl: "https://filamentphp.com/docs/4.x/forms/rich-editor", examples: ["->toolbarButtons(['bold', 'italic'])"] },
        { name: "Repeater", namespace: "Filament\\Forms\\Components\\Repeater", description: "Repeatable fields", docsUrl: "https://filamentphp.com/docs/4.x/forms/repeater", examples: ["->relationship('items')", "->schema([...])", "->reorderable()"] },
        { name: "Section", namespace: "Filament\\Forms\\Components\\Section", description: "Grouped fields section", docsUrl: "https://filamentphp.com/docs/4.x/forms/layout", examples: ["->schema([...])", "->columns(2)", "->collapsible()"] },
        { name: "Grid", namespace: "Filament\\Forms\\Components\\Grid", description: "Grid layout", docsUrl: "https://filamentphp.com/docs/4.x/forms/layout", examples: ["->schema([...])", "->columns(3)"] },
        { name: "Tabs", namespace: "Filament\\Forms\\Components\\Tabs", description: "Tabbed interface", docsUrl: "https://filamentphp.com/docs/4.x/forms/layout", examples: ["->tabs([...])"] },
        { name: "Hidden", namespace: "Filament\\Forms\\Components\\Hidden", description: "Hidden field", docsUrl: "https://filamentphp.com/docs/4.x/forms/hidden", examples: ["->default('value')"] },
      ],
    },
    {
      name: "Tables",
      slug: "tables",
      description: "Table builder components",
      components: [
        { name: "TextColumn", namespace: "Filament\\Tables\\Columns\\TextColumn", description: "Text column", docsUrl: "https://filamentphp.com/docs/4.x/tables/columns/text", examples: ["->searchable()", "->sortable()", "->badge()", "->money('usd')"] },
        { name: "IconColumn", namespace: "Filament\\Tables\\Columns\\IconColumn", description: "Icon column", docsUrl: "https://filamentphp.com/docs/4.x/tables/columns/icon", examples: ["->boolean()", "->colors([...])"] },
        { name: "ImageColumn", namespace: "Filament\\Tables\\Columns\\ImageColumn", description: "Image column", docsUrl: "https://filamentphp.com/docs/4.x/tables/columns/image", examples: ["->circular()", "->size(40)"] },
        { name: "ToggleColumn", namespace: "Filament\\Tables\\Columns\\ToggleColumn", description: "Toggle column", docsUrl: "https://filamentphp.com/docs/4.x/tables/columns/toggle", examples: ["->onColor('success')"] },
        { name: "SelectColumn", namespace: "Filament\\Tables\\Columns\\SelectColumn", description: "Select column", docsUrl: "https://filamentphp.com/docs/4.x/tables/columns/select", examples: ["->options([...])"] },
        { name: "SelectFilter", namespace: "Filament\\Tables\\Filters\\SelectFilter", description: "Select filter", docsUrl: "https://filamentphp.com/docs/4.x/tables/filters/select", examples: ["->relationship('relation', 'column')", "->multiple()"] },
        { name: "TernaryFilter", namespace: "Filament\\Tables\\Filters\\TernaryFilter", description: "Three-state filter", docsUrl: "https://filamentphp.com/docs/4.x/tables/filters/ternary", examples: ["->trueLabel('Yes')", "->falseLabel('No')"] },
        { name: "TrashedFilter", namespace: "Filament\\Tables\\Filters\\TrashedFilter", description: "Soft-deleted filter", docsUrl: "https://filamentphp.com/docs/4.x/tables/filters/trashed", examples: [] },
        { name: "Action", namespace: "Filament\\Tables\\Actions\\Action", description: "Custom action", docsUrl: "https://filamentphp.com/docs/4.x/tables/actions", examples: ["->action(fn ($record) => ...)", "->icon('heroicon-o-pencil')"] },
        { name: "EditAction", namespace: "Filament\\Tables\\Actions\\EditAction", description: "Edit action", docsUrl: "https://filamentphp.com/docs/4.x/tables/actions", examples: ["->modal()"] },
        { name: "DeleteAction", namespace: "Filament\\Tables\\Actions\\DeleteAction", description: "Delete action", docsUrl: "https://filamentphp.com/docs/4.x/tables/actions", examples: ["->requiresConfirmation()"] },
        { name: "BulkAction", namespace: "Filament\\Tables\\Actions\\BulkAction", description: "Bulk action", docsUrl: "https://filamentphp.com/docs/4.x/tables/actions", examples: ["->action(fn ($records) => ...)"] },
      ],
    },
    {
      name: "Infolists",
      slug: "infolists",
      description: "Info list components",
      components: [
        { name: "TextEntry", namespace: "Filament\\Infolists\\Components\\TextEntry", description: "Text entry", docsUrl: "https://filamentphp.com/docs/4.x/infolists/text-entry", examples: ["->copyable()", "->badge()", "->money('usd')"] },
        { name: "IconEntry", namespace: "Filament\\Infolists\\Components\\IconEntry", description: "Icon entry", docsUrl: "https://filamentphp.com/docs/4.x/infolists/icon-entry", examples: ["->boolean()"] },
        { name: "ImageEntry", namespace: "Filament\\Infolists\\Components\\ImageEntry", description: "Image entry", docsUrl: "https://filamentphp.com/docs/4.x/infolists/image-entry", examples: ["->circular()"] },
        { name: "Section", namespace: "Filament\\Infolists\\Components\\Section", description: "Grouped entries", docsUrl: "https://filamentphp.com/docs/4.x/infolists/layout", examples: ["->schema([...])", "->columns(2)"] },
      ],
    },
    {
      name: "Actions",
      slug: "actions",
      description: "Action components",
      components: [
        { name: "Action", namespace: "Filament\\Actions\\Action", description: "Generic action", docsUrl: "https://filamentphp.com/docs/4.x/actions/overview", examples: ["->action(fn () => ...)", "->icon('heroicon-o-plus')", "->requiresConfirmation()"] },
        { name: "CreateAction", namespace: "Filament\\Actions\\CreateAction", description: "Create action", docsUrl: "https://filamentphp.com/docs/4.x/actions/overview", examples: ["->form([...])"] },
        { name: "EditAction", namespace: "Filament\\Actions\\EditAction", description: "Edit action", docsUrl: "https://filamentphp.com/docs/4.x/actions/overview", examples: ["->form([...])"] },
        { name: "DeleteAction", namespace: "Filament\\Actions\\DeleteAction", description: "Delete action", docsUrl: "https://filamentphp.com/docs/4.x/actions/overview", examples: ["->requiresConfirmation()"] },
      ],
    },
    {
      name: "Support",
      slug: "support",
      description: "Support classes",
      components: [
        { name: "HasLabel", namespace: "Filament\\Support\\Contracts\\HasLabel", description: "Enum label interface", docsUrl: "https://filamentphp.com/docs/4.x/support/labels", examples: ["getLabel(): string"] },
        { name: "HasColor", namespace: "Filament\\Support\\Contracts\\HasColor", description: "Enum color interface", docsUrl: "https://filamentphp.com/docs/4.x/support/colors", examples: ["getColor(): string"] },
        { name: "HasIcon", namespace: "Filament\\Support\\Contracts\\HasIcon", description: "Enum icon interface", docsUrl: "https://filamentphp.com/docs/4.x/support/icons", examples: ["getIcon(): ?string"] },
        { name: "Heroicon", namespace: "Filament\\Support\\Icons\\Heroicon", description: "Heroicon constants", docsUrl: "https://filamentphp.com/docs/4.x/support/icons", examples: ["Heroicon::User", "Heroicon::PencilSquare"] },
      ],
    },
  ],
};

export const filamentV5Reference: VersionReference = {
  version: "5.x",
  baseNamespace: "Filament",
  docsBaseUrl: "https://filamentphp.com/docs/5.x",
  categories: [
    {
      name: "Schemas",
      slug: "schemas",
      description: "Schema builder components (v5)",
      components: [
        { name: "TextInput", namespace: "Filament\\Schemas\\Components\\TextInput", description: "Text input field", docsUrl: "https://filamentphp.com/docs/5.x/schemas/text-input", examples: ["->maxLength(255)", "->email()", "->live()"] },
        { name: "Select", namespace: "Filament\\Schemas\\Components\\Select", description: "Dropdown select field", docsUrl: "https://filamentphp.com/docs/5.x/schemas/select", examples: ["->options([...])", "->relationship('relation', 'column')"] },
        { name: "Section", namespace: "Filament\\Schemas\\Components\\Section", description: "Grouped fields section", docsUrl: "https://filamentphp.com/docs/5.x/schemas/layouts", examples: ["->schema([...])", "->columns(2)"] },
        { name: "Grid", namespace: "Filament\\Schemas\\Components\\Grid", description: "Grid layout", docsUrl: "https://filamentphp.com/docs/5.x/schemas/layouts", examples: ["->columns(3)"] },
        { name: "Repeater", namespace: "Filament\\Schemas\\Components\\Repeater", description: "Repeatable fields", docsUrl: "https://filamentphp.com/docs/5.x/schemas/repeater", examples: ["->relationship('items')", "->reorderable()"] },
        { name: "Get", namespace: "Filament\\Schemas\\Components\\Utilities\\Get", description: "Get field values utility", docsUrl: "https://filamentphp.com/docs/5.x/schemas/utilities", examples: ["fn (Get $get) => $get('field_name')"] },
        { name: "Set", namespace: "Filament\\Schemas\\Components\\Utilities\\Set", description: "Set field values utility", docsUrl: "https://filamentphp.com/docs/5.x/schemas/utilities", examples: ["fn (Set $set, $state) => $set('field', $state)"] },
      ],
    },
    {
      name: "Forms",
      slug: "forms",
      description: "Form builder components",
      components: filamentV4Reference.categories[0].components.map(c => ({...c, namespace: c.namespace.replace("4.x", "5.x"), docsUrl: c.docsUrl.replace("4.x", "5.x")})),
    },
    {
      name: "Tables",
      slug: "tables",
      description: "Table builder components",
      components: filamentV4Reference.categories[1].components.map(c => ({...c, namespace: c.namespace.replace("4.x", "5.x"), docsUrl: c.docsUrl.replace("4.x", "5.x")})),
    },
    {
      name: "Infolists",
      slug: "infolists",
      description: "Info list components",
      components: filamentV4Reference.categories[2].components.map(c => ({...c, namespace: c.namespace.replace("4.x", "5.x"), docsUrl: c.docsUrl.replace("4.x", "5.x")})),
    },
    {
      name: "Actions",
      slug: "actions",
      description: "Action components",
      components: filamentV4Reference.categories[3].components.map(c => ({...c, namespace: c.namespace.replace("4.x", "5.x"), docsUrl: c.docsUrl.replace("4.x", "5.x")})),
    },
    {
      name: "Support",
      slug: "support",
      description: "Support classes",
      components: filamentV4Reference.categories[4].components.map(c => ({...c, namespace: c.namespace.replace("4.x", "5.x"), docsUrl: c.docsUrl.replace("4.x", "5.x")})),
    },
  ],
};

export const documentationSections = {
  v4: [
    { category: "introduction", sections: ["overview", "installation", "ai", "help"] },
    { category: "resources", sections: ["overview", "listing-records", "creating-records", "editing-records"] },
    { category: "forms", sections: ["overview", "text-input", "select", "repeater", "layout"] },
    { category: "tables", sections: ["overview", "columns", "filters", "actions"] },
    { category: "actions", sections: ["overview", "modals"] },
  ],
  v5: [
    { category: "introduction", sections: ["overview", "installation", "ai", "help"] },
    { category: "schemas", sections: ["overview", "layouts", "text-input", "select"] },
    { category: "resources", sections: ["overview", "listing-records", "creating-records", "editing-records"] },
    { category: "forms", sections: ["overview", "text-input", "select", "repeater", "layout"] },
    { category: "tables", sections: ["overview", "columns", "filters", "actions"] },
    { category: "actions", sections: ["overview", "modals"] },
  ],
};

export const artisanCommands = {
  v4: [
    { command: "php artisan make:filament-resource {Model}", description: "Create a new Filament resource" },
    { command: "php artisan make:filament-resource {Model} --view --soft-deletes", description: "Create resource with view and soft deletes" },
    { command: "php artisan make:filament-relation-manager {Resource} {relationship} {title_column}", description: "Create a relation manager" },
    { command: "php artisan make:filament-panel {name}", description: "Create a new Filament panel" },
    { command: "php artisan make:filament-widget {Name}", description: "Create a Filament widget" },
  ],
  v5: [
    { command: "php artisan make:filament-resource {Model}", description: "Create a new Filament resource" },
    { command: "php artisan make:filament-resource {Model} --view --soft-deletes", description: "Create resource with view and soft deletes" },
    { command: "php artisan make:filament-relation-manager {Resource} {relationship} {title_column}", description: "Create a relation manager" },
    { command: "php artisan make:filament-panel {name}", description: "Create a new Filament panel" },
    { command: "php artisan make:filament-widget {Name}", description: "Create a Filament widget" },
  ],
};

export const relationshipTypes = [
  { type: "hasMany", description: "One-to-many relationship", example: "return $this->hasMany(Invoice::class);", relationManager: true },
  { type: "belongsTo", description: "Inverse of hasMany/hasOne", example: "return $this->belongsTo(Customer::class);", relationManager: false },
  { type: "belongsToMany", description: "Many-to-many relationship", example: "return $this->belongsToMany(Tag::class);", relationManager: true },
  { type: "hasOne", description: "One-to-one relationship", example: "return $this->hasOne(Profile::class);", relationManager: false },
  { type: "morphMany", description: "Polymorphic one-to-many", example: "return $this->morphMany(Comment::class, 'commentable');", relationManager: true },
  { type: "morphTo", description: "Inverse polymorphic", example: "return $this->morphTo();", relationManager: false },
];
