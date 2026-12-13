import { useRef } from "react";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import { ArrowDown, ArrowUp, Copy, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RichText } from "@/components/email-builder/rich-text";
import {
  defaultValue,
  FIELD_LABELS,
  formSteps,
  isMultiStep,
  type FormDoc,
  type FormField,
} from "@/lib/form-builder";
import { StepProgress } from "./steps";
import { cn } from "@/lib/utils";
import type { DragData, DropData } from "./dnd";
import { BUTTON_ROW, FieldView, spanClass, type Device } from "./field-view";

export type FieldAction = "up" | "down" | "duplicate" | "remove";

interface CanvasProps {
  doc: FormDoc;
  device: Device;
  selectedId: string | null;
  dragging: boolean;
  toolbarSlot: HTMLElement | null;
  onSelect: (id: string | null) => void;
  onChangeHtml: (id: string, html: string) => void;
  onAction: (id: string, action: FieldAction) => void;
}

const noop = () => {};

function CanvasField({
  field,
  index,
  count,
  selected,
  dragging,
  stepLabel,
  props,
}: {
  stepLabel: string | undefined;
  field: FormField;
  index: number;
  count: number;
  selected: boolean;
  dragging: boolean;
  props: CanvasProps;
}) {
  const label = field.label || FIELD_LABELS[field.type];
  const dragData: DragData = { kind: "field", id: field.id, label };
  const dropData: DropData = { kind: "field", id: field.id };
  const drag = useDraggable({ id: `form-field:${field.id}`, data: dragData });
  const drop = useDroppable({ id: `form-drop:${field.id}`, data: dropData });
  const latest = useRef(field);
  latest.current = field;
  const editing = selected && field.type === "richtext";

  return (
    <div
      ref={drop.setNodeRef}
      data-node-id={field.id}
      data-testid="form-field"
      role="button"
      tabIndex={0}
      aria-label={`${label} field`}
      aria-pressed={selected}
      onClick={(e) => {
        e.stopPropagation();
        props.onSelect(field.id);
      }}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          props.onSelect(field.id);
        }
      }}
      className={cn(
        "group/field relative rounded-md p-2 outline-1 -outline-offset-1 outline-transparent transition hover:outline-primary-mild focus-visible:outline-primary-mild",
        field.type === "step" ? "col-span-6" : spanClass(field.width, props.device),
        selected && "outline-2 outline-primary hover:outline-primary",
        drag.isDragging && "opacity-40",
        dragging && drop.isOver && !drag.isDragging && "bg-primary-light outline-2 outline-primary",
      )}
    >
      {editing ? (
        <div className="email-rich form-rich text-sm leading-relaxed text-foreground">
          <RichText
            html={field.html}
            toolbarSlot={props.toolbarSlot}
            showMergeTags={false}
            full
            onChange={(html) => props.onChangeHtml(latest.current.id, html)}
          />
        </div>
      ) : (
        <div className="pointer-events-none" inert>
          <FieldView
            field={field}
            idPrefix="canvas"
            value={defaultValue(field)}
            onChange={noop}
            requiredMark={props.doc.settings.requiredMark}
            stepLabel={stepLabel}
          />
        </div>
      )}

      {selected ? (
        <div
          className="absolute -top-3.5 right-1 z-10 flex items-center gap-0.5 rounded-md bg-primary p-0.5 text-primary-foreground shadow-toolbar"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            ref={drag.setNodeRef}
            type="button"
            {...drag.listeners}
            {...drag.attributes}
            aria-label={`Drag ${label}`}
            title="Drag to move"
            className="inline-flex h-5 w-5 cursor-grab items-center justify-center rounded-sm hover:bg-white/20"
          >
            <GripVertical className="h-3 w-3" />
          </button>
          {(
            [
              ["up", "Move up", ArrowUp, index === 0],
              ["down", "Move down", ArrowDown, index === count - 1],
              ["duplicate", "Duplicate", Copy, false],
              ["remove", "Delete", Trash2, false],
            ] as const
          ).map(([action, title, Icon, disabled]) => (
            <button
              key={action}
              type="button"
              aria-label={`${title} ${label}`}
              title={title}
              disabled={disabled}
              onClick={() => props.onAction(field.id, action)}
              className="inline-flex h-5 w-5 items-center justify-center rounded-sm hover:bg-white/20 disabled:opacity-40"
            >
              <Icon className="h-3 w-3" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Canvas(props: CanvasProps) {
  const { doc, device, selectedId, dragging } = props;
  const endData: DropData = { kind: "end" };
  const end = useDroppable({ id: "form-drop:end", data: endData });
  const s = doc.settings;
  const multi = isMultiStep(doc);
  const steps = formSteps(doc);
  const stepLabels = new Map(
    steps.map((step, index) => [step.id, `Step ${index + 1} of ${steps.length}`]),
  );

  return (
    <div className="grid grid-cols-6" style={{ gap: Math.max(0, s.gap - 16) }}>
      {multi && s.progress !== "none" ? (
        <div className="col-span-6 p-2" inert>
          <StepProgress
            steps={steps}
            current={0}
            style={s.progress}
            compact={device === "mobile"}
          />
        </div>
      ) : null}
      {doc.fields.map((field, index) => (
        <CanvasField
          key={field.id}
          field={field}
          index={index}
          count={doc.fields.length}
          selected={selectedId === field.id}
          dragging={dragging}
          stepLabel={stepLabels.get(field.id)}
          props={props}
        />
      ))}
      <div
        ref={end.setNodeRef}
        className={cn(
          "col-span-6 rounded-md border border-dashed border-transparent text-center text-xs text-muted-foreground transition",
          doc.fields.length === 0 && "border-border px-4 py-12",
          dragging && "border-primary-mild py-4",
          dragging && end.isOver && "border-primary bg-primary-light text-primary",
        )}
      >
        {doc.fields.length === 0 ? (
          <span className="flex flex-col items-center gap-2">
            <Plus className="h-5 w-5" />
            Click a field on the left, or drag it here, to start your form.
          </span>
        ) : dragging ? (
          "Drop here to add at the end"
        ) : null}
      </div>
      <div className={cn("col-span-6 flex gap-2 p-2", BUTTON_ROW[s.buttonAlign])} inert>
        {multi ? (
          <Button type="button" variant="outline">
            {s.backLabel || "Back"}
          </Button>
        ) : null}
        {s.showReset ? (
          <Button type="button" variant="outline">
            {s.resetLabel || "Clear"}
          </Button>
        ) : null}
        <Button type="button">{s.submitLabel || "Submit"}</Button>
      </div>
    </div>
  );
}
