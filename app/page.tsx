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
        <div className="grid items-end gap-x-10 gap-y-5 pt-4 pb-4 lg:grid-cols-[auto_minmax(0,1fr)]">
          <h1 className="max-w-[18ch] text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.02] font-bold tracking-[-0.03em]">{t.home.title}</h1>
          <p className="max-w-[56ch] pb-1.5 text-lg text-muted">
            {demo && story ? t.home.demoLead(pack.data.demo!.name, pack.module(story).name) : t.home.ownLead(pack.data.short)}
          </p>
        </div>
        <Planner catalog={!demo} />

        <section className="mt-20 rounded-xl bg-ink p-6 text-white md:p-10" aria-labelledby="any">
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div>
              <h2 id="any" className="max-w-[16ch] text-4xl leading-tight font-bold">
                {t.home.anyTitle}
              </h2>
              <p className="mt-4 max-w-[52ch] text-[#c6d0e0]">{t.home.anyText}</p>
              <Link href="/programs" className="btn mt-6 border-white bg-white">
                {t.home.anyAction}
              </Link>
            </div>
            <ol className="grid gap-6 sm:grid-cols-3">
              {t.steps.map(([title, text], i) => (
                <li key={title} className="border-t-4 border-tone-2 pt-4">
                  <p className="text-3xl font-bold text-tone-2">{i + 1}</p>
                  <h3 className="mt-2 text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-[#c6d0e0]">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mt-16" aria-labelledby="rules">
          <h2 id="rules" className="max-w-[24ch] text-3xl font-bold">
            {t.home.rulesTitle}
          </h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {t.home.rules.map(([title, text]) => (
              <div key={title}>
                <dt className="text-lg font-bold">{title}</dt>
                <dd className="mt-1.5 text-muted">{text}</dd>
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
