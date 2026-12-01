import test from 'node:test'
import assert from 'node:assert/strict'
import { assembleDialSyllable, canAssemblePinyinParts, isLegalSyllable, isWholeSyllable, legalFinalsForInitial, markPinyin, normalizeNumbered, numberedFromMarked, segmentSyllable, stripTone } from './pinyinRules.js'

test('normalizes umlaut input without changing j/q/x written forms', () => {
  assert.equal(normalizeNumbered(' Lu:4 '), 'lü4')
  assert.equal(normalizeNumbered('nv3'), 'nü3')
  assert.equal(normalizeNumbered('JU3'), 'ju3')
})

test('places tone marks by Mandarin orthography including iu and ui', () => {
  assert.equal(markPinyin('qiao2'), 'qiáo')
  assert.equal(markPinyin('liu2'), 'liú')
  assert.equal(markPinyin('gui4'), 'guì')
  assert.equal(markPinyin('lü4'), 'lǜ')
  assert.equal(markPinyin("xi1'an1"), "xī'ān")
  assert.equal(markPinyin('ma5'), 'ma')
})

test('recovers numbered pinyin from a marked syllable', () => {
  assert.equal(numberedFromMarked('qiáo'), 'qiao2')
  assert.equal(numberedFromMarked('nǚ'), 'nü3')
  assert.equal(numberedFromMarked('ma'), 'ma5')
  assert.equal(numberedFromMarked('qǜ'), 'qü4')
  assert.equal(stripTone('qǜ'), 'qü')
})

test('segments j/q/x umlaut finals and zero-initial y/w spellings', () => {
  assert.deepEqual(segmentSyllable('ju3'), { base: 'ju', writtenInitial: 'j', initial: 'j', final: 'ü', tone: 3, whole: false, writtenValid: true })
  assert.equal(segmentSyllable('xue2').final, 'üe')
  assert.equal(segmentSyllable('yu2').final, 'ü')
  assert.equal(segmentSyllable('yun2').final, 'ün')
  assert.equal(segmentSyllable('wan1').final, 'uan')
})

test('recognizes legal written syllables and rejects impossible or misspelled forms', () => {
  ;['ba1', 'lü4', 'ju3', 'xue2', 'yu2', "xi1'an1", 'zhi1', 'ma5'].forEach((value) => assert.equal(isLegalSyllable(value), true, value))
  ;['biong1', 'jü3', 'i1', 'vv3', 'shüi3', 'not-pinyin'].forEach((value) => assert.equal(isLegalSyllable(value), false, value))
})

test('accepts expanded legal piao and nong syllables', () => {
  assert.equal(isLegalSyllable('piao4'), true)
  assert.equal(isLegalSyllable('nong2'), true)
})

test('identifies whole-syllable recognition forms', () => {
  assert.equal(isWholeSyllable('zhi1'), true)
  assert.equal(isWholeSyllable('yue4'), true)
  assert.equal(isWholeSyllable('qiao2'), false)
})

test('part assembly only uses non-whole syllables with a taught initial', () => {
  assert.equal(canAssemblePinyinParts({ initial: 'x', whole: false }), true)
  assert.equal(canAssemblePinyinParts({ initial: '', whole: true }), false)
  assert.equal(canAssemblePinyinParts({ initial: '', whole: false }), false)
})

test('dial assembly handles j/q/x umlaut elision, y/w guides, and illegal combinations', () => {
  const ju = assembleDialSyllable('j', 'ü', 3)
  assert.equal(ju.legal, true)
  assert.equal(ju.numbered, 'ju3')
  assert.equal(ju.marked, 'jǔ')
  assert.equal(ju.hiddenUmlaut, true)

  const yue = assembleDialSyllable('', 'üe', 4)
  assert.equal(yue.legal, true)
  assert.equal(yue.numbered, 'yue4')
  assert.equal(yue.marked, 'yuè')
  assert.equal(yue.leadingGuide, 'y')
  assert.equal(yue.whole, true)

  const wa = assembleDialSyllable('', 'ua', 1)
  assert.equal(wa.legal, true)
  assert.equal(wa.numbered, 'wa1')
  assert.equal(wa.marked, 'wā')
  assert.equal(wa.leadingGuide, 'w')

  const liu = assembleDialSyllable('l', 'iu', 2)
  assert.equal(liu.legal, true)
  assert.equal(liu.marked, 'liú')

  const illegal = assembleDialSyllable('b', 'ü', 1)
  assert.equal(illegal.legal, false)
  assert.equal(illegal.marked, '')
  assert.ok(legalFinalsForInitial('j').includes('ü'))
  assert.ok(!legalFinalsForInitial('b').includes('ü'))
})
