import { pinyin, polyphonic } from 'pinyin-pro'
import { MOUTH_SHAPES, PINYIN_ITEMS, PINYIN_BY_ID, SENTENCE_ITEMS, SORT_CASES, SPELLING_CASES, WORD_BY_ID, WORD_ITEMS } from '../content/pinyinContent.js'
import { isLegalSyllable, markPinyin, segmentSyllable, stripTone } from './pinyinRules.js'

const REQUIRED_INITIALS = new Set(['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'])
const REQUIRED_FINALS = new Set(['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er', 'an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'])
const REQUIRED_WHOLE = new Set(['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'])

function isPolyphonic(character) {
  const readings = polyphonic(character)?.[0]?.split(/\s+/).filter(Boolean) || []
  return readings.length > 1
}

export function validatePinyinContent(items = PINYIN_ITEMS) {
  const errors = []
  const ids = new Set()

  items.forEach((entry) => {
    if (ids.has(entry.id)) errors.push(`duplicate item id: ${entry.id}`)
    ids.add(entry.id)

    if (entry.numbered !== entry.id) errors.push(`${entry.id}: id and numbered pinyin differ`)
    if (markPinyin(entry.numbered) !== entry.marked) errors.push(`${entry.id}: marked pinyin should be ${markPinyin(entry.numbered)}`)
    if (!isLegalSyllable(entry.numbered)) errors.push(`${entry.id}: illegal written syllable`)

    const parts = segmentSyllable(entry.numbered)
    if (!parts || parts.initial !== entry.initial || parts.final !== entry.final || parts.tone !== entry.tone) {
      errors.push(`${entry.id}: initial/final/tone fields disagree with numbered pinyin`)
    }
    if (Boolean(parts?.whole) !== entry.whole) errors.push(`${entry.id}: whole-syllable flag is incorrect`)

    const contextual = pinyin(entry.word, { toneType: 'num', type: 'array' })
    if (!contextual.includes(entry.numbered)) errors.push(`${entry.id}: word context does not contain the reviewed reading`)
    if (isPolyphonic(entry.hanzi) && entry.word.length < 2) errors.push(`${entry.id}: polyphonic character needs word context`)

    if (!entry.image.startsWith('/assets/') || !entry.image.endsWith('.webp')) errors.push(`${entry.id}: invalid image path`)
    if (!entry.audio.startsWith('/assets/pronunciation/') || !entry.audio.endsWith('.mp3')) errors.push(`${entry.id}: invalid audio path`)
  })

  items.forEach((entry) => entry.confusions.forEach((id) => {
    if (!ids.has(id)) errors.push(`${entry.id}: unknown confusion ${id}`)
  }))

  SPELLING_CASES.forEach((entry) => {
    const source = PINYIN_BY_ID[entry.itemId]
    if (!source) errors.push(`${entry.id}: unknown spelling item ${entry.itemId}`)
    if (!entry.options.includes(entry.correct)) errors.push(`${entry.id}: options omit the correction`)
    if (entry.wrong === entry.correct) errors.push(`${entry.id}: correction does not change the spelling`)
  })

  WORD_ITEMS.forEach((entry) => entry.syllables.forEach((syllable) => {
    if (!PINYIN_BY_ID[syllable.itemId]) errors.push(`${entry.id}: unknown word syllable ${syllable.itemId}`)
  }))

  SENTENCE_ITEMS.forEach((entry) => entry.chunks.forEach((chunk) => {
    if (!WORD_BY_ID[chunk.wordId]) errors.push(`${entry.id}: unknown sentence word ${chunk.wordId}`)
  }))

  MOUTH_SHAPES.forEach((shape) => shape.finals.forEach((final) => {
    if (!PINYIN_ITEMS.some((item) => item.final === final)) errors.push(`${shape.id}: no content for final ${final}`)
  }))

  SORT_CASES.forEach((entry) => entry.categories.forEach((category) => category.itemIds.forEach((id) => {
    if (!PINYIN_BY_ID[id]) errors.push(`${entry.id}: unknown sorting item ${id}`)
  })))

  return errors
}

export function validateCurriculumCoverage() {
  const errors = []
  const initials = new Set(PINYIN_ITEMS.map((entry) => entry.initial).filter(Boolean))
  const finals = new Set(PINYIN_ITEMS.map((entry) => entry.final))
  const whole = new Set(PINYIN_ITEMS.filter((entry) => entry.whole).map((entry) => stripTone(entry.numbered)))
  const tones = new Set(PINYIN_ITEMS.map((entry) => entry.tone))

  if (PINYIN_ITEMS.length < 200) errors.push(`pinyin catalog needs at least 200 items; found ${PINYIN_ITEMS.length}`)
  if (WORD_ITEMS.length < 80) errors.push(`word catalog needs at least 80 items; found ${WORD_ITEMS.length}`)
  if (SENTENCE_ITEMS.length < 35) errors.push(`sentence catalog needs at least 35 items; found ${SENTENCE_ITEMS.length}`)
  if (SPELLING_CASES.length < 20) errors.push(`spelling catalog needs at least 20 items; found ${SPELLING_CASES.length}`)
  REQUIRED_INITIALS.forEach((initial) => { if (!initials.has(initial)) errors.push(`missing initial coverage: ${initial}`) })
  REQUIRED_FINALS.forEach((final) => { if (!finals.has(final)) errors.push(`missing final coverage: ${final}`) })
  REQUIRED_WHOLE.forEach((syllable) => { if (!whole.has(syllable)) errors.push(`missing whole-syllable coverage: ${syllable}`) })
  ;[0, 1, 2, 3, 4].forEach((tone) => { if (!tones.has(tone)) errors.push(`missing tone coverage: ${tone}`) })
  return errors
}
