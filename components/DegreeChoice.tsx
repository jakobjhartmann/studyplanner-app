"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { hasJob } from "@/lib/jobs";
import type { SemesterId } from "@/lib/domain/types";
import { removeOwnPack, switchPack, useApp, useOwnPacks } from "@/lib/store";
import { PACKS } from "@/packs/registry";
import { AddDegree } from "./AddDegree";

/** Picks a degree, or adds the student's own. */
export function DegreeChoice({ chosen, onChosen }: { chosen: boolean; onChosen: () => void }) {
  const { packKey } = useApp();
  const { t, about } = useI18n();
  const own = useOwnPacks();
  const [adding, setAdding] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  // A handbook may still be in the works from before a reload.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setAdding(hasJob("pack")), []);
  const added = useCallback(
    (text: string) => {
      setAdding(false);
      setSummary(text);
      onChosen();
    },
    [onChosen],
  );
  const items = [...own.map((p) => ({ ...p, own: true })), ...PACKS.map((p) => ({ ...p, key: p.id, own: false }))];
  return (
    <div className="grid gap-4">
      <ul className="divide-y divide-line border-y border-line">
        {items.map((p) => {
          const active = chosen && p.key === packKey;
          return (
            <li key={p.key} data-pack={p.key} className="flex items-center gap-3 py-1">
              <button
                type="button"
                aria-pressed={active}
                className="flex min-w-0 flex-1 items-center gap-3 py-2 text-left"
                onClick={async () => {
                  setSummary(null);
                  if (p.key !== packKey) await switchPack(p.key);
                  onChosen();
                }}
              >
                <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${active ? "border-action bg-action text-white" : "border-edge"}`}>
                  {active && <Check size={13} strokeWidth={3.5} />}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{about(p).degree}</span>
                  <span className="block text-[0.9375rem] text-muted">{about(p).university}</span>
                  {p.regulation && (
                    <span className="block text-[0.9375rem] text-muted">
                      {[about(p).regulation, t.programs.startedFrom(p.validFor?.from as SemesterId, p.validFor?.until as SemesterId)].filter(Boolean).join(", ")}
                    </span>
                  )}
                </span>
              </button>
              {p.own && (
                <button
                  type="button"
                  className="text-[0.9375rem] font-semibold text-alert hover:underline"
                  onClick={() => window.confirm(t.programs.removeConfirm(about(p).degree)) && void removeOwnPack(p.key)}
                >
                  {t.programs.remove}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {packKey.startsWith("own/") && !adding && <PackSummary summary={summary} />}
      {adding ? (
        <div className="panel p-5">
          <AddDegree onAdded={added} />
          <button type="button" className="link mt-4 text-[0.9375rem]" onClick={() => setAdding(false)}>
            {t.programs.close}
          </button>
        </div>
      ) : (
        <button type="button" className="btn justify-self-start" onClick={() => setAdding(true)} data-testid="add">
          {t.programs.missing}
        </button>
      )}
    </div>
  );
}

/** What was read from the documents, short enough to be compared with the handbook. */
function PackSummary({ summary }: { summary: string | null }) {
  const { pack } = useApp();
  const { t, text, title, quote } = useI18n();
  const binding = pack.modules.flatMap((m) => [
    ...(m.requires?.type === "required" ? [{ key: m.id, name: title(m), quote: quote(m.requires)?.text, page: m.requires.page }] : []),
    ...(m.minCredits ? [{ key: `${m.id}-credits`, name: `${title(m)}: ${t.module.minCredits(m.minCredits.credits)}`, quote: quote(m.minCredits)?.text, page: m.minCredits.page }] : []),
  ]);
  return (
    <div className="panel p-5 text-[0.9375rem]" data-testid="pack-summary">
      <h3 className="text-lg font-bold">{t.programs.result(pack.modules.filter((m) => !pack.isOwn(m.id)).length)}</h3>
      <p className="mt-1 text-muted">{t.programs.compare}</p>
      <ul className="mt-3">
        {pack.areas.map((a) => (
          <li key={a.id} data-tone={pack.tone(a.id)} className="flex items-center gap-2.5 border-b border-line py-1.5">
            <span aria-hidden className="swatch" />
            <span className="min-w-0 flex-1">{text(a.name)}</span>
            <span className="font-semibold">{t.credits(a.credits)}</span>
          </li>
        ))}
      </ul>
      <h4 className="mt-4 font-semibold">{binding.length ? t.programs.binding : t.programs.noBinding}</h4>
      <ul className="mt-1 grid max-h-56 gap-2 overflow-y-auto">
        {binding.map((m) => (
          <li key={m.key}>
            {m.name}
            {m.quote && (
              <span className="block text-muted">
                {t.module.quote(m.quote)} {m.page && `(${t.programs.from(m.page)})`}
              </span>
            )}
          </li>
        ))}
      </ul>
      {summary && <p className="mt-4 border-t border-line pt-3 whitespace-pre-line">{summary}</p>}
    </div>
  );
}
