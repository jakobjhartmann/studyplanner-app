"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { newPlan } from "@/lib/domain/plan";
import { compareSemesters, nextSemester, partsOf, semesterAt, termOf } from "@/lib/domain/semester";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { resetDemo, startOwnPlan, useApp } from "@/lib/store";

const YEARS_BACK = 6;

export function BeginPlan() {
  const router = useRouter();
  const { pack, plan, demo } = useApp();
  const { t } = useI18n();
  const now = semesterAt(new Date().toLocaleDateString("sv-SE"));
  const [start, setStart] = useState<SemesterId>(now);
  const [prefill, setPrefill] = useState(true);
  const replaces = !demo && plan.semesters.some((s) => s.entries.length > 0);
  const hasCurriculum = Boolean(pack.data.curriculum?.[termOf(start)]);

  const options: SemesterId[] = [];
  for (let id = `${partsOf(now).year - YEARS_BACK}-2` as SemesterId; compareSemesters(id, nextSemester(now)) <= 0; id = nextSemester(id)) {
    options.unshift(id);
  }

  return (
    <section id="begin" className="scroll-mt-6">
      <h2 className="text-xl font-bold">{t.begin.title}</h2>
      {demo && pack.data.demo && <p className="mt-1 text-muted">{t.begin.demo(pack.data.demo.name)}</p>}
      <form
        className="panel mt-3 grid gap-4 p-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (replaces && !window.confirm(t.begin.replacesConfirm)) return;
          const current = compareSemesters(start, now) > 0 ? start : now;
          startOwnPlan(newPlan(pack, { start, current, prefill: prefill && hasCurriculum }));
          router.push("/plan");
        }}
      >
        <label className="grid gap-1 text-sm font-semibold">
          {t.begin.start}
          {/* The export is built on another day than it is opened, so the current semester may differ. */}
          <select
            name="start"
            className="field font-normal"
            value={start}
            onChange={(e) => setStart(e.target.value as SemesterId)}
            suppressHydrationWarning
          >
            {options.map((id) => (
              <option key={id} value={id} suppressHydrationWarning>
                {t.semester(id)}
              </option>
            ))}
          </select>
        </label>
        {hasCurriculum ? (
          <label className="flex gap-3">
            <input type="checkbox" className="mt-1 size-5 shrink-0 accent-action" checked={prefill} onChange={(e) => setPrefill(e.target.checked)} />
            <span>
              <span className="font-semibold">{t.begin.prefill}</span>
              <span className="block text-[0.9375rem] text-muted">{t.begin.prefillHint}</span>
            </span>
          </label>
        ) : (
          <p className="text-[0.9375rem] text-muted">{t.begin.none}</p>
        )}
        <div>
          <button type="submit" className="btn btn-primary">
            {t.begin.action}
          </button>
          {replaces && <p className="mt-2 text-sm text-muted">{t.begin.replaces}</p>}
        </div>
      </form>
      {!demo && pack.data.demo && (
        <button type="button" className="link mt-3 text-[0.9375rem]" onClick={() => window.confirm(t.begin.toDemoConfirm) && resetDemo()}>
          {t.begin.toDemo(pack.data.demo.name)}
        </button>
      )}
    </section>
  );
}
