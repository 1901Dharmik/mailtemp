// The form design model: pure functions only (no React, no browser APIs, no "@/" imports),
// so the builder canvas, the live preview and the exported code share one rule set.

export type FieldType =
  | "richtext"
  | "divider"
  | "step"
  | "text"
  | "email"
  | "phone"
  | "url"
  | "number"
  | "password"
  | "textarea"
  | "select"
  | "radio"
  | "checkboxes"
  | "checkbox"
  | "switch"
  | "date"
  | "slider"
  | "rating"
  | "file";

/** Which kinds of file an upload field takes. */
export type FileKind = "any" | "documents" | "pdf" | "images";

export const FILE_KINDS: Record<FileKind, { label: string; extensions: string[] }> = {
  any: { label: "Any file", extensions: [] },
  documents: {
    label: "Documents (PDF, Word, Excel, PowerPoint, text)",
    extensions: ["pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "csv", "rtf", "odt"],
  },
  pdf: { label: "PDF only", extensions: ["pdf"] },
  images: { label: "Pictures", extensions: ["png", "jpg", "jpeg", "gif", "webp"] },
};
export const MAX_FILES = 10;
export const MAX_FILE_MB = 50;

/** What the form knows about a chosen file. The file itself stays in the browser. */
export interface FormFile {
  name: string;
  /** In bytes. */
  size: number;
}

export type FieldWidth = "full" | "half" | "third";
export type ButtonAlign = "left" | "center" | "right" | "full";
/** How a form with several steps shows where the visitor is. */
export type ProgressStyle = "steps" | "bar" | "none";

export interface FormField {
  id: string;
  type: FieldType;
  /** The key this answer is stored under; a valid, unique identifier. */
  name: string;
  label: string;
  description: string;
  placeholder: string;
  required: boolean;
  width: FieldWidth;
  options: string[];
  /** Number limits, slider range, or (max) the number of stars. null = no limit. */
  min: number | null;
  max: number | null;
  step: number;
  /** 0 = no limit. */
  minLength: number;
  maxLength: number;
  rows: number;
  /** Rich text content, only for the text element. */
  html: string;
  /** Upload fields only: the kinds of file taken, and the largest size in MB (0 = no limit). */
  accept: FileKind;
  maxFileMb: number;
}

export interface FormSettings {
  submitLabel: string;
  showReset: boolean;
  resetLabel: string;
  successMessage: string;
  width: number;
  gap: number;
  card: boolean;
  buttonAlign: ButtonAlign;
  requiredMark: boolean;
  /** Only used when the form has several steps. */
  nextLabel: string;
  backLabel: string;
  progress: ProgressStyle;
}

export interface FormDoc {
  settings: FormSettings;
  fields: FormField[];
}

export type FormValue = string | number | boolean | string[] | FormFile[] | undefined;
export type FormValues = Record<string, FormValue>;

export const MIN_FORM_WIDTH = 320;
export const MAX_FORM_WIDTH = 960;

export const FIELD_LABELS: Record<FieldType, string> = {
  richtext: "Rich text",
  divider: "Divider",
  step: "New step",
  text: "Short answer",
  email: "Email",
  phone: "Phone",
  url: "Website",
  number: "Number",
  password: "Password",
  textarea: "Long answer",
  select: "Dropdown",
  radio: "Single choice",
  checkboxes: "Multiple choice",
  checkbox: "Checkbox",
  switch: "Switch",
  date: "Date",
  slider: "Slider",
  rating: "Star rating",
  file: "File upload",
};

export const FIELD_GROUPS: Array<{ label: string; types: FieldType[] }> = [
  { label: "Content", types: ["richtext", "divider", "step"] },
  {
    label: "Text answers",
    types: ["text", "textarea", "email", "phone", "url", "number", "password"],
  },
  { label: "Choices", types: ["select", "radio", "checkboxes", "checkbox", "switch"] },
  { label: "Other", types: ["file", "date", "slider", "rating"] },
];

const CHOICE_TYPES: FieldType[] = ["select", "radio", "checkboxes"];
const TEXT_TYPES: FieldType[] = ["text", "textarea", "password"];

/** Text, dividers and step starts show content; every other element collects an answer. */
export function isInput(field: FormField): boolean {
  return field.type !== "richtext" && field.type !== "divider" && field.type !== "step";
}
export function hasOptions(type: FieldType): boolean {
  return CHOICE_TYPES.includes(type);
}
export function hasPlaceholder(type: FieldType): boolean {
  return ["text", "email", "phone", "url", "number", "password", "textarea", "select"].includes(
    type,
  );
}
export function hasLength(type: FieldType): boolean {
  return TEXT_TYPES.includes(type);
}

let counter = 0;
export function newFormId(prefix: string): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// ---------- names ----------

const RESERVED = new Set([
  "default",
  "class",
  "function",
  "return",
  "new",
  "delete",
  "typeof",
  "var",
  "let",
  "const",
  "in",
  "of",
  "if",
  "else",
  "for",
  "while",
  "do",
  "switch",
  "case",
  "break",
  "continue",
  "this",
  "null",
  "true",
  "false",
  "void",
  "with",
  "yield",
  "import",
  "export",
  "enum",
  "await",
  "super",
  "try",
  "catch",
  "finally",
  "throw",
  "extends",
  "static",
]);

/** Turns a label into a camelCase identifier: "Full name" -> "fullName". */
export function toFieldName(label: string): string {
  const words = label
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, " ")
    .split(/[\s_-]+/)
    .filter(Boolean);
  let name = words
    .map((w, i) =>
      i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join("")
    .replace(/[^A-Za-z0-9]/g, "");
  if (!name) name = "field";
  if (/^[0-9]/.test(name) || RESERVED.has(name))
    name = `field${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  return name.slice(0, 40);
}

export function isValidFieldName(name: string): boolean {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !RESERVED.has(name);
}

/** `base`, or `base2`, `base3`… when other fields already use it. */
export function uniqueFieldName(fields: FormField[], base: string, exceptId?: string): string {
  const taken = new Set(fields.filter((f) => f.id !== exceptId).map((f) => f.name));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}${n}`)) n += 1;
  return `${base}${n}`;
}

// ---------- rich text safety ----------

const RICH_TAGS = new Set([
  "p",
  "h1",
  "h2",
  "h3",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "br",
  "blockquote",
  "span",
  "code",
  "pre",
  "mark",
  "sub",
  "sup",
  "hr",
  "img",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "div",
  "label",
  "input",
  "details",
  "summary",
  "iframe",
]);
const VOID_TAGS = new Set(["br", "hr", "img", "input"]);
const VIDEO_SRC =
  /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/[\w-]{6,20}(\?[\w=&;%.:\/-]*)?$/;
/** Marker attributes the editor's checklists, show/hide sections, notices and videos rely on. */
const DATA_ATTRS: Record<string, { tags: string[]; value: RegExp }> = {
  "data-type": { tags: ["ul", "li", "div"], value: /^(taskList|taskItem|detailsContent)$/ },
  "data-checked": { tags: ["li"], value: /^(true|false)$/ },
  "data-callout": { tags: ["div"], value: /^(info|success|warning)$/ },
  "data-youtube-video": { tags: ["div"], value: /^$/ },
  open: { tags: ["details"], value: /^(open)?$/ },
};
const IMAGE_SRC =
  /^(https?:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+)$/i;
const SAFE_STYLE: Record<string, RegExp> = {
  "text-align": /^(left|center|right|justify)$/,
  color: /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i,
  "font-family": /^[\w\s,'"-]+$/,
  "font-size": /^\d{1,3}(\.\d+)?(px|em|rem|%)$/,
  "background-color": /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\))$/i,
};

