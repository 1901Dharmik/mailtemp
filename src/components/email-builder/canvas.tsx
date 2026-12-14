import { useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { Copy, EyeOff, GripVertical, Plus, Star, Trash2 } from "lucide-react";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  BLOCK_LABELS,
  gradientValue,
  LAYOUTS,
  MAX_SECTION_HEIGHT,
  MIN_COLUMN_WIDTH,
  MIN_CONTENT_WIDTH,
  renderBlockHtml,
  shadowValue,
  type Block,
  type Box,
  type EmailDoc,
  type EmailSettings,
  type HideOn,
  type Section,
  type SectionPatch,
} from "@/lib/email-builder";
import { cn } from "@/lib/utils";
import type { DragData, DropData } from "./dnd";
import { useTemplateVariablesContext } from "./fields";
import { LayoutGlyph } from "./palette";
import { RichText } from "./rich-text";

export type Selection = { kind: "block"; id: string } | { kind: "section"; id: string } | null;
export type Device = "desktop" | "mobile";
export type BlockAction =
  "duplicate" | "copy" | "paste" | "copy-style" | "paste-style" | "save" | "up" | "down" | "delete";

interface CanvasActions {
  onSelect: (selection: Selection) => void;
  onChangeBlock: (block: Block) => void;
  onBlockAction: (id: string, action: BlockAction) => void;
  onDuplicateSection: (id: string) => void;
  onSaveSection: (id: string) => void;
  onRemoveSection: (id: string) => void;
  onAddSection: (widths: number[]) => void;
  /** The divider after column `col` was dragged; `width` is that column's new width in percent. */
  onResizeColumns: (sectionId: string, col: number, width: number) => void;
  onResizeSection: (sectionId: string, patch: SectionPatch) => void;
}

interface CanvasProps extends CanvasActions {
  doc: EmailDoc;
  device: Device;
  selection: Selection;
  dragging: boolean;
  canPaste: boolean;
  canPasteStyle: boolean;
  toolbarSlot: HTMLElement | null;
}

const padCss = (p: Box) => `${p.top}px ${p.right}px ${p.bottom}px ${p.left}px`;
const hiddenHere = (hideOn: HideOn, device: Device) => hideOn === device;
const VALIGN = { top: "flex-start", middle: "center", bottom: "flex-end" } as const;

export function Canvas(props: CanvasProps) {
  const { doc, device, selection, dragging } = props;
  const width = device === "mobile" ? 375 : doc.settings.width;
  const linkVar = { "--email-link": doc.settings.linkColor } as CSSProperties;

  return (
    <div
      data-testid="email-canvas"
      className="mx-auto shadow-md transition-[width]"
      style={{
        width,
        maxWidth: "100%",
        background: doc.settings.contentBackground,
        borderRadius: doc.settings.contentRadius,
        ...linkVar,
      }}
    >
      {doc.sections.map((section, index) => (
        <div key={section.id}>
          <SectionSlot index={index} />
          <SectionView
            {...props}
            section={section}
            selected={selection?.kind === "section" && selection.id === section.id}
          />
        </div>
      ))}
      <EndSlot
        index={doc.sections.length}
        empty={doc.sections.length === 0}
        dragging={dragging}
        onAddSection={props.onAddSection}
      />
    </div>
  );
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

/**
 * A draggable edge. `onStart` runs when the drag begins and returns the function that applies each
 * movement (in email pixels) and gives back the size to show beside the pointer.
 */
function ResizeHandle({
  axis,
  label,
  className,
  style,
  always = false,
  onStart,
}: {
  /** Keeps the edge visible instead of showing it only under the pointer. */
  always?: boolean;
  axis: "x" | "y";
  label: string;
  className?: string;
  style?: CSSProperties;
  onStart: (handle: HTMLElement) => (delta: number) => string;
}) {
  const drag = useRef<{
    x: number;
    y: number;
    scale: number;
    move: (delta: number) => string;
  } | null>(null);
  const [readout, setReadout] = useState<string | null>(null);
  const end = () => {
    drag.current = null;
    setReadout(null);
  };
  return (
    <div
      role="separator"
      aria-label={label}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      title={label}
      className={cn(
        "group/handle absolute z-30 touch-none",
        axis === "x" ? "cursor-col-resize" : "cursor-row-resize",
        className,
      )}
      style={style}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.preventDefault();
        const el = e.currentTarget;
        el.setPointerCapture(e.pointerId);
        // The canvas can be zoomed, so pointer movement is converted back to email pixels.
        const scale = el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : 1;
        drag.current = { x: e.clientX, y: e.clientY, scale: scale || 1, move: onStart(el) };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const delta = (axis === "x" ? e.clientX - d.x : e.clientY - d.y) / d.scale;
        setReadout(d.move(delta));
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span
        className={cn(
          "pointer-events-none absolute rounded-full bg-primary opacity-0 transition-opacity group-hover/handle:opacity-100",
          (always || readout !== null) && "opacity-100",
          axis === "x"
            ? "inset-y-0 left-1/2 w-[3px] -translate-x-1/2"
            : "inset-x-0 top-1/2 h-[3px] -translate-y-1/2",
        )}
      />
      {readout !== null ? (
        <span
          data-testid="resize-readout"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-foreground px-1.5 py-0.5 text-[10px] font-medium text-background"
        >
          {readout}
        </span>
      ) : null}
    </div>
  );
}

function DropLine({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-x-0 z-30 h-1 rounded-full bg-primary",
        className,
      )}
    />
  );
}

