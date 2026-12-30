"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BeginPlan } from "@/components/BeginPlan";
import { DegreeChoice } from "@/components/DegreeChoice";
import { PlanPreview } from "@/components/PlanPreview";
import { Ready, usePageTitle } from "@/components/Ready";
import { LanguageSwitch, Logo } from "@/components/Shell";
import { TranscriptImport } from "@/components/TranscriptImport";
import { useI18n } from "@/lib/i18n";
import { REPO_URL } from "@/lib/site";
import { deletePlan, openExample, openOwnPlan, useApp } from "@/lib/store";

/** The way in: choose a degree, upload the transcript, and the plan is there. */
export default function Home() {
  const router = useRouter();
  const { pack, packKey, demo, hasPlan, ready } = useApp();
  const { t, about } = useI18n();
  const [chosen, setChosen] = useState(false);
  usePageTitle("");
  const started = hasPlan;
  // This page is about the student's own studies, even if they have just been looking at the example.
  // Only on arrival, because the way to the example starts here too.
  useEffect(() => {
    if (ready && demo && hasPlan) void openOwnPlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  const toPlan = () => {
    // Otherwise the plan opens a little scrolled down.
    window.scrollTo(0, 0);
    router.push("/plan");
  };

  return (
    <>
      <Ready />
      <header className="mx-auto flex max-w-[84rem] items-center justify-between gap-4 px-4 py-5 md:px-8">
        <Logo />
        <LanguageSwitch />
      </header>
      <main className="mx-auto grid max-w-[84rem] items-start gap-x-16 gap-y-12 px-4 pt-6 pb-16 md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:pt-12">
        <div className="lg:sticky lg:top-10">
          <h1 className="max-w-[16ch] text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.03] font-bold tracking-[-0.03em]">{t.home.title}</h1>
          <p className="mt-4 max-w-[52ch] text-lg text-muted">{t.home.lead}</p>
          {started && (
            <Link href="/overview" className="btn btn-primary mt-6">
              {t.home.resume}
            </Link>
          )}
          <PlanPreview />
          <button
            type="button"
            className="link mt-5"
            data-testid="example"
            onClick={async () => {
              await openExample();
              toPlan();
            }}
          >
            {t.home.example("Lena")}
          </button>
          <p className="mt-1 text-[0.9375rem] text-muted">{t.home.exampleHint}</p>
        </div>

        <ol className="grid gap-10">
          <Step n={1} id="degree" title={t.home.degree}>
            <DegreeChoice chosen={chosen || started} onChosen={() => setChosen(true)} />
          </Step>
          <Step n={2} id="progress" title={t.home.progress}>
            {chosen || started ? (
              <div className="grid gap-6" key={packKey}>
                <p className="-mt-2 font-semibold">{t.home.progressFor(`${about(pack.data).degree}, ${about(pack.data).university}`)}</p>
                <div className="panel p-5">
                  <TranscriptImport onDone={toPlan} />
                </div>
                <details>
                  <summary className="font-semibold text-action">{t.home.byHand}</summary>
                  <div className="mt-4">
                    <BeginPlan onDone={toPlan} />
                  </div>
                </details>
                {started && (
                  <button type="button" className="link justify-self-start text-[0.9375rem]" onClick={() => window.confirm(t.begin.removeConfirm) && deletePlan()}>
                    {t.begin.remove}
                  </button>
                )}
              </div>
            ) : (
              <p className="text-muted">{t.home.chooseFirst}</p>
            )}
          </Step>
        </ol>
      </main>
      <footer className="mx-auto max-w-[84rem] px-4 pb-10 text-[0.9375rem] text-muted md:px-8">
        <p className="border-t border-line pt-5">
          {t.home.note}{" "}
          <a href={REPO_URL} className="link">
            {t.home.source}
          </a>
        </p>
      </footer>
    </>
  );
}

function Step({ n, id, title, children }: { n: number; id: string; title: string; children: React.ReactNode }) {
  return (
    <li id={id} className="grid scroll-mt-6 grid-cols-[2.25rem_minmax(0,1fr)] border-t-2 border-ink pt-4">
      <span aria-hidden className="text-2xl leading-tight font-bold">
        {n}
      </span>
      <div>
        <h2 className="mb-4 text-2xl leading-tight font-bold">{title}</h2>
        {children}
      </div>
    </li>
  );
}
