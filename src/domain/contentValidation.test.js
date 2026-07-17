import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_ITEMS, SENTENCE_ITEMS, SPELLING_CASES, WORD_ITEMS } from '../content/pinyinContent.js'
import { validateCurriculumCoverage, validatePinyinContent } from './contentValidation.js'

test('reviewed pinyin catalog is internally consistent and cross-checks against pinyin-pro', () => {
  assert.ok(PINYIN_ITEMS.length >= 200)
  assert.ok(WORD_ITEMS.length >= 80)
  assert.ok(SENTENCE_ITEMS.length >= 35)
  assert.ok(SPELLING_CASES.length >= 20)
  assert.deepEqual(validatePinyinContent(), [])
  assert.deepEqual(validateCurriculumCoverage(), [])
})

test('content validation catches a broken marked form and unknown confusion', () => {
  const broken = PINYIN_ITEMS.map((entry, index) => index === 0 ? { ...entry, marked: 'bá', confusions: ['missing9'] } : entry)
  const errors = validatePinyinContent(broken)
  assert.ok(errors.some((error) => error.includes('marked pinyin')))
  assert.ok(errors.some((error) => error.includes('unknown confusion')))
})
