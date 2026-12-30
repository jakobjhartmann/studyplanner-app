"use client";

import { demoPlan } from "@/lib/domain/plan";
import { useI18n } from "@/lib/i18n";
import { defaultPack } from "@/lib/store";

const pack = defaultPack;
const plan = demoPlan(pack)!;
const HEADROOM = 4;

/** The example plan in small, drawn to scale like the real board. */
export function PlanPreview() {
  const { t, title, titleLang } = useI18n();
  const norm = pack.perSemester;
  const columns = plan.semesters.map((s) => ({ ...s, entries: s.entries.filter((e) => e.status !== "failed") }));
  const tallest = Math.max(norm, ...columns.map((s) => s.entries.reduce((n, e) => n + pack.module(e.moduleId).credits, 0))) + HEADROOM;
  return (
    <div aria-hidden className="preview mt-9 max-sm:hidden" style={{ "--tallest": tallest } as React.CSSProperties}>
      <div className="relative grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}>
        <span className="absolute inset-x-0 border-t-2 border-dashed border-ink" style={{ top: `calc(${tallest - norm} * var(--u))` }} />
        {columns.map((s) => (
          <div key={s.id}>
            <div className="flex flex-col-reverse gap-[2px]" style={{ height: `calc(${tallest} * var(--u))` }}>
              {s.entries.map((e) => {
                const m = pack.module(e.moduleId);
                return (
                  <span
                    key={e.id}
                    lang={titleLang(m)}
                    data-tone={pack.tone(m.area)}
                    data-status={e.status}
                    className="preview-block"
                    style={{ height: `calc(${m.credits} * var(--u) - 2px)` }}
                  >
                    {m.credits >= 5 && title(m)}
                  </span>
                );
              })}
            </div>
            <p className="mt-0.5 truncate border-t-2 border-ink pt-1 text-xs font-bold">{t.semester(s.id)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
