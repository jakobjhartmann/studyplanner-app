"use client";

import type { Lang, Text } from "../domain/types";
import { useApp } from "../store";
import { titleOf } from "../domain/pack";
import { de } from "./de";
import { en } from "./en";

const dictionaries = { de, en };

type Titled = { name: string; nameEn?: string };
type Quoted = { quote?: string; quoteEn?: string };
type About = { university: string; degree: string; short: string; regulation?: string; english?: Partial<Record<"university" | "degree" | "short" | "regulation", string>> };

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
    /** Module names stay as in the handbook, unless it has an English title too. */
    title: (m: Titled) => titleOf(lang, m),
    /** For hyphenation and screen readers. */
    titleLang: (m: Titled) => (lang === "en" && m.nameEn ? "en" : "de"),
    /** The degree and its university, in English where the pack says how. */
    about: <T extends About>(degree: T): T => (lang === "en" ? { ...degree, ...degree.english } : degree),
    quote: ({ quote, quoteEn }: Quoted) => (lang === "en" && quoteEn ? { text: quoteEn, translated: true } : quote ? { text: quote, translated: false } : null),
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
