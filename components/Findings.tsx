import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Audit } from "@/lib/domain/audit";
import { TOTAL_ECTS } from "@/lib/domain/regulation";
import { semesterLabel } from "@/lib/domain/semester";

export function Findings({ audit }: { audit: Audit }) {
  const missing = TOTAL_ECTS - audit.covered;
  return (
    <section aria-live="polite" aria-label="Prüfung des Plans" className="panel p-4" data-testid="findings">
      {audit.complete && audit.graduation ? (
        <div className="flex gap-3">
          <CheckCircle2 className="mt-0.5 shrink-0 text-action" size={22} aria-hidden />
          <div>
            <h2 className="text-lg leading-snug font-bold">Dein Plan geht auf</h2>
            <p className="mt-1 text-[0.9375rem] text-muted">
              {TOTAL_ECTS} ECTS, Abschluss im {semesterLabel(audit.graduation)}.
            </p>
          </div>
        </div>
      ) : (
        <>
          <h2 className="text-lg leading-snug font-bold">
            {missing > 0 ? `Es fehlen noch ${missing} ECTS` : "Fast geschafft"}
          </h2>
          <ul className="mt-3 grid gap-3">
            {audit.findings.map((f) => (
              <li key={`${f.kind}-${f.title}`} className="flex gap-2.5 text-[0.9375rem]">
                <AlertTriangle className="mt-0.5 shrink-0 text-alert" size={17} strokeWidth={2.4} aria-hidden />
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="mt-0.5 text-muted">{f.detail}</p>
                </div>
              </li>
            ))}
            {audit.findings.length === 0 && (
              <li className="text-[0.9375rem] text-muted">Keine Konflikte. Füge Module hinzu, bis 180 ECTS erreicht sind.</li>
            )}
          </ul>
        </>
      )}
    </section>
  );
}
