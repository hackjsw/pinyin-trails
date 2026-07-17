import test from 'node:test'
import assert from 'node:assert/strict'
import { dueItemIds, sevenDayActivity, updateMastery } from './mastery.js'

test('mastery schedules a correct item later and an error for near review', () => {
  const now = '2026-07-16T12:00:00.000Z'
  const first = updateMastery({}, [{ itemId: 'ba1', correctFirstTry: true, durationMs: 1200 }], now)
  const mixed = updateMastery(first, [{ itemId: 'pa1', correctFirstTry: false, durationMs: 2100, confusionId: 'ba1' }], now)
  assert.equal(first.ba1.streak, 1)
  assert.equal(first.ba1.nextReviewAt, '2026-07-17T12:00:00.000Z')
  assert.equal(mixed.pa1.nextReviewAt, '2026-07-16T12:10:00.000Z')
  assert.deepEqual(dueItemIds(mixed, '2026-07-16T12:11:00.000Z'), ['pa1'])
})

test('seven-day chart normalizes even fifty records into a bounded plot', () => {
  const completedAt = '2026-07-16T08:00:00.000Z'
  const sessions = Array.from({ length: 50 }, (_, index) => ({ id: String(index), completedAt }))
  const days = sevenDayActivity(sessions, '2026-07-16T12:00:00.000Z')
  assert.equal(days.length, 7)
  assert.equal(days.at(-1).count, 50)
  assert.equal(days.at(-1).height, 100)
  assert.ok(days.every((day) => day.height >= 0 && day.height <= 100))
})
