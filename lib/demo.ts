/**
 * The demo student. Lena is fictional, her modules are real.
 *
 * The clock is frozen inside the registration period for winter exams, so the demo tells the same
 * story today and in two years.
 */
import type { Entry, Plan } from "./domain/types";

export const DEMO_TODAY = "2026-11-02";
export const DEMO_STUDENT = { name: "Lena", program: "BWL, Uni Münster", regulation: "PO 2022" };

const passed = (moduleId: string, grade?: number): Entry => ({ id: moduleId, moduleId, status: "bestanden", grade });
const planned = (moduleId: string): Entry => ({ id: moduleId, moduleId, status: "geplant" });

export function demoPlan(): Plan {
  return {
    current: "2026-2",
    semesters: [
      { id: "2025-2", entries: [passed("BWL1", 2), passed("VWL1", 2.3), passed("QM1", 2.7), passed("SK-ETHIK", 1.7)] },
      {
        id: "2026-1",
        entries: [
          passed("BWL2", 2.3),
          passed("BWL3", 1.7),
          passed("R1", 2),
          passed("SK-1"),
          passed("SK-2"),
          { id: "QM2-1#1", moduleId: "QM2-1", status: "nicht_bestanden" },
        ],
      },
      { id: "2026-2", entries: ["BWL4", "BWL5", "VWL2", "QM2-2", "TRB8"].map(planned) },
      { id: "2027-1", entries: ["BWL7", "BWL8", "BWL9", "BWL10"].map(planned) },
      { id: "2027-2", entries: ["BWL6", "TRB1", "TRB4", "TRB14", "TRB15"].map(planned) },
      { id: "2028-1", entries: ["BA", "TRB3", "TRB36", "TRB37"].map(planned) },
    ],
  };
}
