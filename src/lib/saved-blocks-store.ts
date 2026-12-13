import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { BLOCK_LABELS, cloneBlock, newId, normalizeBlock, type Block } from "@/lib/email-builder";

export interface SavedBlock {
  id: string;
  name: string;
  block: Block;
  createdAt: string;
}

const STORAGE_KEY = "sajivan-mail.saved-blocks.v1";
const empty: SavedBlock[] = [];

function isBlock(value: unknown): value is Block {
  if (typeof value !== "object" || value === null) return false;
  const block = value as { id?: unknown; type?: unknown };
  return (
    typeof block.id === "string" && typeof block.type === "string" && block.type in BLOCK_LABELS
  );
}

const schema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.string(),
    block: z.custom<Block>(isBlock),
  }),
);

let state: SavedBlock[] = empty;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = schema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      state = parsed.data.map((item) => ({ ...item, block: normalizeBlock(item.block) }));
      listeners.forEach((listener) => listener());
    }
  } catch {
    // A corrupt saved-block library should not prevent the editor from opening.
  }
}

function commit(next: SavedBlock[]): boolean {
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

export function useSavedBlocks(): SavedBlock[] {
  useEffect(hydrate, []);
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => empty,
  );
}

export function saveBlock(block: Block): boolean {
  hydrate();
  const count = state.filter((item) => item.block.type === block.type).length + 1;
  const saved: SavedBlock = {
    id: newId("saved"),
    name: `${BLOCK_LABELS[block.type]} ${count}`,
    block: cloneBlock(block),
    createdAt: new Date().toISOString(),
  };
  return commit([saved, ...state]);
}

export function deleteSavedBlock(id: string) {
  hydrate();
  commit(state.filter((item) => item.id !== id));
}
