const MARKED_VOWELS = Object.freeze({
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
})

const MARK_TO_BASE = Object.freeze(
  Object.fromEntries(
    Object.entries(MARKED_VOWELS).flatMap(([base, marks]) => marks.map((mark, index) => [mark, { base, tone: index + 1 }])),
  ),
)

const INITIALS = Object.freeze(['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's'])

const Y_FINALS = Object.freeze({
  yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong',
  yu: 'ü', yue: 'üe', yuan: 'üan', yun: 'ün',
})

const W_FINALS = Object.freeze({
  wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng',
})

const WHOLE_SYLLABLES = new Set(['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'])

const FINAL_GROUPS = Object.freeze({
  open: new Set(['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'er']),
  b: new Set(['a', 'o', 'ai', 'ei', 'ao', 'ie', 'an', 'en', 'ang', 'eng', 'i', 'ian', 'in', 'ing', 'u']),
  p: new Set(['a', 'o', 'ai', 'ei', 'ao', 'ou', 'ie', 'iao', 'an', 'en', 'ang', 'eng', 'i', 'ian', 'in', 'ing', 'u']),
  m: new Set(['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'ie', 'an', 'en', 'ang', 'eng', 'i', 'iao', 'iu', 'ian', 'in', 'ing', 'u']),
  f: new Set(['a', 'o', 'ei', 'ou', 'an', 'en', 'ang', 'eng', 'u']),
  d: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'i', 'ia', 'ie', 'iao', 'iu', 'ian', 'ing', 'ong', 'u', 'uo', 'ui', 'uan', 'un']),
  t: new Set(['a', 'e', 'ai', 'ao', 'ou', 'an', 'ang', 'eng', 'i', 'ie', 'iao', 'ian', 'ing', 'ong', 'u', 'uo', 'ui', 'uan', 'un']),
  n: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'u', 'uo', 'uan', 'un', 'ü', 'üe']),
  l: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'ang', 'eng', 'i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'ong', 'u', 'uo', 'uan', 'un', 'ü', 'üe']),
  gkh: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang']),
  jqx: new Set(['i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'ü', 'üe', 'üan', 'ün']),
  zhchshr: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'i', 'ong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang']),
  zcs: new Set(['a', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'i', 'ong', 'u', 'uo', 'ui', 'uan', 'un']),
})

export function normalizeNumbered(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replaceAll('’', "'")
    .replaceAll('u:', 'ü')
    .replaceAll('v', 'ü')
}

function toneIndex(base) {
  const a = base.indexOf('a')
  if (a >= 0) return a
  const e = base.indexOf('e')
  if (e >= 0) return e
  const ou = base.indexOf('ou')
  if (ou >= 0) return ou
  for (let index = base.length - 1; index >= 0; index -= 1) {
    if ('iouü'.includes(base[index])) return index
  }
  return -1
}

function markOneSyllable(value) {
  const match = normalizeNumbered(value).match(/^([a-zü]+)([0-5])$/)
  if (!match) return value
  const [, base, toneText] = match
  const tone = Number(toneText)
  if (tone === 0 || tone === 5) return base
  const index = toneIndex(base)
  if (index < 0) return value
  const vowel = base[index]
  const mark = MARKED_VOWELS[vowel]?.[tone - 1]
  return mark ? `${base.slice(0, index)}${mark}${base.slice(index + 1)}` : value
}

export function markPinyin(value) {
  return normalizeNumbered(value)
    .split(/(')/)
    .map((part) => part === "'" ? part : markOneSyllable(part))
    .join('')
}

export function numberedFromMarked(value) {
  let tone = 0
  const base = String(value ?? '').normalize('NFC').toLowerCase().split('').map((character) => {
    const mapped = MARK_TO_BASE[character]
    if (!mapped) return character
    tone = mapped.tone
    return mapped.base
  }).join('').normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, (comb) => {
    if (comb === '\u0304') tone = 1
    else if (comb === '\u0301') tone = 2
    else if (comb === '\u030c') tone = 3
    else if (comb === '\u0300') tone = 4
    return ''
  }).normalize('NFC')
  return `${base}${tone || 5}`
}

export function stripTone(value) {
  return String(value ?? '')
    .normalize('NFC')
    .split('')
    .map((character) => MARK_TO_BASE[character]?.base || character)
    .join('')
    .normalize('NFD')
    .replace(/[\u0300\u0301\u0304\u030c]/g, '')
    .normalize('NFC')
    .replace(/[0-5]/g, '')
}

export function segmentSyllable(value) {
  const normalized = normalizeNumbered(value)
  const match = normalized.match(/^([a-zü]+)([0-5])$/)
  if (!match) return null
  const base = match[1]
  const tone = Number(match[2])

  if (Y_FINALS[base]) return { base, writtenInitial: 'y', initial: '', final: Y_FINALS[base], tone, whole: WHOLE_SYLLABLES.has(base), writtenValid: true }
  if (W_FINALS[base]) return { base, writtenInitial: 'w', initial: '', final: W_FINALS[base], tone, whole: WHOLE_SYLLABLES.has(base), writtenValid: true }

  const initial = INITIALS.find((candidate) => base.startsWith(candidate)) || ''
  const finalText = base.slice(initial.length)
  const hiddenUmlaut = ['j', 'q', 'x'].includes(initial) && finalText.startsWith('u')
  const explicitUmlaut = ['j', 'q', 'x'].includes(initial) && finalText.startsWith('ü')
  const final = hiddenUmlaut ? `ü${finalText.slice(1)}` : finalText
  const startsBareHighVowel = !initial && /^[iuü]/.test(base)

  return {
    base,
    writtenInitial: initial,
    initial,
    final,
    tone,
    whole: WHOLE_SYLLABLES.has(base),
    writtenValid: !explicitUmlaut && !startsBareHighVowel,
  }
}

function allowedFinals(initial, base) {
  if (!initial) {
    if (Y_FINALS[base] || W_FINALS[base]) return new Set([...FINAL_GROUPS.open, 'i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', 'ü', 'üe', 'üan', 'ün'])
    return FINAL_GROUPS.open
  }
  if ('bpmf'.includes(initial) && initial.length === 1) return FINAL_GROUPS[initial]
  if ('dt'.includes(initial)) return FINAL_GROUPS[initial]
  if ('nl'.includes(initial)) return FINAL_GROUPS[initial]
  if (['g', 'k', 'h'].includes(initial)) return FINAL_GROUPS.gkh
  if (['j', 'q', 'x'].includes(initial)) return FINAL_GROUPS.jqx
  if (['zh', 'ch', 'sh', 'r'].includes(initial)) return FINAL_GROUPS.zhchshr
  if (['z', 'c', 's'].includes(initial)) return FINAL_GROUPS.zcs
  return new Set()
}

function isLegalOne(value) {
  const segmented = segmentSyllable(value)
  if (!segmented || !segmented.writtenValid) return false
  return allowedFinals(segmented.initial, segmented.base).has(segmented.final)
}

export function isLegalSyllable(value) {
  const normalized = normalizeNumbered(value)
  const parts = normalized.split("'")
  return parts.length > 0 && parts.every(isLegalOne)
}

export function isWholeSyllable(value) {
  const segment = segmentSyllable(value)
  return Boolean(segment?.whole)
}

export function canAssemblePinyinParts(item) {
  return Boolean(item?.initial) && item?.whole !== true
}

const REVERSE_Y_FINALS = Object.freeze(Object.fromEntries(Object.entries(Y_FINALS).map(([written, final]) => [final, written])))
const REVERSE_W_FINALS = Object.freeze(Object.fromEntries(Object.entries(W_FINALS).map(([written, final]) => [final, written])))

export const DIAL_INITIAL_GROUPS = Object.freeze([
  Object.freeze({ id: 'open', label: '独韵', items: Object.freeze([{ id: '', label: '独韵成音' }]) }),
  Object.freeze({ id: 'labial', label: '双唇音', items: Object.freeze(['b', 'p', 'm', 'f'].map((id) => ({ id, label: id }))) }),
  Object.freeze({ id: 'alveolar', label: '舌尖音', items: Object.freeze(['d', 't', 'n', 'l'].map((id) => ({ id, label: id }))) }),
  Object.freeze({ id: 'velar', label: '舌根音', items: Object.freeze(['g', 'k', 'h'].map((id) => ({ id, label: id }))) }),
  Object.freeze({ id: 'palatal', label: '舌面音', items: Object.freeze(['j', 'q', 'x'].map((id) => ({ id, label: id }))) }),
  Object.freeze({ id: 'retroflex', label: '翘舌音', items: Object.freeze(['zh', 'ch', 'sh', 'r'].map((id) => ({ id, label: id }))) }),
  Object.freeze({ id: 'dental', label: '平舌音', items: Object.freeze(['z', 'c', 's'].map((id) => ({ id, label: id }))) }),
])

export const DIAL_FINAL_GROUPS = Object.freeze([
  Object.freeze({ id: 'single', label: '单韵母', items: Object.freeze(['a', 'o', 'e', 'i', 'u', 'ü']) }),
  Object.freeze({ id: 'compound', label: '复韵母', items: Object.freeze(['ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'ia', 'iao', 'uo', 'ua', 'uai']) }),
  Object.freeze({ id: 'front-nasal', label: '前鼻韵母', items: Object.freeze(['an', 'en', 'in', 'un', 'ün', 'ian', 'uan', 'üan']) }),
  Object.freeze({ id: 'back-nasal', label: '后鼻韵母', items: Object.freeze(['ang', 'eng', 'ing', 'ong', 'iang', 'uang', 'iong']) }),
])

/**
 * Assemble an initial, final, and tone from the interactive pinyin dial into a written syllable with orthography hints.
 */
export function assembleDialSyllable(initial = '', final = 'a', tone = 1) {
  const cleanInitial = String(initial ?? '').trim().toLowerCase()
  const cleanFinal = normalizeNumbered(final)
  const cleanTone = Number.isInteger(Number(tone)) ? Math.max(0, Math.min(5, Number(tone))) : 1

  let base = `${cleanInitial}${cleanFinal}`
  let hiddenUmlaut = false
  let leadingGuide = null

  if (!cleanInitial) {
    if (REVERSE_Y_FINALS[cleanFinal]) {
      base = REVERSE_Y_FINALS[cleanFinal]
      leadingGuide = 'y'
      hiddenUmlaut = cleanFinal.startsWith('ü')
    } else if (REVERSE_W_FINALS[cleanFinal]) {
      base = REVERSE_W_FINALS[cleanFinal]
      leadingGuide = 'w'
    }
  } else if (['j', 'q', 'x'].includes(cleanInitial) && cleanFinal.startsWith('ü')) {
    base = `${cleanInitial}u${cleanFinal.slice(1)}`
    hiddenUmlaut = true
  }

  const numbered = `${base}${cleanTone}`
  const legal = isLegalSyllable(numbered)
  const marked = legal ? markPinyin(numbered) : ''
  const whole = legal ? isWholeSyllable(numbered) : false

  let ruleNote = ''
  if (legal) {
    if (hiddenUmlaut && leadingGuide === 'y') ruleNote = 'ü 自己开头时请 y 引路，并藏起两点。'
    else if (hiddenUmlaut) ruleNote = `${cleanInitial} 遇到 ${cleanFinal} 时，ü 上的两点悄悄藏起来。`
    else if (leadingGuide === 'y') ruleNote = `${cleanFinal} 独韵成音时，请 y 站在前面引路。`
    else if (leadingGuide === 'w') ruleNote = `${cleanFinal} 独韵成音时，请 w 站在前面引路。`
    else if (cleanFinal === 'iu' || cleanFinal === 'ui') ruleNote = 'i 和 u 并列在一起，声调标在后一个字母上。'
    else if (whole) ruleNote = '这是整体认读音节，可以直接整块读出来。'
  }

  return Object.freeze({
    legal,
    initial: cleanInitial,
    final: cleanFinal,
    tone: cleanTone,
    base,
    numbered,
    marked,
    hiddenUmlaut,
    leadingGuide,
    whole,
    ruleNote,
  })
}

export const INITIAL_CALL_SYLLABLE = Object.freeze({
  b: '玻', p: '坡', m: '摸', f: '佛',
  d: '得', t: '特', n: '呢', l: '勒',
  g: '哥', k: '科', h: '喝',
  j: '鸡', q: '七', x: '西',
  zh: '知', ch: '吃', sh: '诗', r: '日',
  z: '资', c: '雌', s: '思',
})

export function legalFinalsForInitial(initial = '') {
  const allFinals = DIAL_FINAL_GROUPS.flatMap((group) => group.items)
  return allFinals.filter((final) => assembleDialSyllable(initial, final, 1).legal)
}
