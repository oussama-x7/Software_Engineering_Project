import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Language } from '../types'
import { useArabicLocalization } from '../useArabicLocalization'

export const LanguageContext = createContext({ language: 'fr' as Language, toggleLanguage: () => {} })
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('hirina-language') === 'ar' ? 'ar' : 'fr')
  useArabicLocalization(language)
  const toggleLanguage = () => setLanguage(current => { const next = current === 'fr' ? 'ar' : 'fr'; localStorage.setItem('hirina-language', next); return next })
  return <LanguageContext.Provider value={{ language, toggleLanguage }}>{children}</LanguageContext.Provider>
}
export function useLanguage() { return useContext(LanguageContext) }
