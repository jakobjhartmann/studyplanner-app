"use client";

import { CalendarPlus } from "lucide-react";
import { Empty, PageTitle } from "@/components/Shell";
import { daysBetween, icsFor, phaseOf } from "@/lib/deadlines";
import type { Deadline } from "@/lib/domain/pack";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

const COLORS: Record<Deadline["kind"], string> = { lectures: "bg-ink/25", registration: "bg-mark", exams: "bg-ink" };

export default function DatesPage() {
  const { pack, today, demo } = useApp();
  const { t, text, about, day } = useI18n();
  const events = [...(pack.data.deadlines ?? [])].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
  if (events.length === 0) {
    return (
      <>
        <PageTitle title={t.dates.title} />
        <Empty title={t.dates.none} text={t.dates.noneText} />
      </>
    );
  }
  const first = events[0].from;
  const last = events.map((d) => d.to).sort().at(-1)!;
  const span = Math.max(1, daysBetween(first, last));
  const at = (iso: string) => (daysBetween(first, iso) / span) * 100;
  const now = at(today);
  const kinds = (Object.keys(COLORS) as Deadline["kind"][]).filter((kind) => events.some((e) => e.kind === kind));
  const linked = pack.data.sources.filter((s) => s.url);

  const download = () => {
    const ics = icsFor(events.map((e) => ({ ...e, title: text(e.title) })), pack.data.retrieved);
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    Object.assign(document.createElement("a"), { href: url, download: `${pack.data.id}.ics` }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageTitle
        title={t.dates.title}
        actions={
          <button type="button" className="btn" onClick={download}>
            <CalendarPlus size={16} aria-hidden /> {t.dates.export}
          </button>
        }
      >
        {t.dates.lead(about(pack.data).short, day(today), demo)}
      </PageTitle>
      <ul className="mb-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {kinds.map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-3 rounded-[1px] ${COLORS[kind]}`} />
            {t.dates.kinds[kind]}
          </li>
        ))}
      </ul>
      <ul className="grid gap-1">
        {events.map((d) => {
          const phase = phaseOf(d, today);
          return (
            <li
              key={d.id}
              className={`grid items-center gap-x-8 gap-y-2 border-b border-line py-4 lg:grid-cols-[25rem_minmax(0,1fr)] ${phase.state === "over" ? "text-muted" : ""}`}
            >
              <div>
                <p className="text-lg font-bold">{text(d.title)}</p>
                <p className="text-[0.9375rem] text-muted">{t.dates.span(day(d.from), day(d.to))}</p>
                <p
                  className={`text-[0.9375rem] font-semibold ${phase.state === "running" && d.kind === "registration" ? "text-action" : "text-muted"}`}
                >
                  {phase.state === "over" ? t.dates.over : phase.state === "running" ? t.dates.running(phase.days) : t.dates.ahead(phase.days)}
                </p>
              </div>
              <div className="relative h-8 rounded-[2px] bg-shade" aria-hidden>
                <span
                  className={`absolute inset-y-0 min-w-1.5 rounded-[2px] ${COLORS[d.kind]} ${phase.state === "over" ? "opacity-30" : ""}`}
                  style={{ left: `${at(d.from)}%`, width: `${at(d.to) - at(d.from)}%` }}
                />
                {now >= 0 && now <= 100 && <span className="absolute -inset-y-2 w-0.5 bg-ink" style={{ left: `${now}%` }} />}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 max-w-[68ch] text-[0.9375rem] text-muted">{t.dates.basis(day(pack.data.retrieved))}</p>
      <ul className="mt-1 text-[0.9375rem]">
        {linked.map((s) => (
          <li key={s.url}>
            <a className="link" href={s.url}>
              {text(s.title)}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
