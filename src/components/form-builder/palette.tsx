import { useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import {
  AlignLeft,
  AtSign,
  CalendarDays,
  ChevronDownSquare,
  CircleDot,
  Globe,
  Hash,
  KeyRound,
  ListChecks,
  ListOrdered,
  Minus,
  Phone,
  Search,
  SlidersHorizontal,
  SquareCheck,
  Star,
  Upload,
  TextCursorInput,
  ToggleRight,
  Type,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { FIELD_GROUPS, FIELD_LABELS, type FieldType } from "@/lib/form-builder";
import { cn } from "@/lib/utils";
import type { DragData } from "./dnd";

export const FIELD_ICONS: Record<FieldType, LucideIcon> = {
  richtext: Type,
  divider: Minus,
  step: ListOrdered,
  text: TextCursorInput,
  email: AtSign,
  phone: Phone,
  url: Globe,
  number: Hash,
  password: KeyRound,
  textarea: AlignLeft,
  select: ChevronDownSquare,
  radio: CircleDot,
  checkboxes: ListChecks,
  checkbox: SquareCheck,
  switch: ToggleRight,
  date: CalendarDays,
  slider: SlidersHorizontal,
  rating: Star,
  file: Upload,
};

function PaletteItem({ type, onAdd }: { type: FieldType; onAdd: (type: FieldType) => void }) {
  const data: DragData = { kind: "new", type, label: FIELD_LABELS[type] };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `form-palette:${type}`,
    data,
  });
  const Icon = FIELD_ICONS[type];
  return (
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      aria-label={`Add ${FIELD_LABELS[type]}`}
      onClick={() => onAdd(type)}
      className={cn(
        "flex cursor-grab flex-col items-center gap-1.5 rounded-md border border-transparent bg-panel-field px-1 py-2.5 text-[11px] text-neutral-content transition hover:border-primary-mild hover:text-foreground",
        isDragging && "opacity-40",
      )}
    >
      <Icon className="h-4 w-4" />
      <span className="text-center leading-tight">{FIELD_LABELS[type]}</span>
    </button>
  );
}

export function Palette({ onAdd }: { onAdd: (type: FieldType) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const groups = FIELD_GROUPS.map((group) => ({
    ...group,
    types: group.types.filter((type) => !q || FIELD_LABELS[type].toLowerCase().includes(q)),
  })).filter((group) => group.types.length > 0);

  return (
    <div className="space-y-3 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search fields"
          placeholder="Search fields"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-7"
        />
      </div>
      {groups.map((group) => (
        <div key={group.label} className="space-y-1.5">
          <div className="text-[11px] font-semibold text-foreground">{group.label}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {group.types.map((type) => (
              <PaletteItem key={type} type={type} onAdd={onAdd} />
            ))}
          </div>
        </div>
      ))}
      {groups.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">
          No field matches “{query}”.
        </p>
      ) : (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Click a field to add it, or drag it onto the form.
        </p>
      )}
    </div>
  );
}
