import { z } from "zod";

/** Pure contact validation + CSV import logic (no React, no browser APIs). */

export const MAX_IMPORT_ROWS = 5000;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

const PHONE_RE = /^\+?[\d\s\-().]+$/;

function isValidPhone(value: string) {
  if (value === "") return true;
  const digits = value.replace(/\D/g, "").length;
  return PHONE_RE.test(value) && digits >= 7 && digits <= 15;
}

export const contactSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required")
    .max(255, "Email must be under 255 characters")
    .email("Not a valid email address"),
  firstName: z.string().trim().max(100, "First name must be under 100 characters"),
  lastName: z.string().trim().max(100, "Last name must be under 100 characters"),
  phone: z
    .string()
    .trim()
    .refine(isValidPhone, "Phone must be 7–15 digits, e.g. +91 98765 43210"),
  city: z.string().trim().max(100, "City must be under 100 characters"),
});

export type ContactFields = z.infer<typeof contactSchema>;
export type ContactFieldKey = keyof ContactFields;

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(/[,;|]/)) {
    const tag = part.trim().slice(0, 30);
    const key = tag.toLowerCase();
    if (tag && !seen.has(key) && out.length < 10) {
      seen.add(key);
      out.push(tag);
    }
  }
  return out;
}

/* ---------------------------------- CSV ---------------------------------- */

export interface CsvRow {
  line: number;
  cells: string[];
}

export interface ParsedCsv {
  headers: string[];
  rows: CsvRow[];
}

function detectDelimiter(text: string): string {
  const counts: Record<string, number> = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && (ch === "\n" || ch === "\r")) break;
    else if (!inQuotes && ch in counts) counts[ch] = (counts[ch] ?? 0) + 1;
  }
  let best = ",";
  for (const d of [";", "\t"]) {
    if ((counts[d] ?? 0) > (counts[best] ?? 0)) best = d;
  }
  return best;
}

export function parseCsv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(text);
  const records: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (inQuotes) {
      if (ch === '"') {
        if (text.charAt(i + 1) === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text.charAt(i + 1) === "\n") i++;
      row.push(cell);
      records.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    records.push(row);
  }

  const numbered = records
    .map((cells, i) => ({ line: i + 1, cells }))
    .filter((r) => r.cells.some((c) => c.trim() !== ""));
  const head = numbered[0];
  if (!head) return { headers: [], rows: [] };

  const headers = head.cells.map((h, i) => h.trim() || `Column ${i + 1}`);
  const rows = numbered.slice(1).map((r) => ({
    line: r.line,
    cells: headers.map((_, i) => (r.cells[i] ?? "").trim()),
  }));
  return { headers, rows };
}

function escapeCell(value: string): string {
  // Neutralise spreadsheet formulas, but keep phone numbers like "+91 …" intact.
  const safe = /^[=@]/.test(value) || /^[+-](?![\d\s(])/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(rows: string[][]): string {
  return rows.map((r) => r.map(escapeCell).join(",")).join("\r\n");
}

/* ----------------------------- Column mapping ----------------------------- */

export type ImportField = ContactFieldKey | "tags";
export type ColumnTarget = ImportField | "skip";

export const IMPORT_FIELDS: Array<{ key: ImportField; label: string }> = [
  { key: "email", label: "Email address" },
  { key: "firstName", label: "First name" },
  { key: "lastName", label: "Last name" },
  { key: "phone", label: "Phone number" },
  { key: "city", label: "City" },
  { key: "tags", label: "Tags" },
];

const ALIASES: Record<ImportField, string[]> = {
  email: ["email", "emailaddress", "mail", "emailid"],
  firstName: ["firstname", "fname", "first", "givenname", "name", "fullname"],
  lastName: ["lastname", "lname", "last", "surname", "familyname"],
  phone: ["phone", "phonenumber", "mobile", "mobilenumber", "contactnumber", "whatsapp"],
  city: ["city", "town", "location"],
  tags: ["tags", "tag", "labels", "segment"],
};

export function autoMapColumns(headers: string[]): ColumnTarget[] {
  const used = new Set<ImportField>();
  return headers.map((header) => {
    const key = header.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const field of IMPORT_FIELDS) {
      if (!used.has(field.key) && ALIASES[field.key].includes(key)) {
        used.add(field.key);
        return field.key;
      }
    }
    return "skip";
  });
}

/* ------------------------------- Validation ------------------------------- */

export type ImportRowStatus = "valid" | "invalid" | "duplicate_in_file" | "already_exists";

export interface ImportRow {
  line: number;
  values: ContactFields & { tags: string[] };
  status: ImportRowStatus;
  errors: string[];
}

export function validateImport(
  rows: CsvRow[],
  mapping: ColumnTarget[],
  existingEmails: Iterable<string>,
): ImportRow[] {
  const existing = new Set<string>();
  for (const e of existingEmails) existing.add(e.trim().toLowerCase());
  const seenInFile = new Map<string, number>();

  return rows.map((row) => {
    const raw: Record<ImportField, string> = {
      email: "",
      firstName: "",
      lastName: "",
      phone: "",
      city: "",
      tags: "",
    };
    mapping.forEach((target, i) => {
      if (target !== "skip") raw[target] = row.cells[i] ?? "";
    });
    const tags = parseTags(raw.tags);
    const parsed = contactSchema.safeParse(raw);

    if (!parsed.success) {
      return {
        line: row.line,
        values: {
          email: raw.email.trim(),
          firstName: raw.firstName.trim(),
          lastName: raw.lastName.trim(),
          phone: raw.phone.trim(),
          city: raw.city.trim(),
          tags,
        },
        status: "invalid",
        errors: parsed.error.issues.map((issue) => issue.message),
      };
    }

    const values = { ...parsed.data, tags };
    const firstLine = seenInFile.get(values.email);
    if (firstLine !== undefined) {
      return {
        line: row.line,
        values,
        status: "duplicate_in_file",
        errors: [`Same email as row ${firstLine} in this file`],
      };
    }
    seenInFile.set(values.email, row.line);

    if (existing.has(values.email)) {
      return {
        line: row.line,
        values,
        status: "already_exists",
        errors: ["Already in your contacts"],
      };
    }
    return { line: row.line, values, status: "valid", errors: [] };
  });
}
