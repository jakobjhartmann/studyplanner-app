import { AlertTriangle, Check } from "lucide-react";
import type { CSSProperties } from "react";
import { getModule } from "@/lib/domain/catalog";
import { getArea } from "@/lib/domain/regulation";
import type { EntryStatus } from "@/lib/domain/types";
import { formatGrade } from "@/lib/format";

type Props = { moduleId: string; status: EntryStatus; grade?: number; flagged?: boolean; selected?: boolean };

/** Attributes that give an element the look and the height of a module. */
export function blockProps({ moduleId, status, flagged, selected }: Props) {
  const m = getModule(moduleId);
  return {
    className: "module w-full select-none",
    "data-area": m.area,
    "data-status": status,
    "data-compact": m.ects < 6 || undefined,
    "data-flag": flagged || undefined,
    "data-selected": selected || undefined,
    style: { "--ects": m.ects } as CSSProperties,
  };
}

export function BlockContent({ moduleId, status, grade, flagged }: Props) {
  const m = getModule(moduleId);
  if (status === "nicht_bestanden") {
    return (
      <>
        <span className="truncate font-semibold">{m.name}</span>
        <span className="shrink-0">5,0</span>
        <span className="sr-only">, nicht bestanden</span>
      </>
    );
  }
  return (
    <>
      <span className={`${m.ects < 6 ? "line-clamp-2" : "line-clamp-3"} self-start font-semibold break-words hyphens-auto`} lang="de">
        {m.name}
        <span className="sr-only">, {getArea(m.area).name}</span>
      </span>
      <span className={`flex shrink-0 ${m.ects < 6 ? "flex-row-reverse items-start gap-1.5" : "flex-col items-end gap-1"}`}>
        <span aria-label={`${m.ects} ECTS`}>{m.ects}</span>
        {status === "bestanden" && (
          <span className="flex items-center gap-0.5 font-semibold">
            {grade ? formatGrade(grade) : <Check size={14} strokeWidth={3} aria-label="bestanden" />}
          </span>
        )}
        {flagged && <AlertTriangle size={15} strokeWidth={2.5} className="text-alert" aria-label="Hinweis" />}
      </span>
    </>
  );
}
