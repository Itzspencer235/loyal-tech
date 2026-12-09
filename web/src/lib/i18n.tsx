import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { rw } from './i18n-rw'
import { fr } from './i18n-fr'

export type Lang = 'en' | 'rw' | 'fr'
export const LANGS: { code: Lang; label: string; short: string }[] = [
  { code: 'rw', label: 'Ikinyarwanda', short: 'RW' },
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'fr', label: 'Français', short: 'FR' },
]
const DICTS: Record<Lang, Record<string, string>> = { en: {}, rw, fr }

type Vars = Record<string, string | number>
type Ctx = { lang: Lang; setLang: (l: Lang) => void; tr: (key: string, vars?: Vars) => string }
const I18n = createContext<Ctx | null>(null)

function initial(): Lang {
  try {
    const saved = localStorage.getItem('lt_lang') as Lang | null
    if (saved && saved in DICTS) return saved
  } catch { /* storage unavailable */ }
  const nav = (navigator.language || '').toLowerCase()
  if (nav.startsWith('fr')) return 'fr'
  if (nav.startsWith('rw') || nav.startsWith('kin')) return 'rw'
  return 'en'
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial)
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem('lt_lang', l) } catch { /* ignore */ }
  }, [])
  useEffect(() => { document.documentElement.lang = lang === 'rw' ? 'rw' : lang }, [lang])
  const tr = useCallback((key: string, vars?: Vars) => {
    let s = DICTS[lang][key] ?? key
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
    return s
  }, [lang])
  const value = useMemo(() => ({ lang, setLang, tr }), [lang, setLang, tr])
  return <I18n.Provider value={value}>{children}</I18n.Provider>
}

export function useI18n() {
  const c = useContext(I18n)
  if (!c) throw new Error('useI18n outside LangProvider')
  return c
}
export const useT = () => useI18n().tr
