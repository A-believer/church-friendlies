"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";

export type Language = "en" | "es" | "fr";
const STORAGE_KEY = "churchfriendlies.language";
const dictionaryLoaders = {
  es: () => import("@/locales/es/dictionary.json").then(module => module.default as Record<string, string>),
  fr: () => import("@/locales/fr/dictionary.json").then(module => module.default as Record<string, string>),
};
const originalTextNodes = new WeakMap<object, { source: string; output: string }>();
const originalAttributes = new WeakMap<Element, Map<string, { source: string; output: string }>>();
type T = (value: string) => string;
type ContextValue = { language: Language; ready: boolean; setLanguage: (language: Language) => void; t: T };
const LanguageContext = createContext<ContextValue>({ language: "en", ready: false, setLanguage: () => {}, t: value => value });
const TEXT_PROPS = ["title", "placeholder", "aria-label", "aria-description", "aria-roledescription", "aria-valuetext", "alt"] as const;

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  const [savedLanguage, setSavedLanguage] = useState<Language>("en");
  const [storageReady, setStorageReady] = useState(false);
  const [loadedLanguage, setLoadedLanguage] = useState<Language>("en");
  const [dictionary, setDictionary] = useState<Record<string, string>>({});
  useEffect(() => {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "es" || value === "fr" || value === "en") setSavedLanguage(value);
    setStorageReady(true);
  }, []);
  const language: Language = admin ? "en" : savedLanguage;
  useEffect(() => {
    let active = true;
    if (language === "en") {
      setDictionary({});
      setLoadedLanguage("en");
      return () => { active = false; };
    }
    setLoadedLanguage("en");
    dictionaryLoaders[language]().then(value => {
      if (active) { setDictionary(value); setLoadedLanguage(language); }
    });
    return () => { active = false; };
  }, [language]);
  const ready = storageReady && (language === "en" || loadedLanguage === language);
  const t = useMemo<T>(() => {
    if (language === "en" || loadedLanguage !== language) return value => value;
    const patterns = Object.entries(dictionary)
      .filter(([source]) => /\{\d+\}/.test(source))
      .map(([source, translated]) => ({ source, translated, regex: pattern(source) }));
    return value => {
      const direct = dictionary[value];
      if (direct !== undefined) return direct;
      for (const item of patterns) {
        const match = value.match(item.regex);
        if (!match) continue;
        let output = item.translated;
        for (let index = 1; index < match.length; index++) output = output.replace(`{${index}}`, match[index]);
        return output;
      }
      return value;
    };
  }, [language, loadedLanguage, dictionary]);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = language;
    document.title = t("Church Friendlies — Bible Quiz Games");
    const metadata = [
      ["meta[name=description]", "Know the Word? Put your Bible knowledge to the test with quick quizzes and friendly church vs church challenges. Play, discover, and help your church rise."],
      ["meta[property='og:title']", "Church Friendlies — Play the Word"],
      ["meta[property='og:description']", "Five questions. One friendly challenge. Test your Bible knowledge and help your church rise."],
      ["meta[name='twitter:title']", "Church Friendlies — Bible Quiz Games"],
      ["meta[name='twitter:description']", "Five questions. One friendly challenge."],
    ] as const;
    for (const [selector, source] of metadata) {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", t(source));
    }
  }, [language, ready, t]);
  useEffect(() => {
    if (!ready) return;
    const translateNode = (node: Node) => {
      if (node instanceof Text) {
        const current = node.nodeValue ?? "";
        const previous = originalTextNodes.get(node);
        const source = previous && current === previous.output ? previous.source : current;
        const next = preserveSpace(source, t(source));
        originalTextNodes.set(node, { source, output: next });
        if (current !== next) node.nodeValue = next;
      } else if (node instanceof Element) {
        if (["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE"].includes(node.tagName)) return;
        for (const key of TEXT_PROPS) {
          const current = node.getAttribute(key);
          if (current === null) continue;
          const mapKey = key;
          const previous = originalAttributes.get(node)?.get(mapKey);
          const source = previous && current === previous.output ? previous.source : current;
          const next = t(source);
          const record = originalAttributes.get(node) ?? new Map();
          record.set(mapKey, { source, output: next });
          originalAttributes.set(node, record);
          if (current !== next) node.setAttribute(key, next);
        }
        node.childNodes.forEach(translateNode);
      }
    };
    translateNode(document.body);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") translateNode(record.target);
        else if (record.type === "attributes") translateNode(record.target);
        else record.addedNodes.forEach(translateNode);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: [...TEXT_PROPS] });
    return () => observer.disconnect();
  }, [language, ready, t]);
  const context = useMemo<ContextValue>(() => ({
    language,
    ready,
    setLanguage(next) {
      if (admin) return;
      localStorage.setItem(STORAGE_KEY, next);
      setSavedLanguage(next);
    },
    t,
  }), [admin, language, ready, t]);

  return <LanguageContext.Provider value={context}>{children}</LanguageContext.Provider>;
}

function pattern(source: string) {
  const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\\\{\d+\\\}/g, "([\\s\\S]+?)");
  return new RegExp(`^${escaped}$`);
}

export function useLanguage() { return useContext(LanguageContext); }

function preserveSpace(source: string, translated: string) {
  const leading = source.match(/^\s*/)?.[0] ?? "";
  const trailing = source.match(/\s*$/)?.[0] ?? "";
  const end = source.length - trailing.length;
  const core = source.slice(leading.length, Math.max(leading.length, end));
  const translatedCore = core ? translated.trim() : translated;
  return `${leading}${translatedCore}${trailing}`;
}
