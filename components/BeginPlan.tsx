"use client";

import { useState } from "react";
import { newPlan } from "@/lib/domain/plan";
import { compareSemesters, nextSemester, partsOf, semesterAt, termOf } from "@/lib/domain/semester";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { startOwnPlan, useApp } from "@/lib/store";

const YEARS_BACK = 6;

/** A plan without a transcript. */
export function BeginPlan({ onDone }: { onDone: () => void }) {
  const { pack, plan, demo } = useApp();
  const { t } = useI18n();
  const now = semesterAt(new Date().toLocaleDateString("sv-SE"));
  const [start, setStart] = useState<SemesterId>(now);
  const [prefill, setPrefill] = useState(true);
  const [passedSoFar, setPassedSoFar] = useState(false);
  const replaces = !demo && plan.semesters.some((s) => s.entries.length > 0);
  const hasCurriculum = Boolean(pack.data.curriculum?.[termOf(start)]);
  const hasPast = compareSemesters(start, now) < 0;

  const options: SemesterId[] = [];
  for (let id = `${partsOf(now).year - YEARS_BACK}-2` as SemesterId; compareSemesters(id, nextSemester(now)) <= 0; id = nextSemester(id)) {
    options.unshift(id);
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (replaces && !window.confirm(t.begin.replacesConfirm)) return;
        const fill = prefill && hasCurriculum;
        startOwnPlan(newPlan(pack, { start, current: hasPast ? now : start, prefill: fill, passedSoFar: fill && hasPast && passedSoFar }));
        onDone();
      }}
    >
      <label className="grid max-w-60 gap-1 text-sm font-semibold">
        {t.begin.start}
        {/* The page is built on another day than it is opened, so the current semester may differ. */}
        <select name="start" className="field font-normal" value={start} onChange={(e) => setStart(e.target.value as SemesterId)} suppressHydrationWarning>
          {options.map((id) => (
            <option key={id} value={id} suppressHydrationWarning>
              {t.semester(id)}
            </option>
          ))}
        </select>
      </label>
      {hasCurriculum ? (
        <>
          <Option name="prefill" checked={prefill} onChange={setPrefill} title={t.begin.prefill} hint={t.begin.prefillHint} />
          {prefill && hasPast && <Option name="passed" checked={passedSoFar} onChange={setPassedSoFar} title={t.begin.passed} hint={t.begin.passedHint} />}
        </>
      ) : (
        <p className="text-[0.9375rem] text-muted">{t.begin.none}</p>
      )}
      <div>
        <button type="submit" className="btn">
          {t.begin.action}
        </button>
        {replaces && <p className="mt-2 text-sm text-muted">{t.begin.replaces}</p>}
      </div>
    </form>
  );
}

type OptionProps = { name: string; checked: boolean; onChange: (checked: boolean) => void; title: string; hint: string };

function Option({ name, checked, onChange, title, hint }: OptionProps) {
  return (
    <label className="flex gap-3">
      <input type="checkbox" name={name} className="mt-0.5 size-5 shrink-0 accent-action" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="font-semibold">{title}</span>
        <span className="block text-[0.9375rem] text-muted">{hint}</span>
      </span>
    </label>
  );
}
