"use client";

import Link from "next/link";
import { toggleStep, useApp } from "@/lib/store";

type Step = { id: string; title: string; text: string; link?: { href: string; label: string } };

const STEPS: Step[] = [
  {
    id: "o-woche",
    title: "Zur O-Woche anmelden",
    text: "Die Fachschaft WiWi organisiert die Woche vor Vorlesungsbeginn. Die Anmeldung öffnet ein paar Wochen vorher auf ihrer Website. Teilnehmen ist freiwillig, lohnt sich aber.",
    link: { href: "https://fachschaft-wiwi.ms/veranstaltungen/o-woche/faq/", label: "Fragen und Antworten der Fachschaft" },
  },
  {
    id: "beitrag",
    title: "Semesterbeitrag überweisen",
    text: "Erst nach der Zahlung kommen die Zugangsdaten für das SelfService-Portal per Post. Plane ein paar Tage ein.",
  },
  {
    id: "portal",
    title: "SelfService-Portal einrichten",
    text: "Dort lädst du das Semesterticket und die Studienbescheinigung herunter. Nach dem Foto-Upload wird dein Studierendenausweis verschickt, der auch als Mensakarte dient.",
  },
  {
    id: "vorkurs",
    title: "Über den Mathe-Vorkurs entscheiden",
    text: "Er ist freiwillig und braucht eine eigene Anmeldung. Wie Analysis bisher ausgefallen ist, zeigt die Statistik.",
    link: { href: "/module/QM1", label: "Notenverteilung in Analysis ansehen" },
  },
  {
    id: "stundenplan",
    title: "Stundenplan abholen",
    text: "Im Bachelor erstellt die Fachschaft den ersten Stundenplan und verteilt ihn in der O-Woche. Ab dem zweiten Semester planst du selbst.",
    link: { href: "/plan", label: "Semesterplan öffnen" },
  },
  {
    id: "pruefungen",
    title: "Prüfungen anmelden",
    text: "Eine Vorlesung zu besuchen reicht nicht, jede Klausur braucht eine eigene Anmeldung.",
    link: { href: "/termine", label: "Anmeldefristen ansehen" },
  },
  {
    id: "wohnen",
    title: "Wohnung suchen",
    text: "Fang früh an. Wohnheimplätze vergibt das Studierendenwerk mit langen Wartezeiten, daneben helfen das Wohnportal des AStA und WG-Gesucht.",
  },
  {
    id: "vernetzen",
    title: "Leute kennenlernen",
    text: "Den Link zur WhatsApp-Community der Erstis bekommst du mit der Bestätigung zur O-Woche. Unter 18 kannst du alles mitmachen außer den Partys.",
  },
];

export function Guide() {
  const { checklist } = useApp();
  const done = STEPS.filter((s) => checklist.includes(s.id)).length;
  return (
    <div className="max-w-3xl">
      <p className="mb-3 font-semibold" aria-live="polite">
        {done} von {STEPS.length} erledigt
      </p>
      <ul className="panel divide-y divide-line">
        {STEPS.map((s) => {
          const checked = checklist.includes(s.id);
          return (
            <li key={s.id} className="flex gap-4 p-5">
              <input
                id={s.id}
                type="checkbox"
                className="mt-1 size-5 shrink-0 accent-action"
                checked={checked}
                onChange={() => toggleStep(s.id)}
              />
              <div>
                <label htmlFor={s.id} className={`text-lg font-bold ${checked ? "text-muted line-through" : ""}`}>
                  {s.title}
                </label>
                <p className="mt-1 max-w-[65ch] text-muted">{s.text}</p>
                {s.link &&
                  (s.link.href.startsWith("/") ? (
                    <Link href={s.link.href} className="link mt-2 inline-block text-[0.9375rem]">
                      {s.link.label}
                    </Link>
                  ) : (
                    <a href={s.link.href} className="link mt-2 inline-block text-[0.9375rem]">
                      {s.link.label}
                    </a>
                  ))}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
