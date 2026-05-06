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
export type TemplateId = string;

export type TemplateOption = {
  id: TemplateId;
  name: string;
  image: string;
};

const PERSONAL_TEMPLATES_KEY = 'glint_personal_templates';
const GLOBAL_TEMPLATES_KEY = 'glint_global_templates';

export const brandFont =
  '"AR PL UKai CN", "AR PL UKai TW", "Kaiti SC", "KaiTi", "STKaiti", "BiauKai", "DFKai-SB", serif';
export const chineseBrandFont =
  '"Liu Jian Mao Cao", "Ma Shan Zheng", "STKaiti", "KaiTi", "Kaiti SC", cursive';
export const englishBrandFont = '"Dancing Script", "Great Vibes", cursive';
export const englishUiFont =
  '"Cormorant Garamond", "Iowan Old Style", Georgia, "AR PL UKai CN", "AR PL UKai TW", "Kaiti SC", "KaiTi", "STKaiti", serif';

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

function normalizeTemplateImageUrl(image: string) {
  try {
    const parsed = new URL(image);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === 'backend'
    ) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    // Relative template URLs are expected in local/dev environments.
  }

  return image;
}

function normalizeTemplateOption(option: TemplateOption): TemplateOption {
  return {
    ...option,
    image: normalizeTemplateImageUrl(option.image),
  };
}

function readPersonalTemplates() {
  if (typeof window === 'undefined') return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(PERSONAL_TEMPLATES_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (option): option is TemplateOption =>
          typeof option?.id === 'string' &&
          typeof option?.name === 'string' &&
          typeof option?.image === 'string',
      )
      .map(normalizeTemplateOption);
  } catch {
    return [];
  }
}

function readGlobalTemplates() {
  if (typeof window === 'undefined') return [];

  try {
    const parsed = JSON.parse(localStorage.getItem(GLOBAL_TEMPLATES_KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (option): option is TemplateOption =>
          typeof option?.id === 'string' &&
          typeof option?.name === 'string' &&
          typeof option?.image === 'string',
      )
      .map(normalizeTemplateOption);
  } catch {
    return [];
  }
}

export function storePersonalTemplates(options: TemplateOption[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(
    PERSONAL_TEMPLATES_KEY,
    JSON.stringify(options.map(normalizeTemplateOption)),
  );
}

export function storeGlobalTemplates(options: TemplateOption[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(
    GLOBAL_TEMPLATES_KEY,
    JSON.stringify(options.map(normalizeTemplateOption)),
  );
}

export function getTemplateImage(template: TemplateId) {
  return (
    templateOptions.find((option) => option.id === template)?.image ??
    readGlobalTemplates().find((option) => option.id === template)?.image ??
    readPersonalTemplates().find((option) => option.id === template)?.image ??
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
    if (storedTemplate) {
      setTemplateState(storedTemplate);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.glintTheme = theme;
    document.body.dataset.glintTheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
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
