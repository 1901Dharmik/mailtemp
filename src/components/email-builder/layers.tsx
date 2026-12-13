import { Columns3, EyeOff, Rows3 } from "lucide-react";
import { BLOCK_LABELS, type Block, type EmailDoc } from "@/lib/email-builder";
import { cn } from "@/lib/utils";
import type { Selection } from "./canvas";
import { BLOCK_ICONS } from "./palette";

function summary(block: Block): string {
  switch (block.type) {
    case "heading":
      return block.text;
    case "text":
      return block.html
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    case "button":
    case "badge":
    case "video":
      return block.label;
    case "quote":
      return block.text;
    case "coupon":
      return block.code;
    case "list":
      return block.items.join(", ");
    case "rating":
      return `${block.value} of 5`;
    case "product":
      return block.title;
    case "image":
      return block.alt;
    case "social":
    case "menu":
      return block.links.map((l) => l.label).join(", ");
    case "buttons":
      return block.items.map((l) => l.label).join(", ");
    case "countdown":
      return block.title;
    case "table":
      return `${block.rows.length} rows`;
    case "gallery":
      return `${block.images.length} pictures`;
    default:
      return "";
  }
}

export function Layers({
  doc,
  selection,
  onSelect,
}: {
  doc: EmailDoc;
  selection: Selection;
  onSelect: (selection: Selection) => void;
}) {
  if (doc.sections.length === 0) {
    return (
      <p className="px-6 py-16 text-center text-xs text-muted-foreground">
        Your email is empty. Add an element to see its structure here.
      </p>
    );
  }
  const row =
    "flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[11px] transition hover:bg-muted";
  const active = "bg-primary-light text-primary-hover hover:bg-primary-light";
  return (
    <div className="space-y-0.5 p-2">
      {doc.sections.map((section, i) => (
        <div key={section.id}>
          <button
            type="button"
            onClick={() => onSelect({ kind: "section", id: section.id })}
            className={cn(
              row,
              "font-semibold",
              selection?.kind === "section" && selection.id === section.id && active,
            )}
          >
            <Rows3 className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Section {i + 1}</span>
            {section.hideOn !== "none" ? (
              <EyeOff className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            ) : null}
          </button>
          {section.columns.map((column, c) => (
            <div key={c} className="ml-4 border-l border-border pl-1">
              {section.columns.length > 1 ? (
                <div className="flex items-center gap-2 px-2 py-1 text-[11px] text-muted-foreground">
                  <Columns3 className="h-3 w-3" /> Column {c + 1}
                </div>
              ) : null}
              {column.blocks.length === 0 ? (
                <div className="px-2 py-1 text-[11px] italic text-muted-foreground">Empty</div>
              ) : null}
              {column.blocks.map((block) => {
                const Icon = BLOCK_ICONS[block.type];
                const text = summary(block);
                return (
                  <button
                    key={block.id}
                    type="button"
                    onClick={() => onSelect({ kind: "block", id: block.id })}
                    className={cn(
                      row,
                      selection?.kind === "block" && selection.id === block.id && active,
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="shrink-0 font-medium">{BLOCK_LABELS[block.type]}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">{text}</span>
                    {block.hideOn !== "none" ? (
                      <EyeOff className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
