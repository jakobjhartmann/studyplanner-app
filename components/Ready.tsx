"use client";

import { useEffect } from "react";
import { useApp } from "@/lib/store";

/** Shows the page once saved plan and language are in place, and keeps <html lang> right. */
export function Ready() {
  const { ready, lang } = useApp();
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    document.documentElement.classList.remove("pending");
  }, [ready, lang]);
  return null;
}

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | StudyPlanner` : "StudyPlanner";
  }, [title]);
}
