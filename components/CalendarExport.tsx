"use client";

import { CalendarPlus } from "lucide-react";
import { DEADLINES, icsFor } from "@/lib/deadlines";

export function CalendarExport() {
  const download = () => {
    const url = URL.createObjectURL(new Blob([icsFor(DEADLINES)], { type: "text/calendar" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "studyplanner-termine.ics" });
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <button type="button" className="btn" onClick={download}>
      <CalendarPlus size={16} aria-hidden /> In den Kalender übernehmen
    </button>
  );
}
