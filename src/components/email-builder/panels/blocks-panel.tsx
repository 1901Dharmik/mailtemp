import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { BLOCK_LABELS, type Block, type BlockType } from "@/lib/email-builder";
import type { SavedBlock } from "@/lib/saved-blocks-store";
import { DraggableElementTile, RICH_BLOCKS, RICH_BLOCK_HINTS, SavedBlockRow } from "../palette";

export function BlocksPanel({
  onAddBlock,
  savedBlocks,
  onAddSaved,
  onDeleteSaved,
}: {
  onAddBlock: (type: BlockType) => void;
  savedBlocks: SavedBlock[];
  onAddSaved: (block: Block) => void;
  onDeleteSaved: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const builtIn = RICH_BLOCKS.filter((t) =>
    `${BLOCK_LABELS[t]} ${RICH_BLOCK_HINTS[t] ?? ""}`.toLowerCase().includes(q),
  );
  const saved = savedBlocks.filter((item) => item.name.toLowerCase().includes(q));

  return (
    <div className="space-y-4 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search blocks"
          placeholder="Search blocks…"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {builtIn.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-foreground">Content blocks</div>
          <div className="space-y-1.5">
            {builtIn.map((type) => (
              <DraggableElementTile
                key={type}
                type={type}
                hint={RICH_BLOCK_HINTS[type]}
                onAdd={onAddBlock}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
          <span>Saved blocks</span>
          <span className="font-normal tabular-nums text-muted-foreground">{saved.length}</span>
        </div>
        {saved.length > 0 ? (
          <div className="space-y-1.5">
            {saved.map((item) => (
              <SavedBlockRow
                key={item.id}
                item={item}
                onAdd={onAddSaved}
                onDelete={onDeleteSaved}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-md border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">
            Right-click any block on the canvas to save it for reuse.
          </p>
        )}
      </div>
    </div>
  );
}
