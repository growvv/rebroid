'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { defaultLocale, localeCookie, type Locale } from './locale'
import { translate, type TranslateValues } from './translate'

type LocaleContextValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, values?: TranslateValues) => string
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: defaultLocale,
  setLocale: () => {},
  t: key => key
})

const saveLocale = (locale: Locale) => {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${localeCookie}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
  document.documentElement.lang = locale
}

export const LocaleProvider = ({ initialLocale, children }: { initialLocale?: Locale; children: ReactNode }) => {
  const [locale, setLocaleState] = useState<Locale>(initialLocale ?? defaultLocale)
  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale: next => {
          saveLocale(next)
          setLocaleState(next)
        },
        t: (key, values) => translate(locale, key, values)
      }}
    >
      {children}
    </LocaleContext.Provider>
  )
}

export const useLocale = () => useContext(LocaleContext)
export const useT = () => useContext(LocaleContext).t
