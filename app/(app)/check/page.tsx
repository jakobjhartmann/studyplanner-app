"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Findings } from "@/components/Findings";
import { PageTitle } from "@/components/Shell";
import { audit } from "@/lib/domain/audit";
import { compareSemesters } from "@/lib/domain/semester";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

export default function DegreeCheckPage() {
  const { pack, plan } = useApp();
  const { t, text, title, about, grade, day } = useI18n();
  const result = useMemo(() => audit(pack, plan), [pack, plan]);
  const widest = Math.max(...pack.areas.map((a) => a.credits));
  const placed = [...plan.semesters]
    .sort((a, b) => compareSemesters(a.id, b.id))
    .flatMap((s) => s.entries.map((e) => ({ ...e, semester: s.id, module: pack.module(e.moduleId) })))
    .filter((e) => e.status !== "failed");
  const taken = new Set(placed.map((e) => e.moduleId));
  const { limits, regulation, degree, retrieved } = about(pack.data);

  return (
    <>
      <PageTitle title={t.check.title}>{t.check.lead(result.earned - result.pending, result.pending, result.areas.reduce((n, a) => n + a.planned, 0), pack.total)}</PageTitle>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-9">
          {result.areas.map((a) => {
            const listed = pack.modules.filter((m) => m.area === a.id && !pack.isOwn(m.id));
            // If the area has exactly the credits it requires, every module in it is compulsory. Unless the
            // student has filled it with something else, as with key skills.
            const free = placed.some((e) => e.module.area === a.id && pack.isOwn(e.moduleId));
            const compulsory = !free && Math.abs(listed.reduce((n, m) => n + m.credits, 0) - a.required) < 0.01;
            const left = a.missing > 0 ? listed.filter((m) => !taken.has(m.id)) : [];
            const share = (n: number) => `${(Math.min(n, a.required) / a.required) * 100}%`;
            return (
              <section key={a.id} data-tone={pack.tone(a.id)} aria-labelledby={`area-${a.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 id={`area-${a.id}`} className="text-lg font-bold">
                    {text(pack.area(a.id).name)}
                  </h2>
                  <p className={a.missing ? "font-semibold" : "text-muted"}>
                    {a.missing ? t.check.missing(a.missing, a.required) : t.check.covered(a.required)}
                  </p>
                </div>
                <div
                  className="mt-2 flex h-7 min-w-2 gap-[2px] overflow-hidden rounded-[3px] bg-white ring-1 ring-line"
                  style={{ width: `${(a.required / widest) * 100}%` }}
                  role="img"
                  aria-label={t.check.bar(a.earned, a.planned, a.missing)}
                >
                  {a.earned > 0 && <span className="fill" style={{ width: share(a.earned) }} />}
                  {a.planned > 0 && <span className="tint" style={{ width: share(a.planned) }} />}
                </div>
                <ul className="mt-3 grid gap-x-8 text-[0.9375rem] sm:grid-cols-2">
                  {placed
                    .filter((e) => e.module.area === a.id)
                    .map((e) => (
                      <li key={e.id} className="flex justify-between gap-3 border-b border-line py-1.5">
                        <Link href={`/module?id=${encodeURIComponent(e.moduleId)}`} className="min-w-0 break-words hover:underline">
                          {title(e.module)}
                        </Link>
                        <span className="shrink-0 text-muted">
                          {e.status === "planned" ? t.check.planned(t.semester(e.semester)) : e.pending ? t.check.pending : t.check.passed(e.grade ? grade(e.grade) : null)}
                        </span>
                      </li>
                    ))}
                </ul>
                {left.length > 0 && compulsory && (
                  <div className="mt-3 text-[0.9375rem]">
                    <h3 className="font-semibold">{t.check.left}</h3>
                    <ul className="mt-1 grid gap-x-8 sm:grid-cols-2">
                      {left.map((m) => (
                        <li key={m.id} className="flex justify-between gap-3 border-b border-dashed border-edge py-1.5">
                          <Link href={`/module?id=${encodeURIComponent(m.id)}`} className="min-w-0 break-words hover:underline">
                            {title(m)}
                          </Link>
                          <span className="shrink-0 text-muted">{t.credits(m.credits)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {left.length > 0 && !compulsory && (
                  <p className="mt-3 text-[0.9375rem] text-muted">
                    {t.check.choice(left.length)}{" "}
                    <Link href={`/modules?area=${encodeURIComponent(a.id)}`} className="link">
                      {t.check.choose}
                    </Link>
                  </p>
                )}
              </section>
            );
          })}
        </div>
        <aside className="grid gap-4 lg:sticky lg:top-6">
          <Findings audit={result} standalone />
          <Link href="/plan" className="btn btn-primary">
            {t.check.edit}
          </Link>
          <div className="text-sm text-muted">
            <p>{t.check.basis(`${degree}, ${regulation}`, day(retrieved))}</p>
            {limits && limits.length > 0 && (
              <details id="limits" className="mt-3 scroll-mt-6" open>
                <summary className="font-semibold text-ink">{t.check.limits(limits.length)}</summary>
                <ul className="mt-2 grid list-disc gap-1.5 pl-4">
                  {limits.map((l) => (
                    <li key={text(l)}>{text(l)}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
