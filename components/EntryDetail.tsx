"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { getModule } from "@/lib/domain/catalog";
import { PASSING_GRADES } from "@/lib/domain/gpa";
import { moveEntry, removeEntry, setResult } from "@/lib/domain/plan";
import { getArea, gradeWeight } from "@/lib/domain/regulation";
import { compareSemesters, semesterLabel } from "@/lib/domain/semester";
import { statisticsFor, summarize } from "@/lib/domain/statistics";
import type { Entry, Plan, SemesterId } from "@/lib/domain/types";
import { formatGrade, formatPercent, termLabel } from "@/lib/format";
import { updatePlan } from "@/lib/store";

type Props = {
  plan: Plan;
  entry: Entry;
  semester: SemesterId;
  onClose: () => void;
  /** A failed attempt gets a new id, the selection has to follow. */
  onRenamed: (id: string | null) => void;
};

export function EntryDetail({ plan, entry, semester, onClose, onRenamed }: Props) {
  const m = getModule(entry.moduleId);
  const stats = summarize(statisticsFor(m.id));
  const graded = gradeWeight(m) > 0;
  const targets = plan.semesters.filter((s) => compareSemesters(s.id, plan.current) >= 0 || s.id === semester);

  const choose = (value: string) => {
    if (value === "geplant") updatePlan((p) => setResult(p, entry.id, "geplant"));
    else if (value === "nicht_bestanden") {
      updatePlan((p) => setResult(p, entry.id, "nicht_bestanden"));
      onRenamed(null);
    } else updatePlan((p) => setResult(p, entry.id, "bestanden", value === "ok" ? undefined : Number(value)));
  };

  return (
    <section className="panel fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto rounded-b-none p-4 shadow-2xl lg:static lg:max-h-none lg:rounded-b-[10px] lg:shadow-none"
      aria-label={`Details zu ${m.name}`} data-testid="detail">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-lg leading-snug font-bold">{m.name}</h2>
        <button type="button" onClick={onClose} aria-label="Details schließen" className="rounded p-1 text-muted hover:text-ink">
          <X size={18} aria-hidden />
        </button>
      </div>
      <p className="mt-1 text-[0.9375rem] text-muted">
        {getArea(m.area).name}, {m.ects} ECTS, {formatPercent(gradeWeight(m) / 180, 1)} der Endnote
      </p>
      {stats && (
        <p className="mt-2 text-[0.9375rem]">
          {formatPercent(stats.failRate)} von {stats.participants.toLocaleString("de-DE")} Teilnahmen seit WiSe 22/23 nicht bestanden.
        </p>
      )}

      {entry.status !== "nicht_bestanden" && (
        <div className="mt-4 grid gap-3">
          {(compareSemesters(semester, plan.current) <= 0 || entry.status === "bestanden") && (
          <label className="grid gap-1 text-sm font-semibold">
            Ergebnis
            <select
              className="field font-normal"
              value={entry.status === "geplant" ? "geplant" : (entry.grade ?? "ok")}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="geplant">Noch offen</option>
              {graded ? (
                PASSING_GRADES.map((g) => (
                  <option key={g} value={g}>
                    Bestanden mit {formatGrade(g)}
                  </option>
                ))
              ) : (
                <option value="ok">Bestanden</option>
              )}
              {entry.grade !== undefined && !PASSING_GRADES.some((g) => g === entry.grade) && (
                <option value={entry.grade}>Bestanden mit {formatGrade(entry.grade)}</option>
              )}
              {graded && entry.grade === undefined && entry.status === "bestanden" && <option value="ok">Bestanden ohne Note</option>}
              <option value="nicht_bestanden">Nicht bestanden</option>
            </select>
          </label>
          )}
          {entry.status === "geplant" && (
            <label className="grid gap-1 text-sm font-semibold">
              Semester
              <select
                className="field font-normal"
                value={semester}
                onChange={(e) => updatePlan((p) => moveEntry(p, entry.id, e.target.value as SemesterId))}
              >
                {targets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {semesterLabel(s.id)}
                  </option>
                ))}
              </select>
              <span className="font-normal text-muted">Angebot: {termLabel(m.term)}</span>
            </label>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/module/${m.id}`} className="link text-[0.9375rem]">
          Modulseite öffnen
        </Link>
        <button
          type="button"
          className="text-[0.9375rem] font-semibold text-alert hover:underline"
          onClick={() => {
            updatePlan((p) => removeEntry(p, entry.id));
            onClose();
          }}
        >
          Aus dem Plan entfernen
        </button>
      </div>
    </section>
  );
}