function escapeText(value: string): string {
  return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Keeps only the formatting the text editor can produce; everything else is dropped or escaped. */
export function safeRichHtml(html: string): string {
  let out = "";
  let last = 0;
  const tag = /<\s*(\/?)\s*([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    out += escapeText(html.slice(last, m.index));
    last = m.index + m[0].length;
    const name = (m[2] ?? "").toLowerCase();
    if (!RICH_TAGS.has(name)) continue;
    if (m[1]) {
      // A video that was dropped must not leave its closing tag behind.
      if (name === "iframe" && !/<iframe [^>]*>$/.test(out)) continue;
      if (!VOID_TAGS.has(name)) out += `</${name}>`;
      continue;
    }
    let attrs = "";
    let inputKind = "";
    let ticked = false;
    const attr = /([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    const source = m[3] ?? "";
    for (let a = attr.exec(source); a; a = attr.exec(source)) {
      const key = (a[1] ?? "").toLowerCase();
      const value = (a[2] ?? a[3] ?? "").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
      if (key === "href" && name === "a" && /^(https?:\/\/|mailto:|tel:)/i.test(value.trim())) {
        attrs += ` href="${escapeAttr(value.trim())}" target="_blank" rel="noopener noreferrer"`;
      } else if (key === "src" && name === "img" && IMAGE_SRC.test(value.trim())) {
        attrs += ` src="${escapeAttr(value.trim())}"`;
      } else if ((key === "alt" || key === "title") && name === "img") {
        attrs += ` ${key}="${escapeAttr(value)}"`;
      } else if (
        (key === "colspan" || key === "rowspan") &&
        (name === "td" || name === "th") &&
        /^\d{1,2}$/.test(value)
      ) {
        attrs += ` ${key}="${value}"`;
      } else if (key === "src" && name === "iframe" && VIDEO_SRC.test(value.trim())) {
        attrs += ` src="${escapeAttr(value.trim())}" title="Video" loading="lazy" allowfullscreen=""`;
      } else if (name === "input") {
        if (key === "type") inputKind = value.toLowerCase();
        if (key === "checked") ticked = true;
      } else if (DATA_ATTRS[key]?.tags.includes(name) && DATA_ATTRS[key].value.test(value)) {
        attrs += ` ${key}="${value}"`;
      } else if (key === "style") {
        const kept = value
          .split(";")
          .map((rule) => {
            const i = rule.indexOf(":");
            if (i < 0) return "";
            const prop = rule.slice(0, i).trim().toLowerCase();
            const val = rule.slice(i + 1).trim();
            return SAFE_STYLE[prop]?.test(val) ? `${prop}: ${val}` : "";
          })
          .filter(Boolean)
          .join("; ");
        if (kept) attrs += ` style="${escapeAttr(kept)}"`;
      }
    }
    // A picture without a safe address is dropped altogether.
    if ((name === "img" || name === "iframe") && !attrs.includes(" src=")) continue;
    // The only input is a checklist tick box, which visitors cannot change.
    if (name === "input") {
      if (inputKind !== "checkbox") continue;
      attrs = ` type="checkbox" disabled=""${ticked ? ' checked="checked"' : ""}`;
    }
    out += `<${name}${attrs}>`;
  }
  return out + escapeText(html.slice(last));
}

/** True when rich text shows nothing: no words, picture, line or table. */
export function isRichTextEmpty(html: string): boolean {
  return !richTextToPlain(html) && !/<(img|hr|table|iframe)\b/i.test(html);
}

/** The words of a piece of rich text, without tags. */
export function richTextToPlain(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- creating ----------

export const DEFAULT_SETTINGS: FormSettings = {
  submitLabel: "Submit",
  showReset: false,
  resetLabel: "Clear",
  successMessage: "Thanks! Your answers have been sent.",
  width: 560,
  gap: 16,
  card: true,
  buttonAlign: "left",
  requiredMark: true,
  nextLabel: "Next",
  backLabel: "Back",
  progress: "steps",
};

const FIELD_DEFAULTS: Record<FieldType, Partial<FormField>> = {
  richtext: {
    label: "Text",
    html: "<h2>Section title</h2><p>Add details, instructions or anything else here.</p>",
  },
  divider: { label: "Divider" },
  step: { label: "Next step" },
  text: { label: "Name", placeholder: "Your name" },
  email: { label: "Email", placeholder: "you@example.com" },
  phone: { label: "Phone", placeholder: "+91 98765 43210" },
  url: { label: "Website", placeholder: "https://" },
  number: { label: "Number", placeholder: "0" },
  password: { label: "Password", placeholder: "At least 8 characters", minLength: 8 },
  textarea: { label: "Message", placeholder: "Write your message", rows: 4 },
  select: {
    label: "Choose one",
    placeholder: "Select an option",
    options: ["Option 1", "Option 2", "Option 3"],
  },
  radio: { label: "Pick one", options: ["Option 1", "Option 2", "Option 3"] },
  checkboxes: { label: "Pick any", options: ["Option 1", "Option 2", "Option 3"] },
  checkbox: { label: "I agree to the terms" },
  switch: { label: "Send me updates" },
  date: { label: "Date" },
  slider: { label: "How many?", min: 0, max: 100, step: 1 },
  rating: { label: "Your rating", max: 5 },
  file: {
    label: "Upload a document",
    description: "PDF, Word, Excel, PowerPoint or text, up to 10 MB.",
    accept: "documents",
    max: 1,
    maxFileMb: 10,
  },
};

export function createField(type: FieldType, patch: Partial<FormField> = {}): FormField {
  const base: FormField = {
    id: newFormId("f"),
    type,
    name: "",
    label: FIELD_LABELS[type],
    description: "",
    placeholder: "",
    required: false,
    width: "full",
    options: [],
    min: null,
    max: null,
    step: 1,
    minLength: 0,
    maxLength: 0,
    rows: 4,
    html: "",
    accept: "any",
    maxFileMb: 0,
    ...FIELD_DEFAULTS[type],
    ...patch,
  };
  return { ...base, name: base.name || toFieldName(base.label) };
}

export function blankForm(): FormDoc {
  return { settings: { ...DEFAULT_SETTINGS }, fields: [] };
}

// ---------- editing ----------

function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length, Math.round(index)));
}

/** Adds a field at `index` (end when left out) and makes its name unique. */
export function addField(doc: FormDoc, field: FormField, index?: number): FormDoc {
  const named = {
    ...field,
    name: uniqueFieldName(doc.fields, field.name || toFieldName(field.label)),
  };
  const at = clampIndex(index ?? doc.fields.length, doc.fields.length);
  return { ...doc, fields: [...doc.fields.slice(0, at), named, ...doc.fields.slice(at)] };
}

export function updateField(doc: FormDoc, id: string, patch: Partial<FormField>): FormDoc {
  if (!doc.fields.some((f) => f.id === id)) return doc;
  return {
    ...doc,
    fields: doc.fields.map((f) => (f.id === id ? { ...f, ...patch, id: f.id } : f)),
  };
}

/** Changes a label; the name follows along while it was still the automatic one. */
export function setFieldLabel(doc: FormDoc, id: string, label: string): FormDoc {
  const field = doc.fields.find((f) => f.id === id);
  if (!field) return doc;
  const auto = uniqueFieldName(doc.fields, toFieldName(field.label), id);
  const name =
    field.name === auto ? uniqueFieldName(doc.fields, toFieldName(label), id) : field.name;
  return updateField(doc, id, { label, name });
}

export function removeField(doc: FormDoc, id: string): FormDoc {
  if (!doc.fields.some((f) => f.id === id)) return doc;
  return { ...doc, fields: doc.fields.filter((f) => f.id !== id) };
}

export function duplicateField(doc: FormDoc, id: string): { doc: FormDoc; id: string } | undefined {
  const index = doc.fields.findIndex((f) => f.id === id);
  const field = doc.fields[index];
  if (!field) return undefined;
  const copy = { ...field, id: newFormId("f"), options: [...field.options] };
  return { doc: addField(doc, copy, index + 1), id: copy.id };
}

/** Moves a field so it ends up at position `toIndex` of the list. */
export function moveField(doc: FormDoc, id: string, toIndex: number): FormDoc {
  const from = doc.fields.findIndex((f) => f.id === id);
  const field = doc.fields[from];
  if (!field) return doc;
  const rest = doc.fields.filter((f) => f.id !== id);
  const at = clampIndex(toIndex, rest.length);
  if (at === from) return doc;
  return { ...doc, fields: [...rest.slice(0, at), field, ...rest.slice(at)] };
}

export function updateSettings(doc: FormDoc, patch: Partial<FormSettings>): FormDoc {
  return { ...doc, settings: { ...doc.settings, ...patch } };
}

// ---------- steps ----------

export interface FormStep {
  /** The id of the step element that starts it, or "first" for fields before any step element. */
  id: string;
  title: string;
  description: string;
  /** False for the fields that come before the first step element. */
  explicit: boolean;
  fields: FormField[];
}

/** A form has several steps as soon as it holds a step element. */
export function isMultiStep(doc: FormDoc): boolean {
  return doc.fields.some((f) => f.type === "step");
}

/** The form split at its step elements; a simple form is one step. */
export function formSteps(doc: FormDoc): FormStep[] {
  const steps: FormStep[] = [];
  let current: FormStep | undefined;
  for (const field of doc.fields) {
    if (field.type === "step") {
      current = {
        id: field.id,
        title: field.label.trim() || `Step ${steps.length + 1}`,
        description: field.description.trim(),
        explicit: true,
        fields: [],
      };
      steps.push(current);
      continue;
    }
    if (!current) {
      current = { id: "first", title: "Step 1", description: "", explicit: false, fields: [] };
      steps.push(current);
    }
    current.fields.push(field);
  }
  if (steps.length === 0)
    steps.push({ id: "first", title: "Step 1", description: "", explicit: false, fields: [] });
  return steps;
}

/** Splits a simple form into two steps, half the fields in each. */
export function toMultiStep(doc: FormDoc): FormDoc {
  if (isMultiStep(doc)) return doc;
  const half = Math.ceil(doc.fields.length / 2);
  return {
    ...doc,
    fields: [
      createField("step", { label: "Step 1", name: "step1" }),
      ...doc.fields.slice(0, half),
      createField("step", { label: "Step 2", name: "step2" }),
      ...doc.fields.slice(half),
    ],
  };
}

/** Removes every step element, so all fields show on one page again. */
export function toSingleStep(doc: FormDoc): FormDoc {
  if (!isMultiStep(doc)) return doc;
  return { ...doc, fields: doc.fields.filter((f) => f.type !== "step") };
}

export function cloneForm(doc: FormDoc): FormDoc {
  return {
    settings: { ...doc.settings },
    fields: doc.fields.map((f) => ({ ...f, id: newFormId("f"), options: [...f.options] })),
  };
}

// ---------- reading stored or imported forms ----------

function str(value: unknown, fallback: string): string {
  return typeof value === "string" ? value : fallback;
}
function num(value: unknown, fallback: number, min: number, max: number): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}
function numOrNull(value: unknown, fallback: number | null): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : value === null
      ? null
      : fallback;
}
function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}
function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}
function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

