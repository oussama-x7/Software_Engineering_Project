import { useLanguage } from '../../context/LanguageContext'

export function LanguageSwitcher({ floating = false }: { floating?: boolean }) {
  const { language, toggleLanguage } = useLanguage()
  return <button
    className={floating ? 'language-toggle prototype-language' : 'language-toggle'}
    onClick={toggleLanguage}
    aria-label={language === 'fr' ? 'التبديل إلى العربية' : 'التبديل إلى الفرنسية'}
    title={language === 'fr' ? 'التبديل إلى العربية' : 'التبديل إلى الفرنسية'}
  >
    {language === 'fr' ? 'العربية' : 'Français'}
  </button>
}
