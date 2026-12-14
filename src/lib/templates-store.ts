import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { cloneDoc, normalizeDoc, type EmailDoc } from "@/lib/email-builder";
import type { TemplateCategoryType, TemplateOriginType } from "@/lib/email-builder/template-api";
import type { TemplateVariable } from "@/lib/email-builder/variables";

export interface SavedTemplate {
  id: string;
  name: string;
  subject: string;
  preheader: string;
  doc: EmailDoc;
  updatedAt: string;
  /** Older saved templates do not have this field and are treated as not favourite. */
  favorite?: boolean;
  /** Template category: marketing, transactional, newsletter or lifecycle. */
  type?: TemplateCategoryType;
  /** Origin classification: custom or predefined. */
  templateType?: TemplateOriginType;
  /** Extracted variable keys used in this template. */
  variables?: string[];
  /** Custom user-defined variables with sample & fallback values. */
  customVariables?: TemplateVariable[];
  /** Latest rendered HTML snapshot matching the clean Template API schema. */
  template?: string;
}

const STORAGE_KEY = "sajivan-mail.templates.v1";

function isEmailDoc(value: unknown): value is EmailDoc {
  if (typeof value !== "object" || value === null) return false;
  const doc = value as { settings?: unknown; sections?: unknown };
  return typeof doc.settings === "object" && doc.settings !== null && Array.isArray(doc.sections);
}

const customVariableSchema = z.object({
  key: z.string(),
  label: z.string(),
  sampleValue: z.string(),
  fallback: z.string(),
  custom: z.boolean(),
});

const storedSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    subject: z.string(),
    preheader: z.string(),
    updatedAt: z.string(),
    favorite: z.boolean().optional(),
    type: z.enum(["marketing", "transactional", "newsletter", "lifecycle"]).optional(),
    templateType: z.enum(["custom", "predefined"]).optional(),
    variables: z.array(z.string()).optional(),
    customVariables: z.array(customVariableSchema).optional(),
    template: z.string().optional(),
    doc: z.custom<EmailDoc>(isEmailDoc),
  }),
);

const empty: SavedTemplate[] = [];
let state: SavedTemplate[] = empty;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      state = parsed.data.map((t) => ({ ...t, doc: normalizeDoc(t.doc) }));
      listeners.forEach((l) => l());
    }
  } catch {
    // ignore corrupt storage
  }
}

function commit(next: SavedTemplate[]): boolean {
  state = next;
  listeners.forEach((l) => l());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSavedTemplates(): SavedTemplate[] {
  useEffect(hydrate, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

/** Browser only: call from an effect, an event handler or a client-only component. */
export function getSavedTemplate(id: string): SavedTemplate | undefined {
  hydrate();
  return state.find((t) => t.id === id);
}

export function newTemplateId(): string {
  return `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Returns false when the browser could not store the template (for example, storage is full). */
export function saveTemplate(template: SavedTemplate): boolean {
  hydrate();
  return commit([template, ...state.filter((t) => t.id !== template.id)]);
}

export function duplicateTemplate(source: SavedTemplate): SavedTemplate | undefined {
  hydrate();
  const copy: SavedTemplate = {
    ...source,
    id: newTemplateId(),
    name: `${source.name} copy`,
    doc: cloneDoc(source.doc),
    favorite: false,
    updatedAt: new Date().toISOString(),
  };
  return saveTemplate(copy) ? copy : undefined;
}

export function deleteTemplate(id: string) {
  hydrate();
  commit(state.filter((t) => t.id !== id));
  hydrateVersions();
  commitVersions(versions.filter((v) => v.templateId !== id));
}

// ---------- earlier versions of a template ----------

export interface TemplateVersion extends SavedTemplate {
  versionId: string;
  templateId: string;
}

export const MAX_VERSIONS = 10;
const VERSIONS_KEY = "sajivan-mail.template-versions.v1";
const noVersions: TemplateVersion[] = [];
let versions: TemplateVersion[] = noVersions;
let versionsHydrated = false;

function hydrateVersions() {
  if (versionsHydrated) return;
  versionsHydrated = true;
  try {
    const raw = localStorage.getItem(VERSIONS_KEY);
    if (!raw) return;
    const parsed = z
      .array(storedSchema.element.extend({ versionId: z.string(), templateId: z.string() }))
      .safeParse(JSON.parse(raw));
    if (!parsed.success) return;
    versions = parsed.data.map((v) => ({ ...v, doc: normalizeDoc(v.doc) }));
    listeners.forEach((l) => l());
  } catch {
    // ignore corrupt storage
  }
}

function commitVersions(next: TemplateVersion[]) {
  versions = next;
  listeners.forEach((l) => l());
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(next));
  } catch {
    // Storage is full: keep only the newest version of each template.
    const seen = new Set<string>();
    versions = next.filter((v) => !seen.has(v.templateId) && seen.add(v.templateId));
    try {
      localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions));
    } catch {
      versions = noVersions;
      localStorage.removeItem(VERSIONS_KEY);
    }
    listeners.forEach((l) => l());
  }
}

/** Keeps a copy of the template as it is now, newest first, at most MAX_VERSIONS per template. */
export function addTemplateVersion(template: SavedTemplate) {
  hydrateVersions();
  const version: TemplateVersion = {
    ...template,
    templateId: template.id,
    versionId: `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
  };
  const own = [version, ...versions.filter((v) => v.templateId === template.id)].slice(
    0,
    MAX_VERSIONS,
  );
  commitVersions([...own, ...versions.filter((v) => v.templateId !== template.id)]);
}

/** Every stored version, newest first; filter by templateId in the component. */
export function useTemplateVersions(): TemplateVersion[] {
  useEffect(hydrateVersions, []);
  return useSyncExternalStore(
    subscribe,
    () => versions,
    () => noVersions,
  );
}
