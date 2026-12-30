export const formatGrade = (value: number, digits = 1) =>
  value.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatPercent = (share: number, digits = 0) =>
  `${(share * 100).toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`;

/** When the lectures run, in words. */
export const termLabel = (term: string | null) =>
  term === "beide" ? "jedes Semester" : term === "WiSe" ? "Wintersemester" : term === "SoSe" ? "Sommersemester" : "nicht festgelegt";
