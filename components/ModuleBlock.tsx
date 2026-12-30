"use client";

import { AlertTriangle, Check, Hourglass } from "lucide-react";
import type { CSSProperties } from "react";
import { titleOf, type Pack } from "@/lib/domain/pack";
import type { EntryStatus, Lang } from "@/lib/domain/types";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/store";

type Props = { moduleId: string; status: EntryStatus; grade?: number; pending?: true; flagged?: boolean; selected?: boolean };

const CLAMP = ["line-clamp-1", "line-clamp-1", "line-clamp-2", "line-clamp-3"];
/** Lines of text that fit into a block of this height. */
const lines = (credits: number) => (credits < 3 ? 1 : credits < 5 ? 2 : 3);

/** Attributes that give an element the look and the height of a module. */
export function blockProps(pack: Pack, lang: Lang, { moduleId, status, flagged, selected }: Props) {
  const m = pack.module(moduleId);
  return {
    className: "module w-full select-none",
    "data-tone": pack.tone(m.area),
    "data-module": m.id,
    "data-status": status,
    "data-compact": m.credits < 2.5 ? "tiny" : m.credits < 5 ? true : undefined,
    "data-flag": flagged || undefined,
    "data-selected": selected || undefined,
    title: titleOf(lang, m),
    style: { "--credits": m.credits } as CSSProperties,
  };
}

export function BlockContent({ moduleId, status, grade, pending, flagged }: Props) {
  const { pack } = useApp();
  const { t, text, title, titleLang, number, grade: formatGrade } = useI18n();
  const m = pack.module(moduleId);
  if (status === "failed") {
    return (
      <>
        <span className="truncate font-semibold">{title(m)}</span>
        <span className="shrink-0">{formatGrade(pack.gradeSteps.at(-1)!)}</span>
        <span className="sr-only">, {t.plan.failed}</span>
      </>
    );
  }
  const small = m.credits < 5;
  return (
    <>
      <span
        className={`${CLAMP[lines(m.credits)]} ${m.credits < 2.5 ? "" : "self-start"} font-semibold break-words hyphens-auto`}
        lang={titleLang(m)}
      >
        {title(m)}
        <span className="sr-only">, {text(pack.area(m.area).name)}</span>
      </span>
      <span className={`flex shrink-0 ${small ? "flex-row-reverse items-start gap-1.5" : "flex-col items-end gap-1"}`}>
        <span aria-label={t.credits(m.credits)}>{number(m.credits)}</span>
        {status === "passed" && (
          <span className="flex items-center gap-0.5 font-semibold">
            {grade ? formatGrade(grade) : pending ? null : <Check size={14} strokeWidth={3} aria-label={t.plan.passed} />}
          </span>
        )}
        {pending && <Hourglass size={13} strokeWidth={2.5} aria-label={t.plan.pending} />}
        {flagged && <AlertTriangle size={15} strokeWidth={2.5} className="text-alert" aria-label={t.plan.hint} />}
      </span>
    </>
  );
}
