"use client";

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { useMemo, useState } from "react";
import { audit } from "@/lib/domain/audit";
import { addModule, findEntry, moveEntry } from "@/lib/domain/plan";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { updatePlan, useApp } from "@/lib/store";
import { Board } from "./Board";
import { EntryDetail } from "./EntryDetail";
import { Findings } from "./Findings";
import { BlockContent, blockProps } from "./ModuleBlock";
import { ModulePicker, RetakeTray } from "./ModulePicker";

type DragData = { moduleId: string; entryId?: string };

/** The pointer decides. Without one (keyboard), the overlap does. */
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
};

/** Arrow keys jump from semester to semester instead of moving pixel by pixel. */
const jumpBetweenSemesters: KeyboardCoordinateGetter = (event, { context, currentCoordinates }) => {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.code];
  if (!step) return undefined;
  event.preventDefault();
  const columns = context.droppableContainers.getEnabled().flatMap((c) => {
    const rect = context.droppableRects.get(c.id);
    return rect ? [{ id: String(c.id), rect }] : [];
  });
  columns.sort((a, b) => a.id.localeCompare(b.id));
  const at = columns.findIndex((c) => c.id === context.over?.id);
  const next = columns[at === -1 ? (step > 0 ? 0 : columns.length - 1) : at + step];
  return next ? { x: next.rect.left + 4, y: next.rect.top + next.rect.height / 3 } : currentCoordinates;
};

export function Planner({ catalog = true }: { catalog?: boolean }) {
  const { pack, plan } = useApp();
  const { t } = useI18n();
  const result = useMemo(() => audit(pack, plan), [pack, plan]);
  const accessibility = useMemo(() => {
    const nameOf = (data: unknown) => pack.module((data as DragData).moduleId).name;
    const announcements: Announcements = {
      onDragStart: ({ active }) => t.plan.picked(nameOf(active.data.current)),
      onDragOver: ({ active, over }) =>
        over ? t.plan.over(nameOf(active.data.current), t.semester(over.id as SemesterId)) : t.plan.overNone,
      onDragEnd: ({ active, over }) =>
        over ? t.plan.dropped(nameOf(active.data.current), t.semester(over.id as SemesterId)) : t.plan.notMoved,
      onDragCancel: () => t.plan.cancelled,
    };
    return { announcements, screenReaderInstructions: { draggable: t.plan.instructions } };
  }, [pack, t]);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<DragData | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: jumpBetweenSemesters,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const drop = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    if (!over) return;
    const { moduleId, entryId } = active.data.current as DragData;
    const to = over.id as SemesterId;
    updatePlan((p) => (entryId ? moveEntry(p, entryId, to) : addModule(p, moduleId, to)));
  };

  const open = selected ? findEntry(plan, selected) : null;

  return (
    <DndContext
      id="planner"
      sensors={sensors}
      collisionDetection={collision}
      accessibility={accessibility}
      onDragStart={(e) => setDragging(e.active.data.current as DragData)}
      onDragEnd={drop}
      onDragCancel={() => setDragging(null)}
    >
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr]">
        {/* On a phone the verdict comes first, the board below it. */}
        <div className="min-w-0 lg:row-span-2">
          <Board
            plan={plan}
            audit={result}
            selected={selected}
            onSelect={(id) => setSelected((now) => (now === id ? null : id))}
          />
        </div>
        <aside className="rail order-first grid gap-5 lg:order-none">
          {result.openRetakes.length > 0 && <RetakeTray moduleIds={result.openRetakes} />}
          <Findings audit={result} />
        </aside>
        <div>
          {open ? (
            <EntryDetail key={open.entry.id} {...open} onClose={() => setSelected(null)} />
          ) : (
            catalog && <ModulePicker retakes={result.openRetakes} />
          )}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragging && <Dragged moduleId={dragging.moduleId} />}
      </DragOverlay>
    </DndContext>
  );
}

function Dragged({ moduleId }: { moduleId: string }) {
  const { pack } = useApp();
  const look = blockProps(pack, { moduleId, status: "planned" });
  return (
    <div {...look} className={`${look.className} cursor-grabbing shadow-xl shadow-ink/25`}>
      <BlockContent moduleId={moduleId} status="planned" />
    </div>
  );
}