const WIDTHS = ["full", "half", "third"] as const;
const ALIGNS = ["left", "center", "right", "full"] as const;
const PROGRESS = ["steps", "bar", "none"] as const;
const KINDS = ["any", "documents", "pdf", "images"] as const;

/** Fills in anything missing and repairs ids, names and unsafe text, so any stored form opens. */
export function normalizeForm(input: unknown): FormDoc {
  const raw = record(input);
  const s = record(raw["settings"]);
  const settings: FormSettings = {
    submitLabel: str(s["submitLabel"], DEFAULT_SETTINGS.submitLabel),
    showReset: bool(s["showReset"], DEFAULT_SETTINGS.showReset),
    resetLabel: str(s["resetLabel"], DEFAULT_SETTINGS.resetLabel),
    successMessage: str(s["successMessage"], DEFAULT_SETTINGS.successMessage),
    width: num(s["width"], DEFAULT_SETTINGS.width, MIN_FORM_WIDTH, MAX_FORM_WIDTH),
    gap: num(s["gap"], DEFAULT_SETTINGS.gap, 4, 48),
    card: bool(s["card"], DEFAULT_SETTINGS.card),
    buttonAlign: pick(s["buttonAlign"], ALIGNS, DEFAULT_SETTINGS.buttonAlign),
    requiredMark: bool(s["requiredMark"], DEFAULT_SETTINGS.requiredMark),
    nextLabel: str(s["nextLabel"], DEFAULT_SETTINGS.nextLabel),
    backLabel: str(s["backLabel"], DEFAULT_SETTINGS.backLabel),
    progress: pick(s["progress"], PROGRESS, DEFAULT_SETTINGS.progress),
  };
  const fields: FormField[] = [];
  const ids = new Set<string>();
  for (const item of Array.isArray(raw["fields"]) ? raw["fields"] : []) {
    const f = record(item);
    const type = f["type"];
    if (typeof type !== "string" || !(type in FIELD_LABELS)) continue;
    const base = createField(type as FieldType);
    let id = str(f["id"], base.id);
    if (!id || ids.has(id)) id = newFormId("f");
    ids.add(id);
    const label = str(f["label"], base.label);
    const wanted = str(f["name"], "");
    const field: FormField = {
      id,
      type: base.type,
      label,
      name: uniqueFieldName(
        fields,
        isValidFieldName(wanted) ? wanted : toFieldName(wanted || label),
      ),
      description: str(f["description"], ""),
      placeholder: str(f["placeholder"], base.placeholder),
      required: bool(f["required"], false),
      width: pick(f["width"], WIDTHS, "full"),
      options: Array.isArray(f["options"])
        ? f["options"].filter((o): o is string => typeof o === "string")
        : base.options,
      min: numOrNull(f["min"], base.min),
      max: numOrNull(f["max"], base.max),
      step: num(f["step"], base.step, 0.01, 1_000_000),
      minLength: num(f["minLength"], base.minLength, 0, 10_000),
      maxLength: num(f["maxLength"], base.maxLength, 0, 10_000),
      rows: num(f["rows"], base.rows, 2, 20),
      html: safeRichHtml(str(f["html"], base.html)),
      accept: pick(f["accept"], KINDS, base.accept),
      maxFileMb: num(f["maxFileMb"], base.maxFileMb, 0, MAX_FILE_MB),
    };
    fields.push(field);
  }
  return { settings, fields };
}

// ---------- answers and validation ----------

export function sliderRange(field: FormField): { min: number; max: number } {
  const min = field.min ?? 0;
  const max = field.max ?? 100;
  return max > min ? { min, max } : { min, max: min + 1 };
}
export function ratingMax(field: FormField): number {
  return Math.max(2, Math.min(10, Math.round(field.max ?? 5)));
}

