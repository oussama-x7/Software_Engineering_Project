import { createContext, useContext, useState, type ReactNode } from "react"
import type { Language } from "../types"
import { useArabicLocalization } from "../useArabicLocalization"

export const LanguageContext = createContext({
  language: "fr" as Language,
  toggleLanguage: () => {},
})
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem("hirina-language")
    return stored === "ar" || stored === "en" ? stored : "fr"
  })
  useArabicLocalization(language)
  const toggleLanguage = () =>
    setLanguage((current) => {
      const next: Language =
        current === "fr" ? "en" : current === "en" ? "ar" : "fr"
      localStorage.setItem("hirina-language", next)
      return next
    })
  return (
    <LanguageContext.Provider value={{ language, toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}
export function useLanguage() {
  return useContext(LanguageContext)
}
