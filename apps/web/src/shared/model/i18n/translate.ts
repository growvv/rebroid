import { defaultLocale, type Locale } from './locale'
import { zhCN } from './messages'

export type TranslateValues = Record<string, string | number>

const catalogs: Record<Locale, Record<string, string>> = {
  'zh-CN': zhCN,
  en: {}
}

const interpolate = (template: string, values?: TranslateValues) => {
  if (!values) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))
}

// 以英文原文为 key 查找译文；找不到就回退到英文原文（或英文目录里的值）。
export const translate = (locale: Locale, key: string, values?: TranslateValues): string => {
  const catalog = catalogs[locale] ?? catalogs[defaultLocale]
  const resolved = catalog[key] ?? catalogs.en[key] ?? key
  return interpolate(resolved, values)
}
