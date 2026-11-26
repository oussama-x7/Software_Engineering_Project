import { useLanguage } from "../../context/LanguageContext"

export function LanguageSwitcher({ floating = false }: { floating?: boolean }) {
  const { language, toggleLanguage } = useLanguage()
  const nextLanguage =
    language === "fr" ? "English" : language === "en" ? "العربية" : "Français"
  return (
    <button
      className={
        floating ? "language-toggle prototype-language" : "language-toggle"
      }
      onClick={toggleLanguage}
      aria-label={
        language === "fr"
          ? "Switch to English"
          : language === "en"
            ? "التبديل إلى العربية"
            : "Passer au français"
      }
      title={
        language === "fr"
          ? "Switch to English"
          : language === "en"
            ? "التبديل إلى العربية"
            : "Passer au français"
      }
    >
      {nextLanguage}
    </button>
  )
}
