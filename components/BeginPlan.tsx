"use client";

import { AlertTriangle } from "lucide-react";
import { useState } from "react";
import { newPlan, pastModules } from "@/lib/domain/plan";
import { compareSemesters, nextSemester, partsOf, semesterAt, termOf } from "@/lib/domain/semester";
import type { SemesterId } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { startOwnPlan, useApp } from "@/lib/store";

const YEARS_BACK = 6;

/** A plan without a transcript. */
export function BeginPlan({ onDone }: { onDone: () => void }) {
  const { pack, plan, hasPlan } = useApp();
  const { t, title, about } = useI18n();
  const now = semesterAt(new Date().toLocaleDateString("sv-SE"));
  const { from, until } = (pack.data.validFor ?? {}) as { from?: SemesterId; until?: SemesterId };
  const [start, setStart] = useState<SemesterId>(until && compareSemesters(until, now) < 0 ? until : now);
  const [prefill, setPrefill] = useState(true);
  const [open, setOpen] = useState<string[]>([]);
  const replaces = hasPlan && plan.semesters.some((s) => s.entries.length > 0);
  const hasCurriculum = Boolean(pack.data.curriculum?.[termOf(start)]);
  const past = prefill && hasCurriculum ? pastModules(pack, start, now) : [];
  const outside = (from && compareSemesters(start, from) < 0) || (until && compareSemesters(start, until) > 0);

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
        const current = compareSemesters(start, now) < 0 ? now : start;
        const passed = past.flatMap((s) => s.modules).filter((id) => !open.includes(id));
        startOwnPlan(newPlan(pack, { start, current, prefill: prefill && hasCurriculum, passed }));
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
      {outside && (
        <p className="flex gap-2 text-[0.9375rem]" role="status" data-testid="outside">
          <AlertTriangle size={18} aria-hidden className="mt-0.5 shrink-0 text-alert" /> {t.begin.outside(about(pack.data).regulation)}
        </p>
      )}
      {hasCurriculum ? (
        <Option name="prefill" checked={prefill} onChange={setPrefill} title={t.begin.prefill} hint={t.begin.prefillHint} />
      ) : (
        <p className="text-[0.9375rem] text-muted">{t.begin.none}</p>
      )}
      {past.length > 0 && (
        <fieldset className="border-t border-line pt-4" data-testid="past">
          <legend className="sr-only">{t.begin.passed}</legend>
          <p className="font-semibold" aria-hidden>
            {t.begin.passed}
          </p>
          <p className="text-[0.9375rem] text-muted">{t.begin.passedHint}</p>
          {past.map((s) => (
            <div key={s.semester} className="mt-3">
              <p className="text-sm font-semibold">{t.semester(s.semester)}</p>
              <ul className="mt-1 grid gap-1">
                {s.modules.map((id) => (
                  <li key={id}>
                    <label className="flex gap-3 text-[0.9375rem]">
                      <input
                        type="checkbox"
                        name={`passed-${id}`}
                        className="mt-0.5 size-4.5 shrink-0 accent-action"
                        checked={!open.includes(id)}
                        onChange={(e) => setOpen((all) => (e.target.checked ? all.filter((o) => o !== id) : [...all, id]))}
                      />
                      <span className="min-w-0 break-words">{title(pack.module(id))}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </fieldset>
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
