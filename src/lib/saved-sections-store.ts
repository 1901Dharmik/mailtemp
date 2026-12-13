import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import {
  blankDoc,
  cloneSection,
  newId,
  normalizeDoc,
  type Section,
} from "@/lib/email-builder";

export interface SavedSection {
  id: string;
  name: string;
  section: Section;
  createdAt: string;
}

const STORAGE_KEY = "sajivan-mail.saved-sections.v1";
const empty: SavedSection[] = [];

function isSection(value: unknown): value is Section {
  if (typeof value !== "object" || value === null) return false;
  const section = value as { id?: unknown; columns?: unknown };
  return typeof section.id === "string" && Array.isArray(section.columns);
}

const schema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.string(),
    section: z.custom<Section>(isSection),
  }),
);

let state: SavedSection[] = empty;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return;
    state = parsed.data.map((item) => ({
      ...item,
      section: normalizeDoc({ settings: blankDoc().settings, sections: [item.section] })
        .sections[0]!,
    }));
    listeners.forEach((listener) => listener());
  } catch {
    // A corrupt saved-section library should not prevent the editor from opening.
  }
}

function commit(next: SavedSection[]): boolean {
  state = next;
  listeners.forEach((listener) => listener());
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSavedSections(): SavedSection[] {
  useEffect(hydrate, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

export function saveSection(section: Section): boolean {
  hydrate();
  const saved: SavedSection = {
    id: newId("saved-section"),
    name: `Section ${state.length + 1}`,
    section: cloneSection(section),
    createdAt: new Date().toISOString(),
  };
  return commit([saved, ...state]);
}

export function deleteSavedSection(id: string) {
  hydrate();
  commit(state.filter((item) => item.id !== id));
}
