import { NARRATION_BY_ID } from '../content/narrationContent.js'
import { PINYIN_BY_ID } from '../content/pinyinContent.js'
import { SYLLABLE_CHAR_BY_NUMBERED } from '../content/syllableChars.js'
import { normalizeAudioVolume } from './ambientAudio.js'

let enabled = true
let volume = 0.9
let activeAudio = null
let revision = 0

export function configurePronunciation(settings = {}) {
  enabled = settings.enabled !== false
  volume = normalizeAudioVolume(settings.volume, 0.9)
  if (!enabled) stopPronunciation()
}

export function stopPronunciation() {
  revision += 1
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.removeAttribute?.('src')
  }
  activeAudio = null
  if (typeof window !== 'undefined') window.speechSynthesis?.cancel()
}

function speakText(text, requestRevision, rate) {
  if (!enabled || requestRevision !== revision || typeof window === 'undefined' || !window.SpeechSynthesisUtterance) return false
  const utterance = new window.SpeechSynthesisUtterance(text)
  utterance.lang = 'zh-CN'
  utterance.rate = rate
  utterance.volume = volume
  window.speechSynthesis?.cancel()
  window.speechSynthesis?.speak(utterance)
  return true
}

function playAudio(src, fallbackText, fallbackRate) {
  if (!enabled || !src || typeof window === 'undefined') return false
  stopPronunciation()
  const requestRevision = ++revision
  if (!window.Audio) return speakText(fallbackText, requestRevision, fallbackRate)
  const audio = new window.Audio(src)
  activeAudio = audio
  audio.volume = volume
  audio.preload = 'auto'
  const fallback = () => {
    if (requestRevision === revision) activeAudio = null
    return speakText(fallbackText, requestRevision, fallbackRate)
  }
  audio.addEventListener?.('ended', () => {
    if (requestRevision === revision) activeAudio = null
  }, { once: true })
  audio.addEventListener?.('error', fallback, { once: true })
  const attempt = audio.play()
  attempt?.catch?.(fallback)
  return true
}

export function speakNarration(cueOrText, fallbackText) {
  const cue = NARRATION_BY_ID[cueOrText]
  const narration = String(fallbackText ?? cue?.text ?? cueOrText ?? '').replace(/\s+/g, ' ').trim()
  if (!enabled || !narration) return false
  if (cue) return playAudio(cue.audio, narration, 0.86)
  stopPronunciation()
  const requestRevision = ++revision
  return speakText(narration, requestRevision, 0.86)
}

export function speakPinyinItem(itemOrId) {
  const item = typeof itemOrId === 'string' ? PINYIN_BY_ID[itemOrId] : itemOrId
  return item ? playAudio(item.audio, item.word, 0.78) : false
}

export function speakDialedSyllable(assembled) {
  if (!assembled?.legal) return false
  const item = PINYIN_BY_ID[assembled.numbered]
  if (item) return speakPinyinItem(item)
  const char = SYLLABLE_CHAR_BY_NUMBERED[assembled.numbered]
    || (assembled.tone === 0 ? SYLLABLE_CHAR_BY_NUMBERED[`${assembled.base}5`] || SYLLABLE_CHAR_BY_NUMBERED[`${assembled.base}1`] : '')
  if (!enabled || !char) return false
  stopPronunciation()
  const requestRevision = ++revision
  return speakText(char, requestRevision, 0.78)
}
