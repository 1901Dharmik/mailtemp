// Media Assets store for the Email Builder's Assets panel.
// Ships curated studio imagery and persists user-added uploads/links in localStorage.

import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { newId } from "@/lib/email-builder";

export interface EmailAsset {
  id: string;
  name: string;
  url: string;
  category: "Hero" | "Product" | "Uploaded";
  aspect: "16:9" | "4:3" | "1:1";
  addedAt: string;
  builtIn?: boolean;
}

export const CURATED_ASSETS: EmailAsset[] = [
  {
    id: "asset_hero_wellness",
    name: "Wellness Flat-lay Hero",
    url: "/src/assets/images/email_hero_wellness_1797239256517.jpg",
    category: "Hero",
    aspect: "16:9",
    addedAt: "2026-07-01T00:00:00Z",
    builtIn: true,
  },
  {
    id: "asset_banner_launch",
    name: "Minimalist Studio Header",
    url: "/src/assets/images/email_banner_launch_1797239253097.jpg",
    category: "Hero",
    aspect: "16:9",
    addedAt: "2026-07-01T00:00:00Z",
    builtIn: true,
  },
  {
    id: "asset_product_serum",
    name: "Botanical Serum Bottle",
    url: "/src/assets/images/email_product_serum_1797239250992.jpg",
    category: "Product",
    aspect: "4:3",
    addedAt: "2026-07-01T00:00:00Z",
    builtIn: true,
  },
  {
    id: "asset_product_tea",
    name: "Apothecary Ceramic Canister",
    url: "/src/assets/images/email_product_tea_1797239251964.jpg",
    category: "Product",
    aspect: "4:3",
    addedAt: "2026-07-01T00:00:00Z",
    builtIn: true,
  },
];

const STORAGE_KEY = "sajivan-mail.email-assets.v1";

const assetSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    url: z.string(),
    category: z.enum(["Hero", "Product", "Uploaded"]),
    aspect: z.enum(["16:9", "4:3", "1:1"]),
    addedAt: z.string(),
  }),
);

let userAssets: EmailAsset[] = [];
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = assetSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      userAssets = parsed.data;
      listeners.forEach((l) => l());
    }
  } catch {
    // ignore corrupt storage
  }
}

function commit(next: EmailAsset[]): boolean {
  userAssets = next;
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

export function useEmailAssets(): EmailAsset[] {
  useEffect(hydrate, []);
  const uploaded = useSyncExternalStore(
    subscribe,
    () => userAssets,
    () => [],
  );
  return [...uploaded, ...CURATED_ASSETS];
}

export function addEmailAsset(name: string, url: string): EmailAsset | null {
  hydrate();
  const asset: EmailAsset = {
    id: newId("asset"),
    name: name.trim() || "Uploaded image",
    url,
    category: "Uploaded",
    aspect: "4:3",
    addedAt: new Date().toISOString(),
  };
  return commit([asset, ...userAssets]) ? asset : null;
}

export function deleteEmailAsset(id: string) {
  hydrate();
  commit(userAssets.filter((a) => a.id !== id));
}
