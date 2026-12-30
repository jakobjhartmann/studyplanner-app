"use client";

import { semesterLabel } from "@/lib/domain/semester";
import { useApp } from "@/lib/store";
import { AddTo } from "./ModulePicker";

export function PlanStatus({ moduleId }: { moduleId: string }) {
  const { plan } = useApp();
  const at = plan.semesters.find((s) => s.entries.some((e) => e.moduleId === moduleId && e.status !== "nicht_bestanden"));
  const entry = at?.entries.find((e) => e.moduleId === moduleId);
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">In deinem Plan</h2>
      {at && entry ? (
        <p>{entry.status === "bestanden" ? `Bestanden im ${semesterLabel(at.id)}.` : `Eingeplant im ${semesterLabel(at.id)}.`}</p>
      ) : (
        <AddTo moduleId={moduleId} plan={plan} />
      )}
    </section>
  );
}
