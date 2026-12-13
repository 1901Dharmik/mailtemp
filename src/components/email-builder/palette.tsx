import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  Code,
  GalleryHorizontal,
  Heading,
  Image as ImageIcon,
  ListChecks,
  LayoutGrid,
  Menu,
  Minus,
  MousePointerClick,
  MoveVertical,
  Play,
  Quote,
  Search,
  Share2,
  ShoppingBag,
  Star,
  Table2,
  Tag,
  Ticket,
  Timer,
  ToggleRight,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  BLOCK_LABELS,
  LAYOUTS,
  PRESETS,
  type Block,
  type BlockType,
  type Section,
} from "@/lib/email-builder";
import type { SavedBlock } from "@/lib/saved-blocks-store";
import type { SavedSection } from "@/lib/saved-sections-store";
import { cn } from "@/lib/utils";
import type { DragData } from "./dnd";

export const BLOCK_ICONS: Record<BlockType, LucideIcon> = {
  heading: Heading,
  text: Type,
  image: ImageIcon,
  button: MousePointerClick,
  divider: Minus,
  spacer: MoveVertical,
  social: Share2,
  menu: Menu,
  product: ShoppingBag,
  html: Code,
  quote: Quote,
  coupon: Ticket,
  video: Play,
  list: ListChecks,
  badge: Tag,
  rating: Star,
  countdown: Timer,
  table: Table2,
  gallery: GalleryHorizontal,
  buttons: ToggleRight,
};

const BLOCK_ORDER: BlockType[] = [
  "heading",
  "text",
  "image",
  "button",
  "buttons",
  "gallery",
  "product",
  "countdown",
  "table",
  "list",
  "quote",
  "coupon",
  "video",
  "badge",
  "rating",
  "menu",
  "divider",
  "spacer",
  "social",
  "html",
];

export function LayoutGlyph({ widths }: { widths: number[] }) {
  return (
    <span className="flex h-6 w-full gap-0.5">
      {widths.map((w, i) => (
        <span key={i} className="rounded-xs bg-primary-mild/70" style={{ width: `${w}%` }} />
      ))}
    </span>
  );
}

const tile =
  "cursor-grab touch-none rounded-md border border-transparent bg-muted font-medium text-neutral-content transition hover:border-primary-stroke hover:bg-accent hover:text-accent-foreground active:cursor-grabbing";

