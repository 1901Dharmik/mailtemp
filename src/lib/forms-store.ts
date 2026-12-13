import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { cloneForm, normalizeForm, type FormDoc } from "@/lib/form-builder";

export interface SavedForm {
  id: string;
  name: string;
  doc: FormDoc;
  updatedAt: string;
  favorite?: boolean;
}

const STORAGE_KEY = "sajivan-mail.forms.v1";

const storedSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    updatedAt: z.string(),
    favorite: z.boolean().optional(),
    doc: z.unknown(),
  }),
);

const empty: SavedForm[] = [];
let state: SavedForm[] = empty;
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
      state = parsed.data.map((f) => ({ ...f, doc: normalizeForm(f.doc) }));
      listeners.forEach((l) => l());
    }
  } catch {
    // A corrupt form library should not prevent the page from opening.
  }
}

function commit(next: SavedForm[]): boolean {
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

export function useSavedForms(): SavedForm[] {
  useEffect(hydrate, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

/** Browser only: call from an effect, an event handler or a client-only component. */
export function getSavedForm(id: string): SavedForm | undefined {
  hydrate();
  return state.find((f) => f.id === id);
}

export function newSavedFormId(): string {
  return `form_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Returns false when the browser could not store the form (for example, storage is full). */
export function saveForm(form: SavedForm): boolean {
  hydrate();
  return commit([form, ...state.filter((f) => f.id !== form.id)]);
}

export function duplicateForm(source: SavedForm): SavedForm | undefined {
  hydrate();
  const copy: SavedForm = {
    ...source,
    id: newSavedFormId(),
    name: `${source.name} copy`,
    doc: cloneForm(source.doc),
    favorite: false,
    updatedAt: new Date().toISOString(),
  };
  return saveForm(copy) ? copy : undefined;
}

export function deleteForm(id: string) {
  hydrate();
  commit(state.filter((f) => f.id !== id));
}
