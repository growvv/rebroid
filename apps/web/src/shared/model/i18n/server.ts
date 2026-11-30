// 服务端组件的翻译辅助。服务端组件不能用 hook，改为从 cookie 读语言。
import { cookies } from 'next/headers'
import { defaultLocale, isLocale, localeCookie, type Locale } from './locale'
import { translate, type TranslateValues } from './translate'

export const getServerLocale = async (): Promise<Locale> => {
  try {
    const value = (await cookies()).get(localeCookie)?.value
    return isLocale(value) ? value : defaultLocale
  } catch {
    // 在请求作用域之外调用（如单元测试）时回退到默认语言。
    return defaultLocale
  }
}

// 返回一个已绑定当前语言的 t(key, values) 函数。
export const getServerT = async () => {
  const locale = await getServerLocale()
  return (key: string, values?: TranslateValues) => translate(locale, key, values)
}