function PaletteBlock({ type, onAdd }: { type: BlockType; onAdd: (type: BlockType) => void }) {
  const data: DragData = { kind: "new-block", type, label: BLOCK_LABELS[type] };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${type}`,
    data,
  });
  const Icon = BLOCK_ICONS[type];
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={() => onAdd(type)}
      className={cn(
        tile,
        "flex h-8 min-w-0 items-center gap-2 px-2 text-left text-[11px]",
        isDragging && "opacity-40",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span className="min-w-0 truncate">{BLOCK_LABELS[type]}</span>
    </button>
  );
}

function PaletteSection({
  id,
  label,
  hint,
  widths,
  preset,
  onAdd,
}: {
  id: string;
  label: string;
  hint?: string;
  widths: number[];
  preset?: string;
  onAdd: (widths: number[], preset?: string) => void;
}) {
  const data: DragData = { kind: "new-section", widths, label, ...(preset ? { preset } : {}) };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data });
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={() => onAdd(widths, preset)}
      className={cn(
        tile,
        "flex flex-col gap-1.5 p-2 text-left text-[11px]",
        isDragging && "opacity-40",
      )}
    >
      {hint ? (
        <>
          <span className="text-[11px] text-foreground">{label}</span>
          <span className="font-normal text-muted-foreground">{hint}</span>
        </>
      ) : (
        <>
          <LayoutGlyph widths={widths} />
          <span className="text-center">{label}</span>
        </>
      )}
    </button>
  );
}

function SavedPaletteBlock({
  item,
  onAdd,
  onDelete,
}: {
  item: SavedBlock;
  onAdd: (block: Block) => void;
  onDelete: (id: string) => void;
}) {
  const data: DragData = { kind: "saved-block", block: item.block, label: item.name };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `saved:${item.id}`,
    data,
  });
  const Icon = BLOCK_ICONS[item.block.type];
  return (
    <div
      className={cn(
        tile,
        "group relative flex cursor-grab items-center gap-2 px-2 py-1 text-[11px]",
        isDragging && "opacity-40",
      )}
      ref={setNodeRef}
      {...listeners}
      {...attributes}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => onAdd(item.block)}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{item.name}</span>
      </button>
      <button
        type="button"
        aria-label={`Delete saved ${item.name}`}
        title="Delete saved element"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-error-bg hover:text-error-content"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onDelete(item.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function SavedPaletteSection({
  item,
  onAdd,
  onDelete,
}: {
  item: SavedSection;
  onAdd: (section: Section) => void;
  onDelete: (id: string) => void;
}) {
  const data: DragData = { kind: "saved-section", section: item.section, label: item.name };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `saved-section:${item.id}`,
    data,
  });
  return (
    <div
      className={cn(
        tile,
        "group relative flex items-center gap-2 px-2 py-1 text-[11px]",
        isDragging && "opacity-40",
      )}
      ref={setNodeRef}
      {...listeners}
      {...attributes}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => onAdd(item.section)}
      >
        <LayoutGrid className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{item.name}</span>
      </button>
      <button
        type="button"
        aria-label={`Delete saved ${item.name}`}
        title="Delete saved section"
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-error-bg hover:text-error-content"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onDelete(item.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Palette({
  onAddBlock,
  onAddSection,
  savedBlocks,
  savedSections,
  onAddSaved,
  onDeleteSaved,
  onAddSavedSection,
  onDeleteSavedSection,
}: {
  onAddBlock: (type: BlockType) => void;
  onAddSection: (widths: number[], preset?: string) => void;
  savedBlocks: SavedBlock[];
  savedSections: SavedSection[];
  onAddSaved: (block: Block) => void;
  onDeleteSaved: (id: string) => void;
  onAddSavedSection: (section: Section) => void;
  onDeleteSavedSection: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const blocks = BLOCK_ORDER.filter((t) => BLOCK_LABELS[t].toLowerCase().includes(q));
  const layouts = LAYOUTS.filter((l) => l.label.toLowerCase().includes(q));
  const presets = PRESETS.filter((p) => `${p.label} ${p.hint}`.toLowerCase().includes(q));
  const myBlocks = savedBlocks.filter((item) => item.name.toLowerCase().includes(q));
  const mySections = savedSections.filter((item) => item.name.toLowerCase().includes(q));
  const none =
    !blocks.length && !layouts.length && !presets.length && !myBlocks.length && !mySections.length;

  return (
    <div className="space-y-4 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search elements"
          placeholder="Search elements"
          className="pl-9"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {mySections.length ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">My saved sections</div>
          <div className="space-y-2">
            {mySections.map((item) => (
              <SavedPaletteSection
                key={item.id}
                item={item}
                onAdd={onAddSavedSection}
                onDelete={onDeleteSavedSection}
              />
            ))}
          </div>
        </div>
      ) : null}
      {myBlocks.length ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">My saved elements</div>
          <div className="space-y-2">
            {myBlocks.map((item) => (
              <SavedPaletteBlock
                key={item.id}
                item={item}
                onAdd={onAddSaved}
                onDelete={onDeleteSaved}
              />
            ))}
          </div>
        </div>
      ) : null}
      {blocks.length ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">Elements</div>
          <div className="grid grid-cols-2 gap-1.5">
            {blocks.map((type) => (
              <PaletteBlock key={type} type={type} onAdd={onAddBlock} />
            ))}
          </div>
        </div>
      ) : null}
      {presets.length ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">Ready-made sections</div>
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((p) => (
              <PaletteSection
                key={p.id}
                id={`preset:${p.id}`}
                label={p.label}
                hint={p.hint}
                widths={[100]}
                preset={p.id}
                onAdd={onAddSection}
              />
            ))}
          </div>
        </div>
      ) : null}
      {layouts.length ? (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-foreground">Empty sections</div>
          <div className="grid grid-cols-2 gap-1.5">
            {layouts.map((l) => (
              <PaletteSection
                key={l.id}
                id={`layout:${l.id}`}
                label={l.label}
                widths={l.widths}
                onAdd={onAddSection}
              />
            ))}
          </div>
        </div>
      ) : null}
      {none ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No elements match “{query}”.
        </p>
      ) : null}
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Drag an element into your email, or click it to add it. In the email, drag the lines between
        columns and the edges of a section or element to resize them. Right-click an element to save
        it here, or use the star above a section to reuse the whole section in any template.
      </p>
    </div>
  );
}