/** How many files an upload field takes. */
export function fileLimit(field: FormField): number {
  return Math.max(1, Math.min(MAX_FILES, Math.round(field.max ?? 1)));
}
/** The picked options of a multiple-choice answer. */
export function stringList(value: FormValue): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}
/** The files of an upload answer. */
export function fileList(value: FormValue): FormFile[] {
  return Array.isArray(value)
    ? value.filter((v): v is FormFile => typeof v === "object" && v !== null)
    : [];
}
/** The value for a file input's `accept`, such as ".pdf,.doc". Empty means any file. */
export function acceptAttribute(field: FormField): string {
  return FILE_KINDS[field.accept].extensions.map((e) => `.${e}`).join(",");
}
function hasAllowedKind(field: FormField, name: string): boolean {
  const allowed = FILE_KINDS[field.accept].extensions;
  if (allowed.length === 0) return true;
  const dot = name.lastIndexOf(".");
  return dot >= 0 && allowed.includes(name.slice(dot + 1).toLowerCase());
}
/** "1.5 MB", "320 KB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${Math.round((bytes / 1_048_576) * 10) / 10} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

export function defaultValue(field: FormField): FormValue {
  switch (field.type) {
    case "file":
    case "checkboxes":
      return [];
    case "checkbox":
    case "switch":
      return false;
    case "slider":
      return sliderRange(field).min;
    case "rating":
      return 0;
    case "number":
      return undefined;
    default:
      return "";
  }
}

export function defaultValues(doc: FormDoc): FormValues {
  const values: FormValues = {};
  for (const field of doc.fields) if (isInput(field)) values[field.name] = defaultValue(field);
  return values;
}

const PHONE = /^\+?[0-9\s().-]{7,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isUrl(value: string): boolean {
  return /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(value);
}

const messages = {
  required: (f: FormField) => `${f.label || "This field"} is required`,
  email: "Enter a valid email address",
  phone: "Enter a valid phone number",
  url: "Enter a web address that starts with https://",
  number: "Enter a number",
  min: (f: FormField, n: number) => `${f.label || "This"} must be ${n} or more`,
  max: (f: FormField, n: number) => `${f.label || "This"} must be ${n} or less`,
  minLength: (f: FormField, n: number) => `${f.label || "This"} must be at least ${n} characters`,
  maxLength: (f: FormField, n: number) => `${f.label || "This"} must be at most ${n} characters`,
  choose: "Choose an option",
  chooseAny: "Choose at least one option",
  tick: "This box must be ticked",
  rating: "Choose a rating",
  file: "Upload a file",
  fileCount: (n: number) => (n === 1 ? "Upload one file only" : `Upload at most ${n} files`),
  fileKind: (f: FormField) =>
    `Only these files are allowed: ${FILE_KINDS[f.accept].extensions.map((e) => e.toUpperCase()).join(", ")}`,
  fileSize: (n: number) => `Each file must be ${n} MB or smaller`,
};

/** The problem with one answer, or null when it is fine. */
export function fieldError(field: FormField, value: FormValue): string | null {
  switch (field.type) {
    case "richtext":
    case "divider":
    case "step":
    case "switch":
      return null;
    case "checkbox":
      return field.required && value !== true ? messages.tick : null;
    case "checkboxes":
      return field.required && stringList(value).length === 0 ? messages.chooseAny : null;
    case "file": {
      const files = fileList(value);
      if (files.length === 0) return field.required ? messages.file : null;
      if (files.length > fileLimit(field)) return messages.fileCount(fileLimit(field));
      if (!files.every((f) => hasAllowedKind(field, f.name))) return messages.fileKind(field);
      if (field.maxFileMb > 0 && files.some((f) => f.size > field.maxFileMb * 1_048_576))
        return messages.fileSize(field.maxFileMb);
      return null;
    }
    case "select":
    case "radio":
      return field.required && !value ? messages.choose : null;
    case "rating":
      return field.required && (typeof value !== "number" || value < 1) ? messages.rating : null;
    case "slider":
      return null;
    case "number": {
      if (value === undefined || value === "")
        return field.required ? messages.required(field) : null;
      if (typeof value !== "number" || Number.isNaN(value)) return messages.number;
      if (field.min !== null && value < field.min) return messages.min(field, field.min);
      if (field.max !== null && value > field.max) return messages.max(field, field.max);
      return null;
    }
    default: {
      const text = typeof value === "string" ? value : "";
      if (!text.trim()) return field.required ? messages.required(field) : null;
      if (field.type === "email" && !EMAIL.test(text)) return messages.email;
      if (field.type === "phone" && !PHONE.test(text)) return messages.phone;
      if (field.type === "url" && !isUrl(text)) return messages.url;
      if (hasLength(field.type)) {
        if (field.minLength > 0 && text.length < field.minLength)
          return messages.minLength(field, field.minLength);
        if (field.maxLength > 0 && text.length > field.maxLength)
          return messages.maxLength(field, field.maxLength);
      }
      return null;
    }
  }
}

/** Every answer that needs fixing, keyed by field name. Empty means the form can be sent. */
export function validateForm(doc: FormDoc, values: FormValues): Record<string, string> {
  return validateFields(doc.fields, values);
}

/** The same check for some of the fields, such as those of one step. */
export function validateFields(fields: FormField[], values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (!isInput(field)) continue;
    const error = fieldError(field, values[field.name]);
    if (error) errors[field.name] = error;
  }
  return errors;
}

/** The first step holding an answer that needs fixing, or -1 when there is none. */
export function firstStepWithError(doc: FormDoc, errors: Record<string, string>): number {
  return formSteps(doc).findIndex((step) =>
    step.fields.some((f) => isInput(f) && errors[f.name] !== undefined),
  );
}

// ---------- checks before using a form ----------

export interface FormIssue {
  level: "error" | "warning";
  message: string;
  /** The field to fix, or undefined for the form as a whole. */
  fieldId?: string;
}

export function checkForm(doc: FormDoc): FormIssue[] {
  const issues: FormIssue[] = [];
  const inputs = doc.fields.filter(isInput);
  if (inputs.length === 0)
    issues.push({
      level: "error",
      message: "The form has nothing to fill in yet. Add at least one field.",
    });
  if (!doc.settings.submitLabel.trim())
    issues.push({ level: "error", message: "The send button has no text." });
  const seen = new Map<string, number>();
  for (const f of inputs) seen.set(f.name, (seen.get(f.name) ?? 0) + 1);
  for (const f of doc.fields) {
    const what = f.label || FIELD_LABELS[f.type];
    if (f.type === "richtext") {
      if (isRichTextEmpty(f.html))
        issues.push({ level: "warning", message: "A text element is empty.", fieldId: f.id });
      continue;
    }
    if (f.type === "divider" || f.type === "step") continue;
    if (!f.label.trim())
      issues.push({
        level: "error",
        message: `A ${FIELD_LABELS[f.type].toLowerCase()} field has no label.`,
        fieldId: f.id,
      });
    if (!isValidFieldName(f.name))
      issues.push({
        level: "error",
        message: `“${what}” needs a field name made of letters and numbers, starting with a letter.`,
        fieldId: f.id,
      });
    else if ((seen.get(f.name) ?? 0) > 1)
      issues.push({
        level: "error",
        message: `“${what}” uses the field name “${f.name}”, which another field also uses.`,
        fieldId: f.id,
      });
    if (hasOptions(f.type)) {
      const options = f.options.map((o) => o.trim()).filter(Boolean);
      if (options.length === 0)
        issues.push({
          level: "error",
          message: `“${what}” has no options to choose from.`,
          fieldId: f.id,
        });
      else if (options.length === 1)
        issues.push({ level: "warning", message: `“${what}” has only one option.`, fieldId: f.id });
      if (new Set(options).size !== options.length)
        issues.push({
          level: "warning",
          message: `“${what}” lists the same option twice.`,
          fieldId: f.id,
        });
    }
    if (
      (f.type === "number" || f.type === "slider") &&
      f.min !== null &&
      f.max !== null &&
      f.min >= f.max &&
      !(f.type === "number" && f.min === f.max)
    )
      issues.push({
        level: "error",
        message: `“${what}” has a smallest value that is not below its largest value.`,
        fieldId: f.id,
      });
    if (hasLength(f.type) && f.maxLength > 0 && f.minLength > f.maxLength)
      issues.push({
        level: "error",
        message: `“${what}” asks for more characters than it allows.`,
        fieldId: f.id,
      });
  }
  if (isMultiStep(doc)) {
    const steps = formSteps(doc);
    if (steps.length < 2)
      issues.push({
        level: "warning",
        message: "The form has only one step. Add another step or make it a simple form.",
      });
    for (const step of steps) {
      if (step.fields.length > 0) continue;
      issues.push({
        level: "warning",
        message: `The step “${step.title}” is empty.`,
        ...(step.explicit ? { fieldId: step.id } : {}),
      });
    }
    if (!doc.settings.nextLabel.trim())
      issues.push({ level: "error", message: "The next button has no text." });
    if (!doc.settings.backLabel.trim())
      issues.push({ level: "error", message: "The back button has no text." });
  }
  return [
    ...issues.filter((i) => i.level === "error"),
    ...issues.filter((i) => i.level === "warning"),
  ];
}

