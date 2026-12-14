import type { CollisionDetection } from "@dnd-kit/core";
import type { Block, BlockType, Section } from "@/lib/email-builder";

export type DragData =
  | { kind: "new-block"; type: BlockType; label: string }
  | { kind: "saved-block"; block: Block; label: string }
  | { kind: "asset"; url: string; alt: string; label: string }
  | { kind: "new-section"; widths: number[]; preset?: string; label: string }
  | { kind: "saved-section"; section: Section; label: string }
  | { kind: "block"; id: string; label: string }
  | { kind: "section"; id: string; label: string };

export type DropData =
  | { kind: "col-slot"; sectionId: string; col: number; index: number }
  | { kind: "sec-slot"; index: number };

const MAX_DISTANCE = 90;

/** Picks the drop slot nearest to the pointer; sections can only land between sections. */
export const nearestSlot: CollisionDetection = ({
  active,
  droppableContainers,
  droppableRects,
  pointerCoordinates,
}) => {
  if (!pointerCoordinates) return [];
  const drag = active.data.current as DragData | undefined;
  const sectionDrag =
    drag?.kind === "new-section" || drag?.kind === "saved-section" || drag?.kind === "section";
  const { x, y } = pointerCoordinates;
  const hits = [];
  for (const container of droppableContainers) {
    const drop = container.data.current as DropData | undefined;
    const rect = droppableRects.get(container.id);
    if (!drop || !rect) continue;
    if (sectionDrag && drop.kind !== "sec-slot") continue;
    const dx = Math.max(rect.left - x, 0, x - rect.right);
    const dy = Math.max(rect.top - y, 0, y - rect.bottom);
    const value = Math.hypot(dx, dy);
    if (value > MAX_DISTANCE) continue;
    hits.push({ id: container.id, data: { droppableContainer: container, value } });
  }
  return hits.sort((a, b) => a.data.value - b.data.value);
};
