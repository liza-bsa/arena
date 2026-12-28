import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { fr, type I18nDict } from './fr';
import { en } from './en';

export type Lang = 'fr' | 'en';

const dictionaries: Record<Lang, Partial<I18nDict>> = { fr, en };

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('fr');
  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      setLang,
      t: (key, vars) => {
        let s = (dictionaries[lang] as Record<string, string>)[key] ?? (fr as Record<string, string>)[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
        return s;
      },
    }),
    [lang],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n doit être utilisé dans I18nProvider');
  return ctx;
}

export function useT() {
  return useI18n().t;
}
