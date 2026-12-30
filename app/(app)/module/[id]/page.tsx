import type { Metadata } from "next";
import Link from "next/link";
import { GradeChart } from "@/components/GradeChart";
import { PlanStatus } from "@/components/PlanStatus";
import { PageTitle } from "@/components/Shell";
import { dependentsOf, getModule, MODULES } from "@/lib/domain/catalog";
import { getArea, gradeWeight } from "@/lib/domain/regulation";
import { statisticsFor } from "@/lib/domain/statistics";
import type { Module } from "@/lib/domain/types";
import { formatPercent, termLabel } from "@/lib/format";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => MODULES.map((m) => ({ id: m.id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getModule((await params).id).name };
}

function ModuleLinks({ title, modules, empty }: { title: string; modules: Module[]; empty: string }) {
  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      {modules.length === 0 && <p className="mt-1 text-muted">{empty}</p>}
      <ul className="mt-1">
        {modules.map((m) => (
          <li key={m.id} data-area={m.area} className="flex items-center gap-2.5 border-b border-line py-2">
            <span aria-hidden className="size-3 shrink-0 rounded-[3px]" style={{ background: "var(--area)" }} />
            <Link href={`/module/${m.id}`} className="hover:underline">
              {m.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default async function ModulePage({ params }: Props) {
  const m = getModule((await params).id);
  const exams = statisticsFor(m.id);
  const facts = [
    ["Bereich", getArea(m.area).name],
    ["Umfang", `${m.ects} ECTS`],
    ["Angebot", termLabel(m.term)],
    ["Anteil an der Endnote", gradeWeight(m) ? formatPercent(gradeWeight(m) / 180, 1) : "unbenotet"],
  ];
  return (
    <>
      <Link href="/module" className="link text-[0.9375rem]">
        Alle Module
      </Link>
      <div className="mt-3" data-area={m.area}>
        <PageTitle title={m.name}>{m.code}</PageTitle>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div>
          {exams.length > 0 ? (
            <GradeChart exams={exams} />
          ) : (
            <div className="panel p-5">
              <h2 className="text-lg font-bold">Keine Prüfungsstatistik</h2>
              <p className="mt-1 text-muted">Zu diesem Modul hat der Fachbereich unter diesem Namen keine Notenverteilung veröffentlicht.</p>
            </div>
          )}
        </div>
        <div className="grid gap-8">
          <dl>
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-2">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <PlanStatus moduleId={m.id} />
          <ModuleLinks
            title={m.requires?.strength === "vorausgesetzt" ? "Setzt voraus" : "Vorher empfohlen"}
            modules={(m.requires?.modules ?? []).map(getModule)}
            empty="Das Handbuch nennt keine Module."
          />
          <ModuleLinks title="Hilft dir später bei" modules={dependentsOf(m.id)} empty="Kein anderes Modul baut darauf auf." />
        </div>
      </div>
    </>
  );
}
