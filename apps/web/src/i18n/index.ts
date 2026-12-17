import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import ru from './ru.json'
import en from './en.json'

const saved = localStorage.getItem('mds-lang') ?? ((navigator.language || 'ru').startsWith('en') ? 'en' : 'ru')

i18n.use(initReactI18next).init({
  resources: { ru: { translation: ru }, en: { translation: en } },
  lng: saved,
  fallbackLng: 'ru',
  interpolation: { escapeValue: false },
})

export function setLanguage(lang: 'ru' | 'en') {
  localStorage.setItem('mds-lang', lang)
  void i18n.changeLanguage(lang)
}

export default i18n
