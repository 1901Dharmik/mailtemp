import type { FieldType } from "@/lib/form-builder";

export type DragData =
  | { kind: "new"; type: FieldType; label: string }
  | { kind: "field"; id: string; label: string };

export type DropData = { kind: "field"; id: string } | { kind: "end" };
