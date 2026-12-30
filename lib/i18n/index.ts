"use client";

import type { Lang, Text } from "../domain/types";
import { useApp } from "../store";
import { de } from "./de";
import { en } from "./en";

const dictionaries = { de, en };

function build(lang: Lang) {
  const t = dictionaries[lang];
  const fixed = (value: number, digits: number) =>
    value.toLocaleString(t.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const dayFormat = new Intl.DateTimeFormat(t.locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return {
    lang,
    t,
    /** Picks the right version of a text from a pack. */
    text: (value: Text) => (typeof value === "string" ? value : value[lang]).replaceAll("§ ", "§\u00a0"),
    number: (value: number) => value.toLocaleString(t.locale),
    grade: (value: number, digits = 1) => fixed(value, digits),
    percent: (share: number, digits = 0) => `${fixed(share * 100, digits)}${t.percentSpace}%`,
    day: (iso: string) => dayFormat.format(Date.parse(`${iso}T00:00:00Z`)).replaceAll(" ", "\u00a0"),
  };
}

const built = { de: build("de"), en: build("en") };
export type I18n = ReturnType<typeof build>;

export const i18n = (lang: Lang): I18n => built[lang];
export const useI18n = (): I18n => built[useApp().lang];
