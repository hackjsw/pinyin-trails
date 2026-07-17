import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_ITEMS } from '../content/pinyinContent.js'
import { validatePinyinContent } from './contentValidation.js'

test('reviewed pinyin catalog is internally consistent and cross-checks against pinyin-pro', () => {
  assert.ok(PINYIN_ITEMS.length >= 48)
  assert.deepEqual(validatePinyinContent(), [])
})

test('content validation catches a broken marked form and unknown confusion', () => {
  const broken = PINYIN_ITEMS.map((entry, index) => index === 0 ? { ...entry, marked: 'bá', confusions: ['missing9'] } : entry)
  const errors = validatePinyinContent(broken)
  assert.ok(errors.some((error) => error.includes('marked pinyin')))
  assert.ok(errors.some((error) => error.includes('unknown confusion')))
})
