import type { Metadata } from "next";
import { CalendarExport } from "@/components/CalendarExport";
import { PageTitle } from "@/components/Shell";
import { DEADLINE_SOURCES, DEADLINES, daysBetween, formatDate, phaseOf } from "@/lib/deadlines";
import { DEMO_TODAY } from "@/lib/demo";

export const metadata: Metadata = { title: "Termine" };

const first = DEADLINES.map((d) => d.from).sort()[0];
const last = DEADLINES.map((d) => d.to).sort().at(-1)!;
const span = daysBetween(first, last);
const at = (iso: string) => (daysBetween(first, iso) / span) * 100;

const COLORS: Record<string, string> = { Semester: "bg-ink/25", Anmeldung: "bg-action", Prüfungen: "bg-ink" };

export default function DatesPage() {
  return (
    <>
      <PageTitle title="Termine" actions={<CalendarExport />}>
        Fristen des Prüfungsamts für WiSe 26/27. Die Linie zeigt den Demo-Stand, {formatDate(DEMO_TODAY)}.
      </PageTitle>
      <div className="relative">
        <ul className="grid gap-1">
          {DEADLINES.map((d) => {
            const phase = phaseOf(d, DEMO_TODAY);
            return (
              <li
                key={d.id}
                className={`grid items-center gap-x-8 gap-y-2 border-b border-line py-4 lg:grid-cols-[25rem_minmax(0,1fr)] ${phase.state === "vorbei" ? "text-muted" : ""}`}
              >
                <div>
                  <p className="text-lg font-bold">{d.title}</p>
                  <p className="text-[0.9375rem] text-muted">
                    {formatDate(d.from)} bis {formatDate(d.to)}
                  </p>
                  <p className={`text-[0.9375rem] font-semibold ${phase.state === "laeuft" && d.group === "Anmeldung" ? "text-action" : "text-muted"}`}>
                    {phase.state === "vorbei" ? "vorbei" : phase.state === "laeuft" ? `läuft, noch ${phase.days} Tage` : `in ${phase.days} Tagen`}
                  </p>
                </div>
                <div className="relative h-8 rounded bg-white ring-1 ring-line" aria-hidden>
                  <span
                    className={`absolute inset-y-0 min-w-1.5 rounded ${COLORS[d.group]} ${phase.state === "vorbei" ? "opacity-30" : ""}`}
                    style={{ left: `${at(d.from)}%`, width: `${at(d.to) - at(d.from)}%` }}
                  />
                  <span className="absolute -inset-y-2 w-0.5 bg-ink" style={{ left: `${at(DEMO_TODAY)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="mt-6 max-w-[68ch] text-[0.9375rem] text-muted">
        Klausuren kannst du bis zum Tag vor der Prüfung um 23:59 Uhr abmelden. Stand der Daten: {formatDate(DEADLINE_SOURCES.retrieved)}.
        Verbindlich sind die Seiten vom{" "}
        <a className="link" href={DEADLINE_SOURCES.exams}>
          Prüfungsamt
        </a>{" "}
        und der{" "}
        <a className="link" href={DEADLINE_SOURCES.terms}>
          Universität
        </a>
        .
      </p>
    </>
  );
}
