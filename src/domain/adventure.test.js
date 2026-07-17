import test from 'node:test'
import assert from 'node:assert/strict'
import { adventureReducer, completeJourney, createAdventureRun, emptyProgress, normalizeProgress, selectCompanion, storeActiveRun } from './adventure.js'
import { isRegionUnlocked, REGIONS, regionProgress } from '../content/sceneContent.js'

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
  assert.equal(normalized.version, 2)
  assert.equal(normalized.settings.bgmVolume, 1)
  assert.equal(regionProgress(normalized.adventure, REGIONS[0].id).completedNodes, 7)
  assert.equal(normalized.adventure.currentRegionId, REGIONS[1].id)
  assert.deepEqual(normalizeProgress(normalized), normalized)
})

test('version-one active runs and sessions migrate into Wind Chime Valley', () => {
  const current = emptyProgress()
  const run = createAdventureRun(current, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  const legacyRun = {
    ...run,
    regionId: undefined,
    companionId: undefined,
    challenges: run.challenges.map((challenge) => {
      const legacy = { ...challenge }
      delete legacy.regionId
      return legacy
    }),
  }
  const legacy = {
    ...current,
    version: 1,
    adventure: {
      completedNodes: 3,
      activeRun: legacyRun,
      completedRunIds: [],
      choices: {},
      discoveries: [],
      companion: { level: 2, memories: [], assistedItems: [] },
      replayCounts: {},
    },
    sessions: [{ id: 'legacy-session', nodeId: 'echo-gate', completedAt: '2026-07-16T12:03:00.000Z' }],
  }
  const migrated = normalizeProgress(legacy)
  assert.equal(migrated.adventure.activeRun.regionId, REGIONS[0].id)
  assert.ok(migrated.adventure.activeRun.challenges.every((challenge) => challenge.regionId === REGIONS[0].id))
  assert.equal(migrated.sessions[0].regionId, REGIONS[0].id)
  assert.equal(regionProgress(migrated.adventure, REGIONS[0].id).completedNodes, 3)
  assert.deepEqual(normalizeProgress(migrated), migrated)
})

test('a materialized active run survives normalization without rerolling', () => {
  const progress = emptyProgress()
  const run = createAdventureRun(progress, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  const stored = storeActiveRun(progress, run)
  assert.deepEqual(normalizeProgress(stored).adventure.activeRun, run)
})

test('selected companion is fixed into a materialized run and its challenges', () => {
  const progress = emptyProgress()
  progress.adventure.companions.unlockedIds.push(REGIONS[1].companionId)
  const selected = selectCompanion(progress, REGIONS[1].companionId)
  const run = createAdventureRun(selected, { seed: 43, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(run.companionId, REGIONS[1].companionId)
  assert.ok(run.challenges.every((challenge) => challenge.companionId === REGIONS[1].companionId && challenge.assist))
  assert.deepEqual(normalizeProgress(storeActiveRun(selected, run)).adventure.activeRun, run)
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
  assert.equal(regionProgress(first.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(first.progress.sessions.length, 4)
  const duplicate = completeJourney(first.progress, finished, '2026-07-16T12:06:00.000Z')
  assert.equal(duplicate.reward.duplicate, true)
  assert.equal(regionProgress(duplicate.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(duplicate.progress.sessions.length, 4)
})

test('replay updates sessions without advancing the mainline', () => {
  const initial = emptyProgress()
  initial.adventure.regions[REGIONS[0].id].completedNodes = 1
  const replay = finishRun(createAdventureRun(initial, { nodeIndex: 0, replay: true, seed: 12, now: '2026-07-16T12:00:00.000Z' }))
  const completed = completeJourney(storeActiveRun(initial, replay), replay, '2026-07-16T12:05:00.000Z')
  assert.equal(completed.reward.earned, false)
  assert.equal(regionProgress(completed.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(completed.progress.adventure.replayCounts['echo-gate'], 1)
})

test('finishing a region unlocks exactly the next region', () => {
  const initial = emptyProgress()
  initial.adventure.regions[REGIONS[0].id].completedNodes = 6
  const finished = finishRun(createAdventureRun(initial, { regionId: REGIONS[0].id, nodeIndex: 6, seed: 19, now: '2026-07-16T12:00:00.000Z' }))
  const completed = completeJourney(storeActiveRun(initial, finished), finished, '2026-07-16T12:05:00.000Z')
  assert.equal(completed.reward.nextRegionId, REGIONS[1].id)
  assert.equal(completed.progress.adventure.currentRegionId, REGIONS[1].id)
  assert.equal(isRegionUnlocked(completed.progress.adventure, REGIONS[1].id), true)
  assert.equal(isRegionUnlocked(completed.progress.adventure, REGIONS[2].id), false)
})

test('all 35 mainline nodes complete one continuous five-region world', () => {
  let progress = emptyProgress()
  let finalReward = null
  REGIONS.forEach((region, regionIndex) => {
    assert.equal(isRegionUnlocked(progress.adventure, region.id), true, region.id)
    region.nodes.forEach((scene, nodeIndex) => {
      const minute = regionIndex * 7 + nodeIndex
      const startedAt = `2026-07-${String(17 + Math.floor(minute / 24)).padStart(2, '0')}T${String(minute % 24).padStart(2, '0')}:00:00.000Z`
      const completedAt = new Date(Date.parse(startedAt) + 5 * 60_000).toISOString()
      const run = finishRun(createAdventureRun(progress, { regionId: region.id, nodeIndex, seed: 700 + minute, now: startedAt }))
      const completed = completeJourney(storeActiveRun(progress, run), run, completedAt)
      assert.equal(completed.reward.earned, true, scene.id)
      progress = completed.progress
      finalReward = completed.reward
      assert.equal(regionProgress(progress.adventure, region.id).completedNodes, nodeIndex + 1, scene.id)
    })
    assert.ok(progress.adventure.companions.unlockedIds.includes(region.companionId), region.companionId)
  })

  assert.equal(finalReward.worldComplete, true)
  assert.equal(progress.adventure.completedRunIds.length, 35)
  assert.equal(progress.adventure.discoveries.length, 35)
  assert.equal(progress.adventure.companions.unlockedIds.length, 5)
  assert.equal(progress.adventure.companions.memories.length, 15)
  assert.equal(progress.sessions.length, 140)
  assert.ok(REGIONS.every((region) => regionProgress(progress.adventure, region.id).completedNodes === 7))
})

test('completion rejects a reward run that is not the persisted active run', () => {
  const progress = emptyProgress()
  const finished = finishRun(createAdventureRun(progress, { seed: 91, now: '2026-07-16T12:00:00.000Z' }))
  const rejected = completeJourney(progress, finished, '2026-07-16T12:05:00.000Z')
  assert.equal(rejected.reward, null)
  assert.equal(regionProgress(rejected.progress.adventure, REGIONS[0].id).completedNodes, 0)
})