// ---------- JSON ----------

export interface FormMeta {
  name: string;
}

export function exportFormJson(doc: FormDoc, meta: FormMeta): string {
  return JSON.stringify(
    { version: 1, name: meta.name, settings: doc.settings, fields: doc.fields },
    null,
    2,
  );
}

export type ImportResult =
  | { ok: true; doc: FormDoc; name: string | undefined }
  | { ok: false; error: string };

export function importFormJson(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      error: "This is not valid JSON. Check for a missing comma, quote or bracket.",
    };
  }
  const raw = record(parsed);
  if (!Array.isArray(raw["fields"])) return { ok: false, error: "The JSON needs a “fields” list." };
  const doc = normalizeForm(raw);
  if (doc.fields.length !== raw["fields"].length)
    return { ok: false, error: "Some fields have a type this builder does not know." };
  const name = raw["name"];
  return { ok: true, doc, name: typeof name === "string" && name.trim() ? name : undefined };
}

// ---------- shadcn code ----------

const q = (value: string) => JSON.stringify(value);

function options(field: FormField): string[] {
  return [...new Set(field.options.map((o) => o.trim()).filter(Boolean))];
}

/** The zod rule for one field, mirroring `fieldError`. */
export function fieldSchema(field: FormField): string {
  const optionalText = (rule: string) => (field.required ? rule : `${rule}.or(z.literal(""))`);
  switch (field.type) {
    case "email":
      return optionalText(
        `z.string()${field.required ? `.min(1, ${q(messages.required(field))})` : ""}.email(${q(messages.email)})`,
      );
    case "url":
      return optionalText(
        `z.string()${field.required ? `.min(1, ${q(messages.required(field))})` : ""}.url(${q(messages.url)})`,
      );
    case "phone":
      return optionalText(
        `z.string()${field.required ? `.min(1, ${q(messages.required(field))})` : ""}.regex(${PHONE.toString()}, ${q(messages.phone)})`,
      );
    case "number": {
      let rule = `z.number({ required_error: ${q(messages.required(field))}, invalid_type_error: ${q(messages.number)} })`;
      if (field.min !== null) rule += `.min(${field.min}, ${q(messages.min(field, field.min))})`;
      if (field.max !== null) rule += `.max(${field.max}, ${q(messages.max(field, field.max))})`;
      return field.required ? rule : `${rule}.optional()`;
    }
    case "select":
    case "radio":
      return field.required ? `z.string().min(1, ${q(messages.choose)})` : "z.string()";
    case "checkboxes":
      return `z.array(z.string())${field.required ? `.min(1, ${q(messages.chooseAny)})` : ""}`;
    case "checkbox":
      return field.required
        ? `z.boolean().refine((value) => value, ${q(messages.tick)})`
        : "z.boolean()";
    case "switch":
      return "z.boolean()";
    case "file": {
      let rule = `z\n    .array(z.custom<File>((value) => value instanceof File))`;
      if (field.required) rule += `\n    .min(1, ${q(messages.file)})`;
      rule += `\n    .max(${fileLimit(field)}, ${q(messages.fileCount(fileLimit(field)))})`;
      const allowed = FILE_KINDS[field.accept].extensions;
      if (allowed.length > 0)
        rule += `\n    .refine(\n      (files) => files.every((file) => /\\.(${allowed.join("|")})$/i.test(file.name)),\n      ${q(messages.fileKind(field))},\n    )`;
      if (field.maxFileMb > 0)
        rule += `\n    .refine(\n      (files) => files.every((file) => file.size <= ${field.maxFileMb} * 1024 * 1024),\n      ${q(messages.fileSize(field.maxFileMb))},\n    )`;
      return rule;
    }
    case "slider":
      return "z.number()";
    case "rating":
      return field.required ? `z.number().min(1, ${q(messages.rating)})` : "z.number()";
    case "date":
      return field.required ? `z.string().min(1, ${q(messages.required(field))})` : "z.string()";
    default: {
      let rule = field.type === "password" ? "z.string()" : "z.string().trim()";
      if (field.minLength > 0)
        rule += `.min(${field.minLength}, ${q(messages.minLength(field, field.minLength))})`;
      else if (field.required) rule += `.min(1, ${q(messages.required(field))})`;
      if (field.maxLength > 0)
        rule += `.max(${field.maxLength}, ${q(messages.maxLength(field, field.maxLength))})`;
      return !field.required && field.minLength > 0 ? `${rule}.or(z.literal(""))` : rule;
    }
  }
}

const SPAN: Record<FieldWidth, string> = {
  full: "col-span-6",
  half: "col-span-6 sm:col-span-3",
  third: "col-span-6 sm:col-span-2",
};

const RICH_CLASS =
  "space-y-3 text-sm leading-relaxed [&_h1]:text-2xl [&_h1]:font-bold [&_h2]:text-xl [&_h2]:font-semibold [&_h3]:text-lg [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:font-mono [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_hr]:border-border [&_img]:max-w-full [&_img]:rounded-md [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:bg-muted [&_th]:p-2 [&_th]:text-left [&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 [&_ul[data-type=taskList]>li]:flex [&_ul[data-type=taskList]>li]:gap-2 [&_details]:rounded-md [&_details]:border [&_details]:p-3 [&_summary]:cursor-pointer [&_summary]:font-medium [&_div[data-callout]]:rounded-md [&_div[data-callout]]:border [&_div[data-callout]]:bg-muted [&_div[data-callout]]:p-3 [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-md";

/** The shadcn components a form uses, in the order `shadcn add` should list them. */
export function requiredComponents(doc: FormDoc): string[] {
  const set = new Set<string>(["form", "button", "sonner"]);
  for (const f of doc.fields) {
    if (["text", "email", "phone", "url", "number", "password", "date", "file"].includes(f.type))
      set.add("input");
    if (f.type === "textarea") set.add("textarea");
    if (f.type === "select") set.add("select");
    if (f.type === "radio") set.add("radio-group");
    if (f.type === "checkboxes" || f.type === "checkbox") set.add("checkbox");
    if (f.type === "switch") set.add("switch");
    if (f.type === "slider") set.add("slider");
    if (f.type === "divider") set.add("separator");
  }
  if (doc.settings.card) set.add("card");
  if (isMultiStep(doc) && doc.settings.progress === "bar") set.add("progress");
  return [...set];
}

export function installCommand(doc: FormDoc): string {
  return `npx shadcn@latest add ${requiredComponents(doc).join(" ")}`;
}

