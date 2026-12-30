"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Planner } from "@/components/Planner";
import { Ready, usePageTitle } from "@/components/Ready";
import { LanguageSwitch, Logo } from "@/components/Shell";
import { audit } from "@/lib/domain/audit";
import { useI18n } from "@/lib/i18n";
import { REPO_URL } from "@/lib/site";
import { useApp } from "@/lib/store";

export default function Home() {
  const { pack, plan, demo } = useApp();
  const { t } = useI18n();
  usePageTitle("");
  const failed = useMemo(() => audit(pack, plan).openRetakes[0], [pack, plan]);
  // Keep the story on screen after the retake has been planned.
  const story = failed ?? plan.semesters.flatMap((s) => s.entries).find((e) => e.status === "failed")?.moduleId;

  return (
    <>
      <Ready />
      <header className="mx-auto flex max-w-[110rem] items-center justify-between gap-4 px-4 py-5 md:px-8">
        <Logo compact />
        <div className="flex items-center gap-3">
          <LanguageSwitch />
          <Link href="/overview" className="btn btn-primary whitespace-nowrap max-sm:px-3">
            {t.home.open}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-[110rem] px-4 md:px-8">
        <div className="flex flex-wrap items-baseline gap-x-10 gap-y-3 pt-4 pb-5">
          <h1 className="text-[clamp(2.25rem,4vw,3.25rem)] leading-none font-bold tracking-[-0.03em]">{t.home.title}</h1>
          <p className="max-w-[60ch] text-lg text-muted">
            {demo && story ? t.home.demoLead(pack.data.demo!.name, pack.module(story).name) : t.home.ownLead(pack.data.short)}{" "}
            <Link href="/programs#add" className="link">
              {t.home.anyAction}
            </Link>
          </p>
        </div>
        <Planner catalog={!demo} />

        <section className="mt-20 grid gap-x-12 gap-y-6 border-t-2 border-ink pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" aria-labelledby="any">
          <div>
            <h2 id="any" className="max-w-[20ch] text-3xl leading-tight font-bold">
              {t.home.anyTitle}
            </h2>
            <p className="mt-3 max-w-[52ch] text-muted">{t.home.anyText}</p>
            <Link href="/programs" className="btn btn-primary mt-5">
              {t.home.anyAction}
            </Link>
          </div>
          <ol className="divide-y divide-line">
            {t.steps.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-y-1 py-3 sm:grid-cols-[1.5rem_12.5rem_minmax(0,1fr)] sm:gap-x-3">
                <span className="font-bold">{i + 1}</span>
                <h3 className="font-bold">{title}</h3>
                <p className="col-start-2 text-muted sm:col-start-3">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-x-12 gap-y-6 border-t-2 border-ink pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]" aria-labelledby="rules">
          <h2 id="rules" className="max-w-[20ch] text-3xl leading-tight font-bold">
            {t.home.rulesTitle}
          </h2>
          <dl className="divide-y divide-line">
            {t.home.rules.map(([title, text]) => (
              <div key={title} className="grid gap-y-1 py-3 sm:grid-cols-[14.75rem_minmax(0,1fr)]">
                <dt className="font-bold">{title}</dt>
                <dd className="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
      <footer className="mx-auto mt-16 max-w-[110rem] px-4 pb-12 text-[0.9375rem] text-muted md:px-8">
        <p className="max-w-[80ch] border-t border-line pt-6">{t.home.note(pack.modules.length, pack.data.short)}</p>
        {REPO_URL && (
          <a href={REPO_URL} className="link mt-3 inline-block">
            {t.home.source}
          </a>
        )}
      </footer>
    </>
  );
}
