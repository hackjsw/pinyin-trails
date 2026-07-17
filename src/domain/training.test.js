import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_BY_ID } from '../content/pinyinContent.js'
import { GAME_IDS, GAME_ROTATIONS, createChallenge, createJourneyChallenges, gamePlanForNode, rankReviewItems, validateGameRotation } from './training.js'

test('seven authored plans use all eight families in every rolling three-node window', () => {
  assert.equal(GAME_IDS.length, 8)
  assert.equal(validateGameRotation(), true)
  for (let index = 0; index <= GAME_ROTATIONS.length - 3; index += 1) {
    assert.equal(new Set(GAME_ROTATIONS.slice(index, index + 3).flat()).size, 8)
  }
  assert.notDeepEqual([...gamePlanForNode(0)].sort(), [...gamePlanForNode(1)].sort())
})

test('challenge creation is deterministic and materializes three distinct games', () => {
  const options = { nodeIndex: 2, mastery: {}, difficulty: 'bridge', seed: 728, now: '2026-07-16T12:00:00.000Z' }
  const first = createJourneyChallenges(options)
  const second = createJourneyChallenges(options)
  assert.deepEqual(first, second)
  assert.equal(new Set(first.map((challenge) => challenge.game)).size, 3)
  assert.equal(new Set(first.map((challenge) => challenge.id)).size, 3)
  first.forEach((challenge) => assert.ok(challenge.itemIds.includes(challenge.targetId)))
})

test('due and recently confused content ranks ahead of mastered content', () => {
  const mastery = {
    ba1: { attempts: 8, correct: 8, streak: 5, recentMistakes: [], nextReviewAt: '2027-01-01T00:00:00.000Z' },
    pa1: { attempts: 3, correct: 1, streak: 0, recentMistakes: [{ at: '2026-07-15T00:00:00.000Z', confusionId: 'ba1' }], nextReviewAt: '2026-07-15T00:00:00.000Z' },
  }
  const ranked = rankReviewItems(['ba1', 'pa1'], mastery, '2026-07-16T12:00:00.000Z', 4)
  assert.equal(ranked[0].id, 'pa1')
})

test('start difficulty keeps bridge content out unless the focused pool would be empty', () => {
  const ranked = rankReviewItems(['ba1', 'pa2'], {}, '2026-07-16T12:00:00.000Z', 4, 'start')
  assert.deepEqual(ranked.map((item) => item.id), ['ba1'])
})

test('syllable assembly never schedules whole or zero-initial items as parts', () => {
  for (let nodeIndex = 0; nodeIndex < 7; nodeIndex += 1) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const challenge = createChallenge({ nodeIndex, game: 'syllable-build', seed, now: '2026-07-16T12:00:00.000Z' })
      assert.equal(PINYIN_BY_ID[challenge.targetId].whole, false, challenge.targetId)
      assert.ok(PINYIN_BY_ID[challenge.targetId].initial, challenge.targetId)
      challenge.optionIds.forEach((id) => {
        assert.equal(PINYIN_BY_ID[id].whole, false, id)
        assert.ok(PINYIN_BY_ID[id].initial, id)
      })
    }
  }
})

test('initial search only schedules items with a taught consonant initial', () => {
  for (let nodeIndex = 0; nodeIndex < 7; nodeIndex += 1) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const challenge = createChallenge({ nodeIndex, game: 'initial-search', seed, now: '2026-07-16T12:00:00.000Z' })
      assert.ok(PINYIN_BY_ID[challenge.targetId].initial, challenge.targetId)
      challenge.optionIds.forEach((id) => assert.ok(PINYIN_BY_ID[id].initial, id))
    }
  }
})
