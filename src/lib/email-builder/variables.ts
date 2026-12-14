// Pure template variable utilities: extraction, validation, normalization and interpolation.
// Zero React or browser APIs so canvas, preview, export and tests share one rule set.

import type { Block, EmailDoc } from "../email-builder";

export interface TemplateVariable {
  /** Machine key used inside {{key}}, lowercase letters, digits and underscores. */
  key: string;
  /** Human-friendly label shown in variable pickers. */
  label: string;
  /** Default sample value used in Preview when no audience contact overrides it. */
  sampleValue: string;
  /** Fallback text used when a recipient record is missing this value. */
  fallback: string;
  /** True for user-created variables; false for built-in system variables. */
  custom: boolean;
}

export const BUILTIN_VARIABLES: TemplateVariable[] = [
  {
    key: "first_name",
    label: "First name",
    sampleValue: "Aarav",
    fallback: "there",
    custom: false,
  },
  { key: "last_name", label: "Last name", sampleValue: "Sharma", fallback: "", custom: false },
  {
    key: "email",
    label: "Email address",
    sampleValue: "aarav@example.com",
    fallback: "",
    custom: false,
  },
  {
    key: "phone",
    label: "Phone number",
    sampleValue: "+91 98765 43210",
    fallback: "",
    custom: false,
  },
  { key: "city", label: "City", sampleValue: "Ahmedabad", fallback: "", custom: false },
  { key: "company", label: "Company", sampleValue: "Sajivan", fallback: "our team", custom: false },
  { key: "order_id", label: "Order ID", sampleValue: "ORD-4821", fallback: "", custom: false },
  {
    key: "discount_code",
    label: "Discount code",
    sampleValue: "WELCOME20",
    fallback: "SAVE10",
    custom: false,
  },
  {
    key: "unsubscribe_url",
    label: "Unsubscribe URL",
    sampleValue: "https://mail.sajivan.com/unsubscribe",
    fallback: "#",
    custom: false,
  },
];

const VARIABLE_PATTERN = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

/** Converts free-form input into a valid snake_case variable key. */
export function normalizeVariableKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[0-9]+/, "");
}

/** Validates whether a key is a legal template variable identifier. */
export function isValidVariableKey(key: string): boolean {
  return /^[a-z][a-z0-9_]*$/.test(key);
}

/** Wraps a variable key in double-brace syntax. */
export function formatVariableToken(key: string): string {
  return `{{${normalizeVariableKey(key) || key}}}`;
}

/** Extracts all unique lowercase variable keys from a single string, preserving discovery order. */
export function extractVariablesFromText(text: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const match of text.matchAll(VARIABLE_PATTERN)) {
    const key = match[1]?.toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      found.push(key);
    }
  }
  return found;
}

function collectBlockStrings(block: Block): string[] {
  switch (block.type) {
    case "heading":
      return [block.text];
    case "text":
      return [block.html];
    case "button":
      return [block.label, block.url];
    case "buttons":
      return block.items.flatMap((i) => [i.label, i.url]);
    case "image":
      return [block.alt, block.href, block.src];
    case "social":
    case "menu":
      return block.links.flatMap((l) => [l.label, l.url]);
    case "product":
      return [
        block.title,
        block.description,
        block.price,
        block.oldPrice,
        block.buttonLabel,
        block.url,
      ];
    case "html":
      return [block.code];
    case "quote":
      return [block.text, block.author, block.role];
    case "coupon":
      return [block.title, block.code, block.note];
    case "video":
      return [block.label, block.alt, block.url];
    case "list":
      return block.items;
    case "badge":
      return [block.label];
    case "rating":
      return [block.label];
    case "countdown":
      return [block.title, block.expired];
    case "table":
      return block.rows.flat();
    case "gallery":
      return block.images.flatMap((img) => [img.alt, img.href]);
    case "divider":
    case "spacer":
      return [];
  }
}

export interface VariableUsage {
  key: string;
  count: number;
  known: boolean;
}

/** Scans subject, preheader and every block in the email and counts variable occurrences. */
export function scanDocumentVariables(
  doc: EmailDoc,
  meta: { subject: string; preheader: string },
  customVariables: TemplateVariable[] = [],
): VariableUsage[] {
  const knownKeys = new Set([
    ...BUILTIN_VARIABLES.map((v) => v.key),
    ...customVariables.map((v) => v.key),
  ]);
  const counts = new Map<string, number>();

  const scan = (value: string) => {
    for (const match of value.matchAll(VARIABLE_PATTERN)) {
      const key = match[1]?.toLowerCase();
      if (!key) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  };

  scan(meta.subject);
  scan(meta.preheader);
  for (const section of doc.sections) {
    for (const column of section.columns) {
      for (const block of column.blocks) {
        for (const str of collectBlockStrings(block)) {
          scan(str);
        }
      }
    }
  }

  return Array.from(counts.entries()).map(([key, count]) => ({
    key,
    count,
    known: knownKeys.has(key),
  }));
}

/** Returns the deduplicated list of variable keys used in the template (plus explicit custom variables if requested). */
export function extractDocumentVariableKeys(
  doc: EmailDoc,
  meta: { subject: string; preheader: string },
  customVariables: TemplateVariable[] = [],
): string[] {
  const used = scanDocumentVariables(doc, meta, customVariables).map((u) => u.key);
  const seen = new Set(used);
  const result = [...used];
  for (const custom of customVariables) {
    if (custom.key && !seen.has(custom.key)) {
      seen.add(custom.key);
      result.push(custom.key);
    }
  }
  return result;
}

/** Merges built-in variables with user-defined custom variables (custom overrides matching key). */
export function mergeVariableCatalog(customVariables: TemplateVariable[]): TemplateVariable[] {
  const map = new Map<string, TemplateVariable>();
  for (const v of BUILTIN_VARIABLES) map.set(v.key, v);
  for (const v of customVariables) map.set(v.key, { ...v, custom: true });
  return Array.from(map.values());
}

/** Builds a key -> string lookup map for preview interpolation using sample/fallback values + overrides. */
export function buildPreviewValues(
  catalog: TemplateVariable[],
  overrides: Record<string, string> = {},
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const variable of catalog) {
    values[variable.key] = variable.sampleValue || variable.fallback || "";
  }
  for (const [key, val] of Object.entries(overrides)) {
    if (val !== undefined && val !== "") {
      values[key.toLowerCase()] = val;
    }
  }
  return values;
}

/** Replaces {{variable}} placeholders with resolved values, falling back gracefully when missing. */
export function interpolateVariables(
  text: string,
  values: Record<string, string>,
  fallbacks: Record<string, string> = {},
): string {
  return text.replace(VARIABLE_PATTERN, (full, rawKey: string) => {
    const key = rawKey.toLowerCase();
    const direct = values[key];
    if (direct !== undefined && direct !== "") return direct;
    const fb = fallbacks[key];
    if (fb !== undefined && fb !== "") return fb;
    return full;
  });
}
