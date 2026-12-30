import Link from "next/link";
import { Planner } from "@/components/Planner";
import { Logo } from "@/components/Shell";
import { MODULES } from "@/lib/domain/catalog";

const RULES = [
  {
    title: "Reihenfolge",
    text: "Baut ein Modul auf einem anderen auf, sagt dir der Plan, wenn die Reihenfolge nicht stimmt.",
  },
  {
    title: "Belastung",
    text: "Der Regelplan sieht 30 ECTS pro Semester vor. Alles darüber ragt sichtbar über die Linie.",
  },
  {
    title: "Angebot",
    text: "Viele Vorlesungen laufen nur im Winter oder nur im Sommer. Für den Zweitversuch reicht die Klausur.",
  },
  {
    title: "Endnote",
    text: "Gewichtet wie im Modulhandbuch: Die Bachelorarbeit zählt 11,7 Prozent, fast doppelt so viel wie ihre ECTS vermuten lassen.",
  },
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex max-w-[110rem] items-center justify-between px-4 py-5 md:px-8">
        <Logo />
        <Link href="/uebersicht" className="btn btn-primary">
          Demo öffnen
        </Link>
      </header>
      <main className="mx-auto max-w-[110rem] px-4 md:px-8">
        <div className="grid items-end gap-x-10 gap-y-5 pt-4 pb-4 lg:grid-cols-[auto_minmax(0,1fr)]">
          <h1 className="text-[clamp(2.25rem,5vw,3.75rem)] max-w-[18ch] leading-[1.02] font-bold tracking-[-0.03em]">
            Geht dein Studium noch auf?
          </h1>
          <p className="max-w-[56ch] pb-1.5 text-lg text-muted">
            Lena studiert BWL in Münster und ist durch Data Science 1 gefallen. Finde ein Semester für den zweiten
            Versuch. Jedes Modul ist so hoch wie seine ECTS, die Linie liegt bei 30.
          </p>
        </div>
        <Planner catalog={false} />

        <section className="mt-20 border-t-2 border-ink pt-8" aria-labelledby="regeln">
          <h2 id="regeln" className="max-w-[24ch] text-3xl font-bold">
            Was der Plan bei jedem Zug prüft
          </h2>
          <dl className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
            {RULES.map((r) => (
              <div key={r.title}>
                <dt className="text-lg font-bold">{r.title}</dt>
                <dd className="mt-1.5 text-muted">{r.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-20 mb-16 grid gap-6 border-t-2 border-ink pt-8 lg:grid-cols-2" aria-labelledby="daten">
          <h2 id="daten" className="max-w-[24ch] text-3xl font-bold">
            Echte Module, erfundene Studentin
          </h2>
          <div className="max-w-[65ch] text-muted">
            <p>
              Die {MODULES.length} Module stammen aus dem Modulhandbuch BWL der Uni Münster (PO 2022), die Bestehensquoten aus
              den Prüfungsstatistiken von sechs Semestern. Was du änderst, bleibt in deinem Browser.
            </p>
            <p className="mt-3">
              StudyPlanner ist ein privates Projekt und kein Angebot der Universität. Verbindlich ist immer die
              Prüfungsordnung.
            </p>
          </div>
        </section>
      </main>
    </>
  );
}
