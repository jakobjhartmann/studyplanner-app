"use client";

import Link from "next/link";
import { Empty, PageTitle } from "@/components/Shell";
import { useI18n } from "@/lib/i18n";
import { toggleStep, useApp } from "@/lib/store";

export default function FirstSemesterPage() {
  const { pack, checklist } = useApp();
  const { t, text } = useI18n();
  const steps = pack.data.checklist ?? [];
  if (steps.length === 0) {
    return (
      <>
        <PageTitle title={t.start.title} />
        <Empty title={t.start.none} text={t.start.noneText} />
      </>
    );
  }
  return (
    <>
      <PageTitle title={t.start.title}>{t.start.lead(steps.length)}</PageTitle>
      <div className="max-w-3xl">
        <p className="mb-3 font-semibold" aria-live="polite">
          {t.start.done(steps.filter((s) => checklist.includes(s.id)).length, steps.length)}
        </p>
        <ul className="panel divide-y divide-line">
          {steps.map((s) => {
            const checked = checklist.includes(s.id);
            return (
              <li key={s.id} className="flex gap-4 p-5">
                <input
                  id={`step-${s.id}`}
                  type="checkbox"
                  className="mt-1 size-5 shrink-0 accent-action"
                  checked={checked}
                  onChange={() => toggleStep(s.id)}
                />
                <div>
                  <label htmlFor={`step-${s.id}`} className={`text-lg font-bold ${checked ? "text-muted line-through" : ""}`}>
                    {text(s.title)}
                  </label>
                  <p className="mt-1 max-w-[65ch] text-muted">{text(s.text)}</p>
                  {s.link?.module && (
                    <Link href={`/module?id=${encodeURIComponent(s.link.module)}`} className="link mt-2 inline-block text-[0.9375rem]">
                      {text(s.link.label)}
                    </Link>
                  )}
                  {s.link?.url && (
                    <a href={s.link.url} className="link mt-2 inline-block text-[0.9375rem]">
                      {text(s.link.label)}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
