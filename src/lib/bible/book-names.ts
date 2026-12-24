import type { Language } from "@/components/LanguageProvider";

const names: Record<Language, readonly string[]> = {
  en: ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy"],
  es: ["Génesis", "Éxodo", "Levítico", "Números", "Deuteronomio"],
  fr: ["Genèse", "Exode", "Lévitique", "Nombres", "Deutéronome"],
};

export function bibleBookName(book: string, language: Language) {
  const english = names.en.indexOf(book);
  return english < 0 ? book : names[language][english];
}
