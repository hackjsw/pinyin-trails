import { pinyin, polyphonic } from 'pinyin-pro'
import { PINYIN_ITEMS, PINYIN_BY_ID, SPELLING_CASES, WORD_ITEMS } from '../content/pinyinContent.js'
import { isLegalSyllable, markPinyin, segmentSyllable } from './pinyinRules.js'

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

  return errors
}
