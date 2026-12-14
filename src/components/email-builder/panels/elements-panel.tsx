import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { BLOCK_LABELS, type BlockType } from "@/lib/email-builder";
import { CORE_ELEMENTS, DraggableElementTile } from "../palette";

export function ElementsPanel({ onAddBlock }: { onAddBlock: (type: BlockType) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const visible = CORE_ELEMENTS.filter((t) => BLOCK_LABELS[t].toLowerCase().includes(q));

  return (
    <div className="space-y-3 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search elements"
          placeholder="Search elements…"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-2 gap-1.5">
          {visible.map((type) => (
            <DraggableElementTile key={type} type={type} onAdd={onAddBlock} />
          ))}
        </div>
      ) : (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No elements match “{query}”.
        </p>
      )}

      <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
        Click or drag any element onto the canvas.
      </p>
    </div>
  );
}
