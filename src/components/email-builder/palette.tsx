import { useDraggable } from "@dnd-kit/core";
import {
  Code,
  GalleryHorizontal,
  Heading,
  Image as ImageIcon,
  LayoutGrid,
  ListChecks,
  Menu,
  Minus,
  MousePointerClick,
  MoveVertical,
  Play,
  Quote,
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
import { BLOCK_LABELS, type Block, type BlockType, type Section } from "@/lib/email-builder";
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

/** Atomic content elements shown in the Elements panel. */
export const CORE_ELEMENTS: BlockType[] = [
  "heading",
  "text",
  "image",
  "button",
  "buttons",
  "list",
  "quote",
  "badge",
  "rating",
  "divider",
  "spacer",
  "menu",
  "social",
  "html",
];

/** Composite marketing & commerce blocks shown in the Blocks panel. */
export const RICH_BLOCKS: BlockType[] = [
  "product",
  "coupon",
  "countdown",
  "video",
  "table",
  "gallery",
];

export const RICH_BLOCK_HINTS: Record<string, string> = {
  product: "Image, title, price & CTA",
  coupon: "Dashed promo code card",
  countdown: "Offer timer boxes",
  video: "Thumbnail + play CTA",
  table: "Structured order rows",
  gallery: "Multi-image grid",
};

export function LayoutGlyph({ widths }: { widths: number[] }) {
  return (
    <span className="flex h-5 w-full gap-0.5">
      {widths.map((w, i) => (
        <span key={i} className="rounded-[2px] bg-primary-mild/75" style={{ width: `${w}%` }} />
      ))}
    </span>
  );
}

const TILE_BASE =
  "cursor-grab touch-none rounded-md border border-border/70 bg-background text-foreground transition hover:border-primary/60 hover:bg-accent/50 active:cursor-grabbing";

export function DraggableElementTile({
  type,
  hint,
  onAdd,
}: {
  type: BlockType;
  hint?: string;
  onAdd: (type: BlockType) => void;
}) {
  const data: DragData = { kind: "new-block", type, label: BLOCK_LABELS[type] };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `palette:${type}`,
    data,
  });
  const Icon = BLOCK_ICONS[type];

  if (hint) {
    return (
      <button
        ref={setNodeRef}
        type="button"
        {...listeners}
        {...attributes}
        onClick={() => onAdd(type)}
        className={cn(
          TILE_BASE,
          "flex w-full items-center gap-2.5 px-2.5 py-2 text-left",
          isDragging && "opacity-40",
        )}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted text-neutral-content">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-medium text-foreground">
            {BLOCK_LABELS[type]}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">{hint}</span>
        </span>
      </button>
    );
  }

  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={() => onAdd(type)}
      title={BLOCK_LABELS[type]}
      className={cn(
        TILE_BASE,
        "flex h-9 min-w-0 items-center gap-2 px-2.5 text-left text-[11px] font-medium",
        isDragging && "opacity-40",
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-content" />
      <span className="min-w-0 truncate">{type === "html" ? "HTML" : BLOCK_LABELS[type]}</span>
    </button>
  );
}

export function DraggableSectionTile({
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
        TILE_BASE,
        "flex flex-col gap-1.5 p-2 text-left text-[11px]",
        isDragging && "opacity-40",
      )}
    >
      {hint ? (
        <>
          <span className="font-medium text-foreground">{label}</span>
          <span className="text-[10px] leading-snug text-muted-foreground">{hint}</span>
        </>
      ) : (
        <>
          <LayoutGlyph widths={widths} />
          <span className="text-center font-medium text-neutral-content">{label}</span>
        </>
      )}
    </button>
  );
}

export function SavedBlockRow({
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
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        TILE_BASE,
        "flex items-center gap-2 px-2 py-1.5 text-[11px]",
        isDragging && "opacity-40",
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => onAdd(item.block)}
      >
        <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-content" />
        <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
      </button>
      <button
        type="button"
        aria-label={`Delete saved ${item.name}`}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-error-bg hover:text-error-content"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onDelete(item.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function SavedSectionRow({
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
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        TILE_BASE,
        "flex items-center gap-2 px-2 py-1.5 text-[11px]",
        isDragging && "opacity-40",
      )}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={() => onAdd(item.section)}
      >
        <LayoutGrid className="h-3.5 w-3.5 shrink-0 text-neutral-content" />
        <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
      </button>
      <button
        type="button"
        aria-label={`Delete saved ${item.name}`}
        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-error-bg hover:text-error-content"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onDelete(item.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
