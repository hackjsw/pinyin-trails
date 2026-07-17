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
  const base = String(value ?? '').toLowerCase().split('').map((character) => {
    const mapped = MARK_TO_BASE[character]
    if (!mapped) return character
    tone = mapped.tone
    return mapped.base
  }).join('')
  return `${base}${tone || 5}`
}

export function stripTone(value) {
  return String(value ?? '').split('').map((character) => MARK_TO_BASE[character]?.base || character).join('').replace(/[0-5]/g, '')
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