export function componentName(name: string): string {
  const base = name
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
  const safe = /^[A-Za-z]/.test(base) ? base : `My${base}`;
  return safe.endsWith("Form") ? safe : `${safe}Form`;
}

function indent(text: string, spaces: number): string {
  const pad = " ".repeat(spaces);
  return text
    .split("\n")
    .map((line) => (line ? pad + line : line))
    .join("\n");
}

function labelJsx(field: FormField, mark: boolean): string {
  const star = mark && field.required ? ` <span className="text-destructive">*</span>` : "";
  return `<FormLabel>${jsxText(field.label)}${star}</FormLabel>`;
}

function jsxText(value: string): string {
  return /[{}<>&"']/.test(value) ? `{${q(value)}}` : value;
}

function describe(field: FormField): string {
  return field.description.trim()
    ? `\n<FormDescription>${jsxText(field.description)}</FormDescription>`
    : "";
}

function control(field: FormField, mark: boolean): string {
  const ph = field.placeholder ? ` placeholder=${q(field.placeholder)}` : "";
  const stacked = (inner: string) =>
    `<FormItem className="${SPAN[field.width]}">\n  ${labelJsx(field, mark)}\n${indent(inner, 2)}${indent(describe(field), 2)}\n  <FormMessage />\n</FormItem>`;
  switch (field.type) {
    case "text":
    case "email":
    case "phone":
    case "url":
    case "password":
    case "date": {
      const type = {
        text: "text",
        email: "email",
        phone: "tel",
        url: "url",
        password: "password",
        date: "date",
      }[field.type];
      return stacked(`<FormControl>\n  <Input type="${type}"${ph} {...field} />\n</FormControl>`);
    }
    case "number": {
      const limits = `${field.min !== null ? ` min={${field.min}}` : ""}${field.max !== null ? ` max={${field.max}}` : ""}${field.step !== 1 ? ` step={${field.step}}` : ""}`;
      return stacked(
        `<FormControl>\n  <Input\n    type="number"${ph}${limits}\n    name={field.name}\n    ref={field.ref}\n    onBlur={field.onBlur}\n    value={field.value ?? ""}\n    onChange={(event) =>\n      field.onChange(event.target.value === "" ? undefined : Number(event.target.value))\n    }\n  />\n</FormControl>`,
      );
    }
    case "textarea":
      return stacked(
        `<FormControl>\n  <Textarea rows={${field.rows}}${ph} {...field} />\n</FormControl>`,
      );
    case "select":
      return stacked(
        `<Select value={field.value} onValueChange={field.onChange}>\n  <FormControl>\n    <SelectTrigger>\n      <SelectValue${ph} />\n    </SelectTrigger>\n  </FormControl>\n  <SelectContent>\n${options(
          field,
        )
          .map((o) => `    <SelectItem value=${q(o)}>${jsxText(o)}</SelectItem>`)
          .join("\n")}\n  </SelectContent>\n</Select>`,
      );
    case "radio":
      return stacked(
        `<FormControl>\n  <RadioGroup value={field.value} onValueChange={field.onChange} className="grid gap-2">\n${options(
          field,
        )
          .map(
            (o) =>
              `    <FormItem className="flex items-center gap-2 space-y-0">\n      <FormControl>\n        <RadioGroupItem value=${q(o)} />\n      </FormControl>\n      <FormLabel className="font-normal">${jsxText(o)}</FormLabel>\n    </FormItem>`,
          )
          .join("\n")}\n  </RadioGroup>\n</FormControl>`,
      );
    case "checkboxes":
      return stacked(
        `<div className="grid gap-2">\n${options(field)
          .map(
            (o) =>
              `  <FormItem className="flex items-center gap-2 space-y-0">\n    <FormControl>\n      <Checkbox\n        checked={field.value.includes(${q(o)})}\n        onCheckedChange={(checked) =>\n          field.onChange(\n            checked\n              ? [...field.value, ${q(o)}]\n              : field.value.filter((value) => value !== ${q(o)}),\n          )\n        }\n      />\n    </FormControl>\n    <FormLabel className="font-normal">${jsxText(o)}</FormLabel>\n  </FormItem>`,
          )
          .join("\n")}\n</div>`,
      );
    case "checkbox":
      return `<FormItem className="${SPAN[field.width]}">\n  <div className="flex items-start gap-2">\n    <FormControl>\n      <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />\n    </FormControl>\n    <div className="grid gap-1 leading-none">\n      ${labelJsx(field, mark)}${indent(describe(field), 6)}\n    </div>\n  </div>\n  <FormMessage />\n</FormItem>`;
    case "switch":
      return `<FormItem className="${SPAN[field.width]} flex items-center justify-between gap-4 rounded-lg border p-3">\n  <div className="grid gap-1">\n    ${labelJsx(field, mark)}${indent(describe(field), 4)}\n  </div>\n  <FormControl>\n    <Switch checked={field.value} onCheckedChange={field.onChange} />\n  </FormControl>\n</FormItem>`;
    case "slider": {
      const { min, max } = sliderRange(field);
      return stacked(
        `<FormControl>\n  <div className="flex items-center gap-3">\n    <Slider\n      min={${min}}\n      max={${max}}\n      step={${field.step}}\n      value={[field.value]}\n      onValueChange={(value) => field.onChange(value[0] ?? ${min})}\n    />\n    <span className="w-10 text-right text-sm tabular-nums">{field.value}</span>\n  </div>\n</FormControl>`,
      );
    }
    case "file": {
      const accept = acceptAttribute(field);
      return stacked(
        `<FormControl>\n  <Input\n    type="file"${accept ? `\n    accept=${q(accept)}` : ""}${fileLimit(field) > 1 ? "\n    multiple" : ""}\n    name={field.name}\n    ref={field.ref}\n    onBlur={field.onBlur}\n    onChange={(event) => field.onChange(Array.from(event.target.files ?? []))}\n  />\n</FormControl>\n{field.value.length > 0 ? (\n  <ul className="text-sm text-muted-foreground">\n    {field.value.map((file) => (\n      <li key={file.name}>{file.name}</li>\n    ))}\n  </ul>\n) : null}`,
      );
    }
    case "rating":
      return stacked(
        `<FormControl>\n  <div className="flex gap-1">\n    {Array.from({ length: ${ratingMax(field)} }, (_, index) => index + 1).map((star) => (\n      <button\n        key={star}\n        type="button"\n        aria-label={\`\${star} of ${ratingMax(field)}\`}\n        aria-pressed={field.value >= star}\n        onClick={() => field.onChange(field.value === star ? 0 : star)}\n        className={field.value >= star ? "text-primary" : "text-muted-foreground/40"}\n      >\n        <Star className="h-6 w-6 fill-current" />\n      </button>\n    ))}\n  </div>\n</FormControl>`,
      );
    default:
      return "";
  }
}

function defaultLiteral(field: FormField): string | null {
  const value = defaultValue(field);
  return value === undefined ? null : JSON.stringify(value);
}

/** A ready-to-paste React component built with shadcn/ui, React Hook Form and zod. */
export function generateFormCode(doc: FormDoc, meta: FormMeta): string {
  const name = componentName(meta.name || "My");
  const inputs = doc.fields.filter(isInput);
  const used = new Set(requiredComponents(doc));
  const s = doc.settings;

  const steps = formSteps(doc);
  const multi = isMultiStep(doc);

  const imports = [
    `"use client";`,
    ``,
    ...(multi ? [`import { useState } from "react";`] : []),
    `import { zodResolver } from "@hookform/resolvers/zod";`,
    `import { useForm } from "react-hook-form";`,
    `import { toast } from "sonner";`,
    `import { z } from "zod";`,
  ];
  if (doc.fields.some((f) => f.type === "rating"))
    imports.push(`import { Star } from "lucide-react";`);
  imports.push(``, `import { Button } from "@/components/ui/button";`);
  if (used.has("card")) imports.push(`import { Card, CardContent } from "@/components/ui/card";`);
  if (used.has("checkbox")) imports.push(`import { Checkbox } from "@/components/ui/checkbox";`);
  const formParts = ["Form", "FormControl", "FormField", "FormItem", "FormLabel", "FormMessage"];
  if (inputs.some((f) => f.description.trim())) formParts.splice(2, 0, "FormDescription");
  imports.push(
    `import {\n${formParts.map((p) => `  ${p},`).join("\n")}\n} from "@/components/ui/form";`,
  );
  if (used.has("input")) imports.push(`import { Input } from "@/components/ui/input";`);
  if (used.has("progress")) imports.push(`import { Progress } from "@/components/ui/progress";`);
  if (used.has("radio-group"))
    imports.push(`import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";`);
  if (used.has("select"))
    imports.push(
      `import {\n  Select,\n  SelectContent,\n  SelectItem,\n  SelectTrigger,\n  SelectValue,\n} from "@/components/ui/select";`,
    );
  if (used.has("separator")) imports.push(`import { Separator } from "@/components/ui/separator";`);
  if (used.has("slider")) imports.push(`import { Slider } from "@/components/ui/slider";`);
  if (used.has("switch")) imports.push(`import { Switch } from "@/components/ui/switch";`);
  if (used.has("textarea")) imports.push(`import { Textarea } from "@/components/ui/textarea";`);

  const schema = `const formSchema = z.object({\n${inputs.map((f) => `  ${f.name}: ${fieldSchema(f)},`).join("\n")}\n});`;
  const defaults = inputs
    .map((f) => {
      const literal = defaultLiteral(f);
      return literal === null ? null : `      ${f.name}: ${literal},`;
    })
    .filter((line): line is string => line !== null)
    .join("\n");

  const element = (f: FormField): string => {
    if (f.type === "richtext")
      return `<div\n  className="${SPAN[f.width]} ${RICH_CLASS}"\n  dangerouslySetInnerHTML={{ __html: ${q(safeRichHtml(f.html))} }}\n/>`;
    if (f.type === "divider") return `<Separator className="${SPAN[f.width]}" />`;
    return `<FormField\n  control={form.control}\n  name="${f.name}"\n  render={({ field }) => (\n${indent(control(f, s.requiredMark), 4)}\n  )}\n/>`;
  };

  let body: string;
  if (multi) {
    const progress =
      s.progress === "steps"
        ? `<ol className="col-span-6 flex items-center gap-2">\n  {stepTitles.map((title, index) => (\n    <li\n      key={index}\n      aria-current={index === step ? "step" : undefined}\n      className="flex flex-1 items-center gap-2 last:flex-none"\n    >\n      <span\n        className={\n          index <= step\n            ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-medium text-primary-foreground"\n            : "flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground"\n        }\n      >\n        {index + 1}\n      </span>\n      <span className={index === step ? "text-sm font-medium" : "hidden text-sm text-muted-foreground sm:inline"}>\n        {title}\n      </span>\n      {index < stepTitles.length - 1 ? <span className="h-px flex-1 bg-border" /> : null}\n    </li>\n  ))}\n</ol>\n`
        : s.progress === "bar"
          ? `<div className="col-span-6 grid gap-2">\n  <p className="text-sm text-muted-foreground">\n    Step {step + 1} of {stepFields.length}\n  </p>\n  <Progress value={((step + 1) / stepFields.length) * 100} />\n</div>\n`
          : "";
    body =
      progress +
      steps
        .map((st, i) => {
          const heading = st.explicit
            ? `<div className="col-span-6 grid gap-1">\n  <h3 className="text-lg font-semibold">${jsxText(st.title)}</h3>${
                st.description
                  ? `\n  <p className="text-sm text-muted-foreground">${jsxText(st.description)}</p>`
                  : ""
              }\n</div>`
            : "";
          const inner = [heading, ...st.fields.map(element)].filter(Boolean).join("\n");
          return `{step === ${i} ? (\n  <>\n${indent(inner, 4)}\n  </>\n) : null}`;
        })
        .join("\n");
  } else {
    body = doc.fields.map(element).join("\n");
  }

  const justify = {
    left: "justify-start",
    center: "justify-center",
    right: "justify-end",
    full: "",
  }[s.buttonAlign];
  const grow = s.buttonAlign === "full" ? ` className="flex-1"` : "";
  const back = multi
    ? `  {step > 0 ? (\n    <Button type="button" variant="outline"${grow} onClick={() => setStep(step - 1)}>\n      ${jsxText(s.backLabel || "Back")}\n    </Button>\n  ) : null}\n`
    : "";
  const resetClick = multi
    ? `{() => {\n      form.reset();\n      setStep(0);\n    }}`
    : `{() => form.reset()}`;
  const submitText = multi
    ? `\n    {step < LAST_STEP ? ${q(s.nextLabel || "Next")} : ${q(s.submitLabel || "Submit")}}\n  `
    : jsxText(s.submitLabel || "Submit");
  const buttons = `<div className="col-span-6 flex gap-2${justify ? ` ${justify}` : ""}">\n${back}${
    s.showReset
      ? `  <Button type="button" variant="outline"${grow} onClick=${resetClick}>\n    ${jsxText(s.resetLabel || "Clear")}\n  </Button>\n`
      : ""
  }  <Button type="submit"${grow}>${submitText}</Button>\n</div>`;

  const submitHandler = multi
    ? `{(event) => {\n      if (step < LAST_STEP) {\n        event.preventDefault();\n        void next();\n        return;\n      }\n      void form.handleSubmit(onSubmit)(event);\n    }}`
    : `{form.handleSubmit(onSubmit)}`;
  const stepConsts = multi
    ? `\n${
        s.progress === "steps"
          ? `const stepTitles = [${steps.map((st) => q(st.title)).join(", ")}];\n`
          : ""
      }// The answers each step asks for; they are checked before moving on.\nconst stepFields: Array<Array<keyof FormValues>> = [\n${steps
        .map(
          (st) =>
            `  [${st.fields
              .filter(isInput)
              .map((f) => q(f.name))
              .join(", ")}],`,
        )
        .join("\n")}\n];\nconst LAST_STEP = stepFields.length - 1;\n`
    : "";
  const stepState = multi ? `  const [step, setStep] = useState(0);\n` : "";
  const nextFn = multi
    ? `\n  async function next() {\n    const valid = await form.trigger(stepFields[step] ?? []);\n    if (valid) setStep((value) => Math.min(value + 1, LAST_STEP));\n  }\n`
    : "";
  const afterSubmit = multi ? `\n    setStep(0);` : "";

  const form = `<Form {...form}>\n  <form\n    onSubmit=${submitHandler}\n    className="grid grid-cols-6"\n    style={{ gap: ${s.gap} }}\n    noValidate\n  >\n${indent(`${body}\n${buttons}`, 4)}\n  </form>\n</Form>`;
  const wrapped = s.card
    ? `<Card className="mx-auto w-full" style={{ maxWidth: ${s.width} }}>\n  <CardContent className="p-6">\n${indent(form, 4)}\n  </CardContent>\n</Card>`
    : `<div className="mx-auto w-full" style={{ maxWidth: ${s.width} }}>\n${indent(form, 2)}\n</div>`;

  return `${imports.join("\n")}

${schema}

type FormValues = z.infer<typeof formSchema>;
${stepConsts}
export default function ${name}() {
${stepState}  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
${defaults}
    },
  });

  function onSubmit(values: FormValues) {
    // Send the answers to your server here.${inputs.some((f) => f.type === "file") ? "\n    // Uploaded files are File objects: send them with FormData." : ""}
    console.log(values);
    toast.success(${q(s.successMessage || "Sent")});
    form.reset();${afterSubmit}
  }
${nextFn}
  return (
${indent(wrapped, 4)}
  );
}
`;
}

// ---------- ready-made forms ----------

export interface FormStarter {
  id: string;
  name: string;
  description: string;
  build: () => FormDoc;
}

function starter(settings: Partial<FormSettings>, fields: FormField[]): FormDoc {
  let doc: FormDoc = { settings: { ...DEFAULT_SETTINGS, ...settings }, fields: [] };
  for (const field of fields) doc = addField(doc, field);
  return doc;
}

export const FORM_STARTERS: FormStarter[] = [
  {
    id: "contact",
    name: "Contact us",
    description: "Name, email, topic and a message.",
    build: () =>
      starter(
        {
          submitLabel: "Send message",
          successMessage: "Thanks! We will reply within one working day.",
        },
        [
          createField("richtext", {
            html: "<h2>Get in touch</h2><p>Tell us what you need and we will get back to you.</p>",
          }),
          createField("text", {
            label: "First name",
            placeholder: "Asha",
            required: true,
            width: "half",
          }),
          createField("text", { label: "Last name", placeholder: "Patel", width: "half" }),
          createField("email", { label: "Email", required: true }),
          createField("select", {
            label: "Topic",
            placeholder: "What is this about?",
            options: ["Sales", "Support", "Partnership", "Something else"],
            required: true,
          }),
          createField("textarea", {
            label: "Message",
            placeholder: "How can we help?",
            required: true,
            minLength: 10,
          }),
          createField("checkbox", {
            label: "You may contact me about this request",
            required: true,
          }),
        ],
      ),
  },
  {
    id: "newsletter",
    name: "Newsletter sign-up",
    description: "A short form to join a mailing list.",
    build: () =>
      starter(
        {
          submitLabel: "Subscribe",
          buttonAlign: "full",
          width: 440,
          successMessage: "You are on the list. Check your inbox to confirm.",
        },
        [
          createField("richtext", {
            html: "<h2>Join our newsletter</h2><p>One useful email a week. No spam, unsubscribe any time.</p>",
          }),
          createField("text", { label: "First name", placeholder: "Asha" }),
          createField("email", { label: "Email", required: true }),
          createField("checkboxes", {
            label: "What would you like to hear about?",
            options: ["Product news", "Offers", "Tips and guides"],
          }),
          createField("checkbox", { label: "I agree to receive emails", required: true }),
        ],
      ),
  },
  {
    id: "event",
    name: "Event registration",
    description: "Guest details, date, tickets and meal choice.",
    build: () =>
      starter({ submitLabel: "Register", successMessage: "You are registered. See you there!" }, [
        createField("richtext", {
          html: "<h2>Register for the event</h2><p>Fill in your details to save your place.</p>",
        }),
        createField("text", { label: "Full name", required: true, width: "half" }),
        createField("email", { label: "Email", required: true, width: "half" }),
        createField("phone", { label: "Phone", width: "half" }),
        createField("date", {
          label: "Which day will you attend?",
          name: "attendDate",
          required: true,
          width: "half",
        }),
        createField("number", {
          label: "Number of tickets",
          name: "tickets",
          placeholder: "1",
          required: true,
          min: 1,
          max: 10,
        }),
        createField("radio", {
          label: "Meal preference",
          options: ["Vegetarian", "Vegan", "Non-vegetarian"],
          required: true,
        }),
        createField("textarea", {
          label: "Anything we should know?",
          name: "notes",
          placeholder: "Access needs, allergies…",
          rows: 3,
        }),
      ]),
  },
  {
    id: "feedback",
    name: "Feedback survey",
    description: "A rating, a score and open comments.",
    build: () =>
      starter({ submitLabel: "Send feedback", successMessage: "Thank you for the feedback!" }, [
        createField("richtext", {
          html: "<h2>How did we do?</h2><p>It takes less than a minute.</p>",
        }),
        createField("rating", { label: "Overall experience", required: true }),
        createField("slider", {
          label: "How likely are you to recommend us?",
          name: "recommend",
          min: 0,
          max: 10,
          step: 1,
        }),
        createField("checkboxes", {
          label: "What did you like?",
          options: ["Speed", "Price", "Quality", "Support"],
        }),
        createField("textarea", {
          label: "What could be better?",
          name: "improve",
          placeholder: "Tell us more",
        }),
        createField("switch", {
          label: "You can contact me about my answers",
          name: "allowContact",
        }),
      ]),
  },
  {
    id: "job",
    name: "Job application",
    description: "Contact details, role, experience and links.",
    build: () =>
      starter(
        {
          submitLabel: "Apply",
          showReset: true,
          width: 640,
          successMessage: "Application received. We will be in touch.",
        },
        [
          createField("richtext", {
            html: "<h2>Apply to join the team</h2><p>We read every application.</p>",
          }),
          createField("text", { label: "Full name", required: true, width: "half" }),
          createField("email", { label: "Email", required: true, width: "half" }),
          createField("phone", { label: "Phone", required: true, width: "half" }),
          createField("select", {
            label: "Role",
            placeholder: "Choose a role",
            options: ["Designer", "Developer", "Marketer", "Support"],
            required: true,
            width: "half",
          }),
          createField("number", {
            label: "Years of experience",
            name: "experience",
            min: 0,
            max: 50,
            width: "half",
          }),
          createField("url", { label: "Portfolio or LinkedIn", name: "portfolio", width: "half" }),
          createField("file", {
            label: "Your CV",
            name: "cv",
            description: "PDF only, up to 5 MB.",
            accept: "pdf",
            maxFileMb: 5,
            required: true,
          }),
          createField("divider"),
          createField("textarea", {
            label: "Why do you want this role?",
            name: "motivation",
            required: true,
            minLength: 30,
            rows: 5,
          }),
          createField("checkbox", {
            label: "I confirm the information above is correct",
            name: "confirm",
            required: true,
          }),
        ],
      ),
  },
  {
    id: "signup",
    name: "Sign-up in steps",
    description: "Three short steps with a progress indicator.",
    build: () =>
      starter(
        {
          submitLabel: "Create account",
          nextLabel: "Continue",
          successMessage: "Welcome! Your account is ready.",
        },
        [
          createField("step", { label: "Your details", description: "Tell us who you are." }),
          createField("text", { label: "First name", required: true, width: "half" }),
          createField("text", { label: "Last name", width: "half" }),
          createField("email", { label: "Email", required: true }),
          createField("phone", { label: "Phone" }),
          createField("step", { label: "Your plan", description: "Pick what suits you best." }),
          createField("radio", {
            label: "Plan",
            options: ["Starter", "Growth", "Business"],
            required: true,
          }),
          createField("select", {
            label: "Team size",
            placeholder: "How many people?",
            options: ["Just me", "2 to 10", "11 to 50", "More than 50"],
            required: true,
          }),
          createField("date", { label: "Start date", width: "half" }),
          createField("step", { label: "Finish", description: "One last thing." }),
          createField("textarea", {
            label: "What do you want to achieve?",
            name: "goal",
            rows: 3,
          }),
          createField("checkbox", {
            label: "I agree to the terms",
            name: "terms",
            required: true,
          }),
        ],
      ),
  },
];

export function buildFormStarter(id: string): FormDoc | undefined {
  return FORM_STARTERS.find((s) => s.id === id)?.build();
}