function HiddenBadge({ hideOn }: { hideOn: HideOn }) {
  return (
    <span className="pointer-events-none absolute left-1 top-1 z-10 inline-flex items-center gap-1 rounded-sm bg-foreground/80 px-1.5 py-0.5 text-[10px] font-medium text-background">
      <EyeOff className="h-3 w-3" /> Hidden on {hideOn === "mobile" ? "phones" : "computers"}
    </span>
  );
}

function SectionSlot({ index }: { index: number }) {
  const data: DropData = { kind: "sec-slot", index };
  const { setNodeRef, isOver } = useDroppable({ id: `sec:${index}`, data });
  return (
    <div className="relative h-0">
      <div ref={setNodeRef} className="pointer-events-none absolute inset-x-0 -top-1.5 h-3" />
      {isOver ? <DropLine className="-inset-x-3 -top-0.5" /> : null}
    </div>
  );
}

function EndSlot({
  index,
  empty,
  dragging,
  onAddSection,
}: {
  index: number;
  empty: boolean;
  dragging: boolean;
  onAddSection: (widths: number[]) => void;
}) {
  const data: DropData = { kind: "sec-slot", index };
  const { setNodeRef, isOver } = useDroppable({ id: `sec:${index}`, data });
  return (
    <div className="p-4">
      <div
        ref={setNodeRef}
        data-testid="end-drop-zone"
        className={cn(
          "flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-border px-4 text-center transition",
          empty ? "py-16" : "py-6",
          isOver && "border-primary bg-primary-light",
        )}
      >
        <div className="text-sm font-medium text-neutral-content">
          {dragging
            ? "Drop here to add it to the end"
            : empty
              ? "Start your email"
              : "Add a section"}
        </div>
        {empty && !dragging ? (
          <p className="max-w-xs text-xs text-muted-foreground">
            Drag an element from the left into this space, or pick a column layout to begin.
          </p>
        ) : null}
        <div className="flex flex-wrap justify-center gap-2">
          {LAYOUTS.map((layout) => (
            <button
              key={layout.id}
              type="button"
              title={layout.label}
              aria-label={`Add section: ${layout.label}`}
              onClick={(e) => {
                e.stopPropagation();
                onAddSection(layout.widths);
              }}
              className="w-14 rounded-md border border-border bg-background p-1.5 transition hover:border-primary"
            >
              <LayoutGlyph widths={layout.widths} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ColumnSlot({
  sectionId,
  col,
  index,
  empty,
}: {
  sectionId: string;
  col: number;
  index: number;
  empty: boolean;
}) {
  const data: DropData = { kind: "col-slot", sectionId, col, index };
  const { setNodeRef, isOver } = useDroppable({ id: `col:${sectionId}:${col}:${index}`, data });
  if (empty) {
    return (
      <div className="p-2">
        <div
          ref={setNodeRef}
          data-testid="empty-column"
          className={cn(
            "flex min-h-20 items-center justify-center gap-1.5 rounded-md border border-dashed border-neutral-disabled bg-background/60 text-xs text-muted-foreground transition",
            isOver && "border-primary bg-primary-light text-primary-hover",
          )}
        >
          <Plus className="h-3.5 w-3.5" /> Drop an element here
        </div>
      </div>
    );
  }
  return (
    <div className="relative h-0">
      <div ref={setNodeRef} className="pointer-events-none absolute inset-x-0 -top-2 h-4" />
      {isOver ? <DropLine className="-top-0.5" /> : null}
    </div>
  );
}

function SectionView({
  section,
  selected,
  ...props
}: CanvasProps & { section: Section; selected: boolean }) {
  const data: DragData = { kind: "section", id: section.id, label: "Section" };
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: `section:${section.id}`,
    data,
  });
  const stacked = props.device === "mobile" && section.stackOnMobile;
  const hidden = hiddenHere(section.hideOn, props.device);
  const half = section.gap / 2;
  const last = section.columns.length - 1;

  return (
    <div
      ref={setNodeRef}
      data-testid="canvas-section"
      data-node-id={section.id}
      onClick={(e) => {
        e.stopPropagation();
        props.onSelect({ kind: "section", id: section.id });
      }}
      className={cn(
        "group/section relative outline-1 -outline-offset-1 outline-transparent hover:outline-primary-mild",
        selected && "outline-2 outline-primary hover:outline-primary",
        isDragging && "opacity-40",
      )}
    >
      <div
        className={cn(
          "absolute -top-6 left-1/2 z-20 hidden h-6 -translate-x-1/2 items-center overflow-hidden rounded-t-md bg-primary text-primary-foreground group-hover/section:flex",
          selected && "flex",
        )}
      >
        <button
          ref={setActivatorNodeRef}
          type="button"
          aria-label="Move section"
          title="Drag to move section"
          className="flex h-6 w-7 cursor-grab touch-none items-center justify-center hover:bg-primary-hover active:cursor-grabbing"
          {...listeners}
          {...attributes}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Duplicate section"
          title="Duplicate section"
          className="flex h-6 w-7 items-center justify-center hover:bg-primary-hover"
          onClick={(e) => {
            e.stopPropagation();
            props.onDuplicateSection(section.id);
          }}
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Save section as reusable"
          title="Save section as reusable"
          className="flex h-6 w-7 items-center justify-center hover:bg-primary-hover"
          onClick={(e) => {
            e.stopPropagation();
            props.onSaveSection(section.id);
          }}
        >
          <Star className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          aria-label="Delete section"
          title="Delete section"
          className="flex h-6 w-7 items-center justify-center hover:bg-primary-hover"
          onClick={(e) => {
            e.stopPropagation();
            props.onRemoveSection(section.id);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {hidden ? <HiddenBadge hideOn={section.hideOn} /> : null}

      <div
        data-section-box
        className={cn("flex flex-col", hidden && "opacity-40")}
        style={{
          padding: padCss(section.pad),
          justifyContent: VALIGN[section.valign],
          ...(section.minHeight ? { minHeight: section.minHeight } : {}),
          ...(section.background ? { backgroundColor: section.background } : {}),
          ...(section.gradientTo
            ? {
                backgroundImage: gradientValue(
                  section.background,
                  section.gradientTo,
                  section.gradientAngle,
                ),
              }
            : {}),
          ...(section.backgroundImage
            ? {
                backgroundImage: `url("${section.backgroundImage.replace(/"/g, "%22")}")`,
                backgroundSize: section.backgroundSize,
                backgroundPosition: section.backgroundPosition,
                backgroundRepeat: "no-repeat",
              }
            : {}),
          ...(section.borderWidth
            ? {
                border: `${section.borderWidth}px ${section.borderStyle} ${section.borderColor}`,
              }
            : {}),
          ...(section.radius ? { borderRadius: section.radius } : {}),
          ...(section.shadow ? { boxShadow: shadowValue(section.shadow) } : {}),
        }}
      >
        <div
          data-section-row
          className={cn("relative flex", stacked && "flex-col")}
          style={{
            width: stacked ? "100%" : `${section.contentWidth}%`,
            marginInline: "auto",
            alignItems: stacked ? "stretch" : VALIGN[section.valign],
          }}
        >
          {section.columns.map((column, col) => (
            <div
              key={col}
              data-testid="canvas-column"
              className="relative min-w-0"
              style={{
                width: stacked ? "100%" : `${column.width}%`,
                ...(stacked
                  ? {}
                  : { paddingLeft: col === 0 ? 0 : half, paddingRight: col === last ? 0 : half }),
              }}
            >
              <div
                style={{
                  ...(column.background ? { backgroundColor: column.background } : {}),
                  ...(column.pad ? { padding: column.pad } : {}),
                  ...(column.radius ? { borderRadius: column.radius } : {}),
                }}
              >
                {column.blocks.length === 0 ? (
                  <ColumnSlot sectionId={section.id} col={col} index={0} empty />
                ) : (
                  <>
                    {column.blocks.map((block, index) => (
                      <div key={block.id}>
                        <ColumnSlot sectionId={section.id} col={col} index={index} empty={false} />
                        <BlockView
                          block={block}
                          settings={props.doc.settings}
                          device={props.device}
                          selected={
                            props.selection?.kind === "block" && props.selection.id === block.id
                          }
                          first={index === 0}
                          last={index === column.blocks.length - 1}
                          canPaste={props.canPaste}
                          canPasteStyle={props.canPasteStyle}
                          toolbarSlot={props.toolbarSlot}
                          onSelect={props.onSelect}
                          onChangeBlock={props.onChangeBlock}
                          onBlockAction={props.onBlockAction}
                        />
                      </div>
                    ))}
                    <ColumnSlot
                      sectionId={section.id}
                      col={col}
                      index={column.blocks.length}
                      empty={false}
                    />
                  </>
                )}
              </div>
              {!stacked && col < last ? (
                <ResizeHandle
                  axis="x"
                  label={`Resize columns ${col + 1} and ${col + 2}`}
                  className="inset-y-0 -right-1.5 w-3"
                  onStart={(handle) => {
                    const row = handle.closest<HTMLElement>("[data-section-row]");
                    const rowWidth = row?.clientWidth || 1;
                    const start = column.width;
                    const total = start + (section.columns[col + 1]?.width ?? 0);
                    return (dx) => {
                      const width = clamp(
                        Math.round(start + (dx / rowWidth) * 100),
                        MIN_COLUMN_WIDTH,
                        total - MIN_COLUMN_WIDTH,
                      );
                      props.onResizeColumns(section.id, col, width);
                      return `${width}% · ${Math.round(total - width)}%`;
                    };
                  }}
                />
              ) : null}
            </div>
          ))}
          {!stacked && selected ? (
            <ResizeHandle
              axis="x"
              label="Resize section width"
              className="inset-y-0 -right-1.5 w-3"
              onStart={(handle) => {
                const box = handle.closest<HTMLElement>("[data-section-box]");
                const available =
                  (box?.clientWidth ?? 0) - section.pad.left - section.pad.right || 1;
                const start = section.contentWidth;
                return (dx) => {
                  // The columns stay centred, so each pixel dragged changes both sides.
                  const contentWidth = clamp(
                    Math.round(start + ((dx * 2) / available) * 100),
                    MIN_CONTENT_WIDTH,
                    100,
                  );
                  props.onResizeSection(section.id, { contentWidth });
                  return `${contentWidth}% wide`;
                };
              }}
            />
          ) : null}
        </div>
      </div>
      <ResizeHandle
        axis="y"
        label="Resize section height"
        className="inset-x-0 -bottom-1 h-2"
        onStart={(handle) => {
          const root = handle.parentElement;
          const box = root?.querySelector<HTMLElement>("[data-section-box]");
          const row = root?.querySelector<HTMLElement>("[data-section-row]");
          // The height the section needs for its content; dragging below it returns to automatic.
          const natural =
            (row?.offsetHeight ?? 0) +
            section.pad.top +
            section.pad.bottom +
            section.borderWidth * 2;
          const start = box?.offsetHeight ?? natural;
          return (dy) => {
            const height = Math.min(MAX_SECTION_HEIGHT, Math.round(start + dy));
            const minHeight = height <= natural ? 0 : height;
            props.onResizeSection(section.id, { minHeight });
            return minHeight ? `${minHeight}px tall` : "Fits content";
          };
        }}
      />
    </div>
  );
}

/** Custom HTML is shown inside a frame where scripts cannot run. */
function HtmlFrame({ html }: { html: string }) {
  const [height, setHeight] = useState(40);
  return (
    <iframe
      title="Custom HTML"
      sandbox="allow-same-origin"
      tabIndex={-1}
      srcDoc={`<!doctype html><html><body style="margin:0">${html}</body></html>`}
      className="pointer-events-none block w-full border-0"
      style={{ height }}
      onLoad={(e) => {
        const inner = e.currentTarget.contentDocument;
        if (inner) setHeight(Math.max(24, inner.documentElement.scrollHeight));
      }}
    />
  );
}

function BlockView({
  block,
  settings,
  device,
  selected,
  first,
  last,
  canPaste,
  canPasteStyle,
  toolbarSlot,
  onSelect,
  onChangeBlock,
  onBlockAction,
}: {
  block: Block;
  settings: EmailSettings;
  device: Device;
  selected: boolean;
  first: boolean;
  last: boolean;
  canPaste: boolean;
  canPasteStyle: boolean;
  toolbarSlot: HTMLElement | null;
} & Pick<CanvasActions, "onSelect" | "onChangeBlock" | "onBlockAction">) {
  const label = BLOCK_LABELS[block.type];
  const data: DragData = { kind: "block", id: block.id, label };
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: `block:${block.id}`,
    data,
  });
  const editingText = selected && block.type === "text";
  const hidden = hiddenHere(block.hideOn, device);
  const templateVariables = useTemplateVariablesContext();
  const latest = useRef(block);
  latest.current = block;

  const stop = (e: MouseEvent) => e.stopPropagation();
  const act = (action: BlockAction) => () => onBlockAction(block.id, action);

  let body;
  if (editingText && block.type === "text") {
    body = (
      <div
        className="email-rich"
        style={{
          padding: padCss(block.pad),
          margin: padCss(block.margin),
          ...(device === "mobile" && block.mobileAlign ? { textAlign: block.mobileAlign } : {}),
          ...(block.boxWidth < 100
            ? {
                width: `${block.boxWidth}%`,
                marginLeft: block.boxAlign === "left" ? 0 : "auto",
                marginRight: block.boxAlign === "right" ? 0 : "auto",
              }
            : {}),
          fontFamily: block.fontFamily || settings.fontFamily,
          fontSize:
            device === "mobile" && block.mobileFontSize ? block.mobileFontSize : block.fontSize,
          lineHeight: block.lineHeight,
          color: block.color,
          borderRadius: block.boxRadius,
          ...(block.background ? { backgroundColor: block.background } : {}),
          ...(block.gradientTo
            ? {
                backgroundImage: gradientValue(
                  block.background,
                  block.gradientTo,
                  block.gradientAngle,
                ),
              }
            : {}),
          ...(block.borderWidth
            ? { border: `${block.borderWidth}px ${block.borderStyle} ${block.borderColor}` }
            : {}),
          ...(block.shadow ? { boxShadow: shadowValue(block.shadow) } : {}),
        }}
      >
        <RichText
          html={block.html}
          toolbarSlot={toolbarSlot}
          variables={templateVariables}
          onChange={(html) => {
            const current = latest.current;
            if (current.type === "text") onChangeBlock({ ...current, html });
          }}
        />
      </div>
    );
  } else if (block.type === "html" && !block.code.trim()) {
    body = (
      <div className="m-2 rounded-md border border-dashed border-neutral-disabled px-3 py-6 text-center text-xs text-muted-foreground">
        Custom HTML — paste your code in the panel on the left
      </div>
    );
  } else if (block.type === "html") {
    body = <HtmlFrame html={renderBlockHtml(block, settings, { canvas: true })} />;
  } else {
    body = (
      <div
        className="email-rich"
        dangerouslySetInnerHTML={{
          __html: renderBlockHtml(block, settings, {
            canvas: true,
            mobile: device === "mobile",
          }),
        }}
      />
    );
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild disabled={editingText}>
        <div
          ref={setNodeRef}
          data-testid="canvas-block"
          data-block-type={block.type}
          data-node-id={block.id}
          tabIndex={0}
          aria-label={`${label} element`}
          onClick={(e) => {
            e.stopPropagation();
            // Links inside the email must not navigate while designing.
            if ((e.target as HTMLElement).closest("a")) e.preventDefault();
            if (!selected) onSelect({ kind: "block", id: block.id });
          }}
          onContextMenu={() => {
            if (!selected && !editingText) onSelect({ kind: "block", id: block.id });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.target === e.currentTarget)
              onSelect({ kind: "block", id: block.id });
          }}
          className={cn(
            "group/block relative outline-1 -outline-offset-1 outline-transparent hover:outline-primary-mild focus-visible:outline-primary-mild",
            selected && "outline-2 outline-primary hover:outline-primary",
            !editingText && "cursor-pointer",
            isDragging && "opacity-40",
          )}
          // The whole element drags, except a text element being typed in.
          {...(editingText ? {} : listeners)}
        >
          <div
            className={cn(
              "absolute -top-3 right-2 z-20 hidden h-6 items-center overflow-hidden rounded-md bg-primary text-primary-foreground shadow-sm group-hover/block:flex",
              selected && "flex",
            )}
          >
            <button
              ref={setActivatorNodeRef}
              type="button"
              aria-label={`Move ${label}`}
              title="Drag to move"
              className="flex h-6 w-6 cursor-grab touch-none items-center justify-center hover:bg-primary-hover active:cursor-grabbing"
              onClick={stop}
              {...listeners}
              {...attributes}
            >
              <GripVertical className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Duplicate ${label}`}
              title="Duplicate"
              className="flex h-6 w-6 items-center justify-center hover:bg-primary-hover"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onBlockAction(block.id, "duplicate");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Delete ${label}`}
              title="Delete"
              className="flex h-6 w-6 items-center justify-center hover:bg-primary-hover"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onBlockAction(block.id, "delete");
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
          {hidden ? <HiddenBadge hideOn={block.hideOn} /> : null}
          <div className={cn(hidden && "opacity-40")}>{body}</div>
          {selected && device === "desktop" && block.type !== "spacer" ? (
            <ResizeHandle
              axis="x"
              label={`Resize ${label} width`}
              always
              className={cn(
                "inset-y-0 z-40 w-3",
                block.boxAlign !== "right" && "-translate-x-full",
              )}
              style={{
                left:
                  block.boxAlign === "left"
                    ? `${block.boxWidth}%`
                    : block.boxAlign === "right"
                      ? `${100 - block.boxWidth}%`
                      : `${50 + block.boxWidth / 2}%`,
              }}
              onStart={(handle) => {
                const columnWidth = handle.parentElement?.offsetWidth || 1;
                const start = block.boxWidth;
                const factor = block.boxAlign === "left" ? 1 : block.boxAlign === "right" ? -1 : 2;
                return (dx) => {
                  const boxWidth = clamp(
                    Math.round(start + ((dx * factor) / columnWidth) * 100),
                    20,
                    100,
                  );
                  onChangeBlock({ ...latest.current, boxWidth });
                  return `${boxWidth}% wide`;
                };
              }}
            />
          ) : null}
          {selected && block.type === "spacer" ? (
            <ResizeHandle
              axis="y"
              label="Resize spacer height"
              className="inset-x-0 -bottom-1 h-2"
              onStart={() => {
                const start = block.height;
                return (dy) => {
                  const current = latest.current;
                  const height = clamp(Math.round((start + dy) / 4) * 4, 4, 240);
                  if (current.type === "spacer") onChangeBlock({ ...current, height });
                  return `${height}px tall`;
                };
              }}
            />
          ) : null}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent
        className="w-56"
        onClick={stop}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <ContextMenuItem onSelect={act("duplicate")}>
          Duplicate <ContextMenuShortcut>Ctrl D</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem onSelect={act("copy")}>
          Copy <ContextMenuShortcut>Ctrl C</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={!canPaste} onSelect={act("paste")}>
          Paste below <ContextMenuShortcut>Ctrl V</ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={act("copy-style")}>Copy style</ContextMenuItem>
        <ContextMenuItem disabled={!canPasteStyle} onSelect={act("paste-style")}>
          Paste style
        </ContextMenuItem>
        <ContextMenuItem onSelect={act("save")}>Save as reusable element</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem disabled={first} onSelect={act("up")}>
          Move up
        </ContextMenuItem>
        <ContextMenuItem disabled={last} onSelect={act("down")}>
          Move down
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={act("delete")}
        >
          Delete <ContextMenuShortcut>Del</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}
