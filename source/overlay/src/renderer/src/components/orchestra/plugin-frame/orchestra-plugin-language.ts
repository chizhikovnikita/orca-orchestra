export type OrchestraLanguage = 'ru' | 'en' | 'zh'

const LANGUAGE_KEY = 'orchestra.interfaceLanguage'

export function isOrchestraLanguage(value: unknown): value is OrchestraLanguage {
  return value === 'ru' || value === 'en' || value === 'zh'
}

export function readOrchestraLanguage(): OrchestraLanguage {
  try {
    const saved = globalThis.localStorage?.getItem(LANGUAGE_KEY)
    if (isOrchestraLanguage(saved)) return saved
  } catch {
    // Браузерный фрейм Orca может иметь непрозрачный origin.
  }
  return 'ru'
}

export function saveOrchestraLanguage(language: OrchestraLanguage): boolean {
  try {
    const storage = globalThis.localStorage
    if (!storage) return false
    storage.setItem(LANGUAGE_KEY, language)
    return true
  } catch {
    return false
  }
}
