"use client";

import { Printer, Undo2 } from "lucide-react";
import { undo, useCanUndo } from "@/lib/store";

export function PlanActions() {
  const canUndo = useCanUndo();
  return (
    <>
      <button type="button" className="btn" onClick={undo} disabled={!canUndo}>
        <Undo2 size={16} aria-hidden /> Rückgängig
      </button>
      <button type="button" className="btn" onClick={() => window.print()}>
        <Printer size={16} aria-hidden /> Drucken
      </button>
    </>
  );
}
