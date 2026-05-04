'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Language = 'zh' | 'en';
export type ThemeMode = 'day' | 'night';
export type TemplateId = 'hydrangea' | 'fuji';

export type TemplateOption = {
  id: TemplateId;
  name: string;
  image: string;
};

export const brandFont =
  '"LXGW WenKai", "LXGW WenKai TC", "Kaiti SC", "STKaiti", "KaiTi", "Noto Serif SC", "PingFang SC", "Microsoft YaHei", serif';
export const chineseBrandFont =
  '"Liu Jian Mao Cao", "Ma Shan Zheng", "STKaiti", "KaiTi", "Kaiti SC", cursive';
export const englishBrandFont = '"Dancing Script", "Great Vibes", cursive';
export const englishUiFont =
  '"Cormorant Garamond", "Iowan Old Style", Georgia, serif';

export const templateOptions: TemplateOption[] = [
  {
    id: 'hydrangea',
    name: 'Hydrangea',
    image: '/images/templates/Hydrangea.png',
  },
  {
    id: 'fuji',
    name: 'Fuji',
    image: '/images/templates/fuji.png',
  },
];

export function getTemplateImage(template: TemplateId) {
  return (
    templateOptions.find((option) => option.id === template)?.image ??
    templateOptions[0].image
  );
}

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  template: TemplateId;
  setTemplate: (template: TemplateId) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('zh');
  const [theme, setThemeState] = useState<ThemeMode>('day');
  const [template, setTemplateState] = useState<TemplateId>('hydrangea');

  useEffect(() => {
    const stored = localStorage.getItem('glint_language');
    if (stored === 'zh' || stored === 'en') {
      setLanguageState(stored);
    }

    const storedTheme = localStorage.getItem('glint_theme');
    if (storedTheme === 'day' || storedTheme === 'night') {
      setThemeState(storedTheme);
    }

    const storedTemplate = localStorage.getItem('glint_template');
    if (storedTemplate === 'hydrangea' || storedTemplate === 'fuji') {
      setTemplateState(storedTemplate);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.glintTheme = theme;
    document.body.dataset.glintTheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.glintLanguage = language;
    document.body.dataset.glintLanguage = language;
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      setLanguage: (nextLanguage: Language) => {
        setLanguageState(nextLanguage);
        localStorage.setItem('glint_language', nextLanguage);
      },
      theme,
      setTheme: (nextTheme: ThemeMode) => {
        setThemeState(nextTheme);
        localStorage.setItem('glint_theme', nextTheme);
      },
      template,
      setTemplate: (nextTemplate: TemplateId) => {
        setTemplateState(nextTemplate);
        localStorage.setItem('glint_template', nextTemplate);
      },
    }),
    [language, template, theme],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider.');
  }
  return context;
}
