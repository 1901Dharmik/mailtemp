import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { LAYOUTS, PRESETS, type Section } from "@/lib/email-builder";
import type { SavedSection } from "@/lib/saved-sections-store";
import { DraggableSectionTile, SavedSectionRow } from "../palette";

export function SectionsPanel({
  onAddSection,
  savedSections,
  onAddSavedSection,
  onDeleteSavedSection,
}: {
  onAddSection: (widths: number[], preset?: string) => void;
  savedSections: SavedSection[];
  onAddSavedSection: (section: Section) => void;
  onDeleteSavedSection: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const layouts = LAYOUTS.filter((l) => l.label.toLowerCase().includes(q));
  const presets = PRESETS.filter((p) => `${p.label} ${p.hint}`.toLowerCase().includes(q));
  const saved = savedSections.filter((s) => s.name.toLowerCase().includes(q));

  return (
    <div className="space-y-4 p-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search sections"
          placeholder="Search sections…"
          className="pl-8"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {presets.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-foreground">Ready-made sections</div>
          <div className="grid grid-cols-2 gap-1.5">
            {presets.map((p) => (
              <DraggableSectionTile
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

      {layouts.length > 0 ? (
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold text-foreground">Column layouts</div>
          <div className="grid grid-cols-2 gap-1.5">
            {layouts.map((l) => (
              <DraggableSectionTile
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

      {saved.length > 0 ? (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-foreground">
            <span>Saved sections</span>
            <span className="font-normal tabular-nums text-muted-foreground">{saved.length}</span>
          </div>
          <div className="space-y-1.5">
            {saved.map((item) => (
              <SavedSectionRow
                key={item.id}
                item={item}
                onAdd={onAddSavedSection}
                onDelete={onDeleteSavedSection}
              />
            ))}
          </div>
        </div>
      ) : null}

      {!presets.length && !layouts.length && !saved.length ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No sections match “{query}”.
        </p>
      ) : null}
    </div>
  );
}
