import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { languages } from '@/lib/i18n';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('trackoil_lang') || 'ar';
    } catch {
      return 'ar';
    }
  });

  const currentLang = useMemo(
    () => languages.find((language) => language.code === lang) || languages[0],
    [lang],
  );

  const setLang = (nextLang) => {
    const code = languages.some((language) => language.code === nextLang) ? nextLang : 'ar';
    setLangState(code);
    try {
      localStorage.setItem('trackoil_lang', code);
    } catch {}
  };

  useEffect(() => {
    document.documentElement.lang = currentLang.code;
    document.documentElement.dir = currentLang.dir;
  }, [currentLang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, currentLang, languages }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within a LanguageProvider');
  return context;
}
