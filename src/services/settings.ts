import { create } from 'zustand'
import { isReasoningEffort, type ReasoningEffort } from './api/types.js'
import type { TtsVoice } from './api/speech.js'
import { normalizeLocation, type UserLocation } from './location.js'

export type Locale = 'zh-CN' | 'en-US'

/** 主题偏好；默认跟随系统 */
export type ThemePreference = 'light' | 'dark' | 'system'

/** 本机设置，存 localStorage：语言、主题、位置、朗读音色、系统提示词与提示词预设、思考与搜索开关、侧边栏收起状态 */
type Settings = {
  locale: Locale
  themePreference: ThemePreference
  location: UserLocation | null
  ttsVoice: TtsVoice
  /** 附加在每次请求前的助手身份说明；为空时按当前服务商自动生成 */
  systemPrompt: string
  /** 选中的提示词预设 id；空串表示不使用预设 */
  promptId: string
  thinking: boolean
  search: boolean
  /** 标准 reasoning_effort 取值；null 表示不发送该字段，与深度思考开关相互独立 */
  reasoningEffort: ReasoningEffort | null
  siderCollapsed: boolean
  /** AI 会话命名使用的模型（`providerId::modelId`）；空串表示跟随当前模型 */
  titleModelKey: string
  /** 强制允许图片输入：模型名未被识别为视觉模型时也照常发送，由服务端判断 */
  forceVision: boolean
}

const KEYS = {
  locale: 'chat-demo:locale',
  location: 'chat-demo:location',
  themePreference: 'chat-demo:theme-preference',
  ttsVoice: 'chat-demo:tts-voice',
  systemPrompt: 'chat-demo:system-prompt',
  promptId: 'chat-demo:prompt',
  thinking: 'chat-demo:thinking',
  search: 'chat-demo:search',
  reasoningEffort: 'chat-demo:reasoning-effort',
  siderCollapsed: 'chat-demo:sider-collapsed',
  titleModelKey: 'chat-demo:title-model',
  forceVision: 'chat-demo:force-vision',
} as const

const read = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const write = (key: string, value: string | null) => {
  try {
    if (value === null) {
      localStorage.removeItem(key)
    } else {
      localStorage.setItem(key, value)
    }
  } catch {
    // 存储不可用时只在内存中生效
  }
}

/** 位置选择模式跟随浏览器语言，与应用内选择的界面语言无关。 */
export const isChineseBrowser = (): boolean =>
  (typeof navigator === 'undefined' ? 'zh' : navigator.language).toLowerCase().startsWith('zh')

const initialLocale = (): Locale => {
  const saved = read(KEYS.locale)
  if (saved === 'zh-CN' || saved === 'en-US') {
    return saved
  }
  return isChineseBrowser() ? 'zh-CN' : 'en-US'
}

const initialLocation = (): UserLocation | null => {
  try {
    const location = normalizeLocation(JSON.parse(read(KEYS.location) ?? 'null'))
    if (!location) {
      return null
    }
    return isChineseBrowser()
      ? location.region === 'CN' && location.province
        ? location
        : null
      : { region: location.region }
  } catch {
    return null
  }
}

/** 未保存过时跟随系统 */
const initialThemePreference = (): ThemePreference => {
  const saved = read(KEYS.themePreference)
  return saved === 'light' || saved === 'dark' ? saved : 'system'
}

/** 未保存过时使用服务端默认音色 stella（海星） */
const initialTtsVoice = (): TtsVoice => (read(KEYS.ttsVoice) === 'tide' ? 'tide' : 'stella')

/** 未选择时不发送 reasoning_effort */
const initialReasoningEffort = (): ReasoningEffort | null => {
  const saved = read(KEYS.reasoningEffort)
  return isReasoningEffort(saved) ? saved : null
}

export const useSettings = create<Settings>(() => ({
  locale: initialLocale(),
  location: initialLocation(),
  themePreference: initialThemePreference(),
  ttsVoice: initialTtsVoice(),
  systemPrompt: read(KEYS.systemPrompt) ?? '',
  promptId: read(KEYS.promptId) ?? '',
  thinking: read(KEYS.thinking) === 'true',
  search: read(KEYS.search) === 'true',
  reasoningEffort: initialReasoningEffort(),
  siderCollapsed: read(KEYS.siderCollapsed) === 'true',
  titleModelKey: read(KEYS.titleModelKey) ?? '',
  forceVision: read(KEYS.forceVision) === 'true',
}))

export const setLocale = (locale: Locale) => {
  write(KEYS.locale, locale)
  useSettings.setState({ locale })
}

export const setLocation = (value: UserLocation | null) => {
  const location = normalizeLocation(value)
  write(KEYS.location, location ? JSON.stringify(location) : null)
  useSettings.setState({ location })
}

export const setThemePreference = (themePreference: ThemePreference) => {
  write(KEYS.themePreference, themePreference)
  useSettings.setState({ themePreference })
}

export const setTtsVoice = (ttsVoice: TtsVoice) => {
  write(KEYS.ttsVoice, ttsVoice)
  useSettings.setState({ ttsVoice })
}

export const setSystemPrompt = (systemPrompt: string) => {
  // 空串按「未配置」处理，读回时回落到按服务商自动生成
  write(KEYS.systemPrompt, systemPrompt.trim() ? systemPrompt : null)
  useSettings.setState({ systemPrompt })
}

export const setPromptId = (promptId: string) => {
  write(KEYS.promptId, promptId || null)
  useSettings.setState({ promptId })
}

export const setThinking = (thinking: boolean) => {
  write(KEYS.thinking, String(thinking))
  useSettings.setState({ thinking })
}

export const setSearch = (search: boolean) => {
  write(KEYS.search, String(search))
  useSettings.setState({ search })
}

export const setReasoningEffort = (reasoningEffort: ReasoningEffort | null) => {
  write(KEYS.reasoningEffort, reasoningEffort)
  useSettings.setState({ reasoningEffort })
}

export const setSiderCollapsed = (siderCollapsed: boolean) => {
  write(KEYS.siderCollapsed, String(siderCollapsed))
  useSettings.setState({ siderCollapsed })
}

export const setTitleModelKey = (titleModelKey: string) => {
  write(KEYS.titleModelKey, titleModelKey || null)
  useSettings.setState({ titleModelKey })
}

export const setForceVision = (forceVision: boolean) => {
  write(KEYS.forceVision, String(forceVision))
  useSettings.setState({ forceVision })
}
