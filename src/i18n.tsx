import { createContext, type ComponentChildren } from 'preact';
import { useContext, useLayoutEffect, useState } from 'preact/hooks';

export const languages = ['pt-BR', 'en'] as const;
export type Language = (typeof languages)[number];

/**
 * Declares the texts of one screen, in a `*.messages.ts` file next to it. The type check fails
 * when a key is in one language and not in the other.
 */
export function defineMessages<T extends object>(messages: {
  'pt-BR': T;
  en: NoInfer<T>;
}): Record<Language, T> {
  return messages;
}

// Named after the app: GitHub Pages shares one origin, and its storage, between repositories.
export const LANGUAGE_KEY = 'btu-finder:language';

// Storage may be blocked or full: the app then works and forgets the choice.
function loadLanguage(): Language | undefined {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return languages.find((language) => language === saved);
  } catch {
    return undefined;
  }
}

function saveLanguage(language: Language) {
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Not remembered.
  }
}

const LanguageContext = createContext<{
  language: Language;
  setLanguage: (language: Language) => void;
}>({ language: 'pt-BR', setLanguage: () => {} });

export function LanguageProvider({ children }: { children: ComponentChildren }) {
  // Portuguese until the person chooses otherwise, whatever the device's language is.
  const [language, setState] = useState<Language>(() => loadLanguage() ?? 'pt-BR');

  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function setLanguage(next: Language) {
    setState(next);
    saveLanguage(next);
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useMessages<T>(messages: Record<Language, T>): T {
  return messages[useLanguage().language];
}
