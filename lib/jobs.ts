"use client";

/** The browser's side of lib/server/jobs.ts: start, follow and cancel. */
import { useCallback, useEffect, useState } from "react";
import type { JobState } from "./server/jobs";

const HEADERS = { "x-studyplanner": "1" };
const INTERVAL = 2000;

export type Progress = JobState | { state: "failed"; reason: string; detail?: string };

const keyOf = (name: string) => `studyplanner:job:${name}`;
/** Is there a job from an earlier visit? */
export const hasJob = (name: string): boolean => localStorage.getItem(keyOf(name)) !== null;

/** Null until the server has answered. */
export function useHasClaude(): boolean | null {
  const [has, setHas] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/assistant", { headers: HEADERS })
      .then((r) => r.json())
      .then((r) => setHas(r.claude === true))
      .catch(() => setHas(false));
  }, []);
  return has;
}

/** Follows one job. Its id is kept, so leaving the page or reloading it does not lose the result. */
export function useJob(name: string) {
  const key = keyOf(name);
  const [id, setId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);

  useEffect(() => {
    // Only known in the browser, so it cannot be the initial state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setId(localStorage.getItem(key));
  }, [key]);

  useEffect(() => {
    if (!id) return;
    let timer: ReturnType<typeof setTimeout>;
    let over = false;
    const ask = async () => {
      let next: Progress | null = null;
      try {
        const response = await fetch(`/api/jobs/${id}`, { headers: HEADERS });
        next = response.ok ? await response.json() : { state: "failed", reason: "lost" };
      } catch {
        // The server is restarting or the computer was asleep. Ask again.
      }
      if (over) return;
      if (next) setProgress(next);
      if (!next || next.state === "running") timer = setTimeout(ask, INTERVAL);
    };
    void ask();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, [id]);

  const start = useCallback(
    async (form: FormData) => {
      setProgress({ state: "running", startedAt: Date.now(), stage: "extract", pages: 0 });
      const answer = await fetch("/api/jobs", { method: "POST", headers: HEADERS, body: form })
        .then((r) => r.json())
        .catch(() => ({ error: "lost" }));
      if (!answer.id) return setProgress({ state: "failed", reason: answer.error });
      localStorage.setItem(key, answer.id);
      setId(answer.id);
    },
    [key],
  );

  const clear = useCallback(() => {
    localStorage.removeItem(key);
    setId(null);
    setProgress(null);
  }, [key]);

  const cancel = useCallback(() => {
    if (id) void fetch(`/api/jobs/${id}`, { method: "DELETE", headers: HEADERS });
  }, [id]);

  return { progress, start, cancel, clear };
}
