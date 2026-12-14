import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Image as ImageIcon, Link2, Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addEmailAsset,
  deleteEmailAsset,
  useEmailAssets,
  type EmailAsset,
} from "@/lib/email-builder/assets-store";
import { cn } from "@/lib/utils";
import type { DragData } from "../dnd";

const MAX_UPLOAD_BYTES = 450 * 1024;

function AssetCard({
  asset,
  onUse,
  onDelete,
}: {
  asset: EmailAsset;
  onUse: (url: string, alt: string) => void;
  onDelete?: (id: string) => void;
}) {
  const [failed, setFailed] = useState(false);
  const data: DragData = { kind: "asset", url: asset.url, alt: asset.name, label: asset.name };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `asset:${asset.id}`,
    data,
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "group relative overflow-hidden rounded-md border border-border bg-background transition hover:border-primary/70",
        isDragging && "opacity-40",
      )}
    >
      <button
        type="button"
        onClick={() => onUse(asset.url, asset.name)}
        aria-label={`Insert ${asset.name}`}
        className="block w-full text-left"
      >
        <div className="relative h-24 w-full overflow-hidden bg-muted">
          {failed ? (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
              <ImageIcon className="h-5 w-5" />
              <span className="text-[10px]">Image unavailable</span>
            </div>
          ) : (
            <img
              src={asset.url}
              alt={asset.name}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          )}
        </div>
        <div className="px-2 py-1.5">
          <div className="truncate text-[11px] font-medium text-foreground">{asset.name}</div>
          <div className="text-[10px] text-muted-foreground">{asset.category}</div>
        </div>
      </button>
      {!asset.builtIn && onDelete ? (
        <button
          type="button"
          aria-label={`Remove ${asset.name}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onDelete(asset.id)}
          className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded bg-background/90 text-muted-foreground opacity-0 shadow-xs transition hover:text-error-content group-hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </div>
  );
}

export function AssetsPanel({ onUseAsset }: { onUseAsset: (url: string, alt: string) => void }) {
  const assets = useEmailAssets();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "Hero" | "Product" | "Uploaded">("all");
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [nameInput, setNameInput] = useState("");

  const q = query.trim().toLowerCase();
  const visible = assets
    .filter((a) => filter === "all" || a.category === filter)
    .filter((a) => !q || `${a.name} ${a.category}`.toLowerCase().includes(q));

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image exceeds 450 KB. Use a smaller image or add by URL.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const cleanName = file.name.replace(/\.[^.]+$/, "");
      const added = addEmailAsset(cleanName, reader.result);
      if (added) toast.success(`Added "${added.name}" to Assets`);
      else toast.error("Browser storage is full.");
    };
    reader.readAsDataURL(file);
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(trimmed)) {
      toast.error("Enter a valid https:// image URL.");
      return;
    }
    const added = addEmailAsset(nameInput.trim() || "External image", trimmed);
    if (added) {
      toast.success("Image URL saved to Assets");
      setUrlInput("");
      setNameInput("");
      setShowUrlForm(false);
    } else {
      toast.error("Browser storage is full.");
    }
  };

  return (
    <div className="space-y-3 p-3">
      <div className="flex gap-1.5">
        <Button asChild variant="outline" size="sm" className="h-8 flex-1 gap-1.5 text-xs">
          <label className="cursor-pointer">
            <Upload className="h-3.5 w-3.5" /> Upload
            <input
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="sr-only"
              onChange={(e) => {
                handleUpload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </Button>
        <Button
          type="button"
          variant={showUrlForm ? "secondary" : "outline"}
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => setShowUrlForm((v) => !v)}
        >
          <Link2 className="h-3.5 w-3.5" /> URL
        </Button>
      </div>

      {showUrlForm ? (
        <div className="space-y-2 rounded-md border border-border bg-muted/40 p-2.5">
          <Input
            aria-label="Asset name"
            placeholder="Label (e.g. Autumn banner)"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <Input
            aria-label="Image URL"
            placeholder="https://example.com/image.jpg"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAddUrl();
            }}
          />
          <Button size="sm" className="h-7 w-full gap-1 text-xs" onClick={handleAddUrl}>
            <Plus className="h-3.5 w-3.5" /> Add to library
          </Button>
        </div>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search assets"
          placeholder="Search assets…"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-1 rounded-md bg-muted p-0.5">
        {(["all", "Hero", "Product", "Uploaded"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={cn(
              "flex-1 rounded px-1.5 py-1 text-[10px] font-medium transition",
              filter === tab
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab === "all" ? "All" : tab}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-2">
          {visible.map((asset) => (
            <AssetCard
              key={asset.id}
              asset={asset}
              onUse={onUseAsset}
              onDelete={deleteEmailAsset}
            />
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-xs text-muted-foreground">No assets found.</p>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Click an asset to insert it or swap the selected image block. You can also drag it onto the
        canvas.
      </p>
    </div>
  );
}
