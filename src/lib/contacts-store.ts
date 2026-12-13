import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { audienceContacts, audiences, type Audience } from "@/lib/mock-data";
import type { ContactFields, ImportRow } from "@/lib/contact-import";

export type ContactStatus = "subscribed" | "unsubscribed";
export type ContactSource = "sample" | "manual" | "import";

export interface Contact extends ContactFields {
  id: string;
  tags: string[];
  audiences: string[];
  status: ContactStatus;
  source: ContactSource;
  addedAt: string;
}

const STORAGE_KEY = "sajivan-mail.contacts.v1";

const storedSchema = z.array(
  z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    phone: z.string(),
    city: z.string(),
    tags: z.array(z.string()),
    audiences: z.array(z.string()),
    status: z.enum(["subscribed", "unsubscribed"]),
    source: z.enum(["sample", "manual", "import"]),
    addedAt: z.string(),
  }),
);

const seed: Contact[] = Object.entries(audienceContacts).flatMap(([audience, list], a) =>
  list.map((c, i) => ({
    id: `sample_${a}_${i}`,
    email: (c["email"] ?? "").toLowerCase(),
    firstName: c["first_name"] ?? "",
    lastName: c["last_name"] ?? "",
    phone: "",
    city: c["city"] ?? "",
    tags: [],
    audiences: [audience],
    status: "subscribed" as const,
    source: "sample" as const,
    addedAt: `2026-07-${String(a + i + 1).padStart(2, "0")}T12:00:00Z`,
  })),
);

let state: Contact[] = seed;
let hydrated = false;
const listeners = new Set<() => void>();

function commit(next: Contact[]) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage unavailable — keep in memory only
  }
  listeners.forEach((l) => l());
}

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      state = parsed.data;
      listeners.forEach((l) => l());
    }
  } catch {
    // ignore corrupt storage
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useContacts(): Contact[] {
  useEffect(hydrate, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => seed,
  );
}

function newId() {
  return `ct_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function findByEmail(email: string): Contact | undefined {
  const key = email.trim().toLowerCase();
  return state.find((c) => c.email === key);
}

export function addContact(
  fields: ContactFields,
  extra: { tags: string[]; audience: string; status: ContactStatus },
): { ok: true } | { ok: false; reason: "duplicate" } {
  if (findByEmail(fields.email)) return { ok: false, reason: "duplicate" };
  commit([
    {
      ...fields,
      id: newId(),
      tags: extra.tags,
      audiences: [extra.audience],
      status: extra.status,
      source: "manual",
      addedAt: new Date().toISOString(),
    },
    ...state,
  ]);
  return { ok: true };
}

export function importContacts(
  rows: ImportRow[],
  options: { audience: string; updateExisting: boolean },
): { added: number; updated: number } {
  const byEmail = new Map(state.map((c) => [c.email, c]));
  const fresh: Contact[] = [];
  const updates = new Map<string, Contact>();
  const now = new Date().toISOString();

  for (const row of rows) {
    const current = byEmail.get(row.values.email);
    if (row.status === "valid" && !current) {
      const { tags, ...fields } = row.values;
      const contact: Contact = {
        ...fields,
        id: newId(),
        tags,
        audiences: [options.audience],
        status: "subscribed",
        source: "import",
        addedAt: now,
      };
      fresh.push(contact);
      byEmail.set(contact.email, contact);
    } else if (row.status === "already_exists" && current && options.updateExisting) {
      const v = row.values;
      updates.set(current.id, {
        ...current,
        firstName: v.firstName || current.firstName,
        lastName: v.lastName || current.lastName,
        phone: v.phone || current.phone,
        city: v.city || current.city,
        tags: Array.from(new Set([...current.tags, ...v.tags])),
        audiences: Array.from(new Set([...current.audiences, options.audience])),
      });
    }
  }

  if (fresh.length || updates.size) {
    commit([...fresh, ...state.map((c) => updates.get(c.id) ?? c)]);
  }
  return { added: fresh.length, updated: updates.size };
}

export function removeContacts(ids: Iterable<string>) {
  const drop = new Set(ids);
  commit(state.filter((c) => !drop.has(c.id)));
}

/** Size of an audience: its base size plus/minus the contacts changed in this workspace. */
export function audienceSize(audience: Audience, contacts: Contact[]): number {
  const inAudience = (list: Contact[]) =>
    list.filter((c) => c.audiences.includes(audience.name)).length;
  return Math.max(0, audience.contacts + inAudience(contacts) - inAudience(seed));
}

export const audienceNames = audiences.map((a) => a.name);
