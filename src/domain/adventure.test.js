import test from 'node:test'
import assert from 'node:assert/strict'
import { adventureReducer, completeJourney, createAdventureRun, emptyProgress, normalizeProgress, storeActiveRun } from './adventure.js'

function resultFor(challenge, game = challenge.game) {
  return {
    challengeId: challenge.id,
    game,
    correct: 1,
    attempts: 1,
    mistakes: 0,
    durationMs: 900,
    itemResults: [{ itemId: challenge.targetId, correctFirstTry: true, attempts: 1, durationMs: 900 }],
  }
}

function finishRun(started) {
  let run = started
  while (run.stage === 'story') run = adventureReducer(run, { type: 'advance-story' })
  run = adventureReducer(run, { type: 'choose-story', optionId: run.story.choiceOptionIds[0] })
  run.challenges.forEach((challenge, index) => {
    run = adventureReducer(run, { type: 'complete-challenge', result: resultFor(challenge) })
    if (index < run.challenges.length - 1) run = adventureReducer(run, { type: 'continue-interlude' })
  })
  return adventureReducer(run, { type: 'complete-synthesis', result: {
    challengeId: run.synthesis.id,
    game: 'synthesis',
    correct: run.synthesis.phases.length,
    attempts: run.synthesis.phases.length,
    mistakes: 0,
    durationMs: 1800,
    itemResults: run.synthesis.phases.map((phase) => ({ itemId: phase.targetId, correctFirstTry: true, attempts: 1, durationMs: 600 })),
  } })
}

test('normalization defaults malformed data, clamps settings, and is idempotent', () => {
  const normalized = normalizeProgress({ settings: { bgmVolume: 9 }, adventure: { completedNodes: 99 }, sessions: 'bad' })
  assert.equal(normalized.settings.bgmVolume, 1)
  assert.equal(normalized.adventure.completedNodes, 7)
  assert.deepEqual(normalizeProgress(normalized), normalized)
})

test('a materialized active run survives normalization without rerolling', () => {
  const progress = emptyProgress()
  const run = createAdventureRun(progress, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  const stored = storeActiveRun(progress, run)
  assert.deepEqual(normalizeProgress(stored).adventure.activeRun, run)
})

test('normalization rejects an unknown game in an otherwise plausible active run', () => {
  const progress = emptyProgress()
  const run = createAdventureRun(progress, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  run.challenges[0] = { ...run.challenges[0], game: 'unknown-game' }
  assert.equal(normalizeProgress(storeActiveRun(progress, run)).adventure.activeRun, null)
})

test('reducer guards stages and expected challenge ids', () => {
  const run = createAdventureRun(emptyProgress(), { seed: 7, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(adventureReducer(run, { type: 'complete-challenge', result: {} }), run)
  let atChoice = run
  while (atChoice.stage === 'story') atChoice = adventureReducer(atChoice, { type: 'advance-story' })
  const atGame = adventureReducer(atChoice, { type: 'choose-story', optionId: atChoice.story.choiceOptionIds[0] })
  const stale = { ...resultFor(atGame.challenges[0]), challengeId: 'stale' }
  assert.equal(adventureReducer(atGame, { type: 'complete-challenge', result: stale }), atGame)
  const wrongGame = { ...resultFor(atGame.challenges[0]), game: 'tone-trace' }
  assert.equal(adventureReducer(atGame, { type: 'complete-challenge', result: wrongGame }), atGame)
})

test('mainline completion advances once and duplicate completion cannot reward twice', () => {
  const progress = emptyProgress()
  const finished = finishRun(createAdventureRun(progress, { seed: 91, now: '2026-07-16T12:00:00.000Z' }))
  assert.equal(finished.stage, 'reward')
  const first = completeJourney(storeActiveRun(progress, finished), finished, '2026-07-16T12:05:00.000Z')
  assert.equal(first.reward.earned, true)
  assert.equal(first.progress.adventure.completedNodes, 1)
  assert.equal(first.progress.sessions.length, 4)
  const duplicate = completeJourney(first.progress, finished, '2026-07-16T12:06:00.000Z')
  assert.equal(duplicate.reward.duplicate, true)
  assert.equal(duplicate.progress.adventure.completedNodes, 1)
  assert.equal(duplicate.progress.sessions.length, 4)
})

test('replay updates sessions without advancing the mainline', () => {
  const initial = emptyProgress()
  initial.adventure.completedNodes = 1
  const replay = finishRun(createAdventureRun(initial, { nodeIndex: 0, replay: true, seed: 12, now: '2026-07-16T12:00:00.000Z' }))
  const completed = completeJourney(storeActiveRun(initial, replay), replay, '2026-07-16T12:05:00.000Z')
  assert.equal(completed.reward.earned, false)
  assert.equal(completed.progress.adventure.completedNodes, 1)
  assert.equal(completed.progress.adventure.replayCounts['echo-gate'], 1)
})

test('completion rejects a reward run that is not the persisted active run', () => {
  const progress = emptyProgress()
  const finished = finishRun(createAdventureRun(progress, { seed: 91, now: '2026-07-16T12:00:00.000Z' }))
  const rejected = completeJourney(progress, finished, '2026-07-16T12:05:00.000Z')
  assert.equal(rejected.reward, null)
  assert.equal(rejected.progress.adventure.completedNodes, 0)
})
