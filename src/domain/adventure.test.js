import test from 'node:test'
import assert from 'node:assert/strict'
import {
  adventureReducer,
  completeJourney,
  createAdventureRun,
  emptyProgress,
  normalizeProgress,
  regionStarsEarned,
  selectCompanion,
  storeActiveRun,
  totalStarsEarned,
} from './adventure.js'
import { isRegionUnlocked, REGIONS, regionProgress } from '../content/sceneContent.js'

function resultFor(challenge, game = challenge.game, mistakes = 0) {
  return {
    challengeId: challenge.id,
    game,
    correct: Math.max(1, challenge.waves?.length || 1),
    attempts: Math.max(1, (challenge.waves?.length || 1) + mistakes),
    mistakes,
    durationMs: 900,
    itemResults: [{ itemId: challenge.targetId, correctFirstTry: mistakes === 0, attempts: 1 + mistakes, durationMs: 900 }],
  }
}

function finishRun(started, mistakesPerChallenge = 0) {
  let run = started
  assert.equal(run.stage, 'challenge')
  run.challenges.forEach((challenge) => {
    run = adventureReducer(run, { type: 'complete-challenge', result: resultFor(challenge, challenge.game, mistakesPerChallenge) })
  })
  if (run.boss) {
    assert.equal(run.stage, 'boss')
    run = adventureReducer(run, {
      type: 'complete-boss',
      result: {
        challengeId: run.boss.id,
        game: 'boss',
        correct: 3,
        attempts: 3,
        mistakes: 0,
        durationMs: 1800,
        itemResults: run.boss.targetIds.slice(0, 3).map((itemId) => ({ itemId, correctFirstTry: true, attempts: 1, durationMs: 600 })),
      },
    })
  }
  return run
}

test('normalization defaults malformed data, clamps settings, backfills stars, and is idempotent', () => {
  const normalized = normalizeProgress({ settings: { bgmVolume: 9 }, adventure: { completedNodes: 99 }, sessions: 'bad' })
  assert.equal(normalized.version, 3)
  assert.equal(normalized.settings.bgmVolume, 1)
  assert.equal(regionProgress(normalized.adventure, REGIONS[0].id).completedNodes, 7)
  assert.equal(normalized.adventure.currentRegionId, REGIONS[1].id)
  assert.equal(regionStarsEarned(normalized.adventure, REGIONS[0].id), 14)
  assert.deepEqual(normalizeProgress(normalized), normalized)
})

test('version-one and version-two saves migrate cleanly while clearing legacy activeRun shapes', () => {
  const legacy = {
    version: 1,
    adventure: {
      completedNodes: 3,
      activeRun: { id: 'old-run', stage: 'story', sceneId: 'echo-gate', nodeIndex: 0, challenges: [{ id: 'old', game: 'initial-search' }] },
      completedRunIds: [],
      choices: {},
      discoveries: [],
      companion: { level: 2, memories: [], assistedItems: [] },
      replayCounts: {},
    },
    sessions: [{ id: 'legacy-session', nodeId: 'echo-gate', completedAt: '2026-07-16T12:03:00.000Z' }],
  }
  const migrated = normalizeProgress(legacy)
  assert.equal(migrated.version, 3)
  assert.equal(migrated.adventure.activeRun, null)
  assert.equal(migrated.sessions[0].regionId, REGIONS[0].id)
  assert.equal(regionProgress(migrated.adventure, REGIONS[0].id).completedNodes, 3)
  assert.equal(regionStarsEarned(migrated.adventure, REGIONS[0].id), 6)
  assert.deepEqual(normalizeProgress(migrated), migrated)
})

test('a materialized arcade active run survives normalization without rerolling', () => {
  const progress = emptyProgress()
  const run = createAdventureRun(progress, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(run.stage, 'challenge')
  assert.equal(run.boss, null)
  const stored = storeActiveRun(progress, run)
  assert.deepEqual(normalizeProgress(stored).adventure.activeRun, run)
})

test('selected companion is fixed into a materialized run and skill charges guard usage', () => {
  const progress = emptyProgress()
  progress.adventure.companions.unlockedIds.push(REGIONS[1].companionId)
  const selected = selectCompanion(progress, REGIONS[1].companionId)
  let run = createAdventureRun(selected, { seed: 43, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(run.companionId, REGIONS[1].companionId)
  assert.equal(run.skillCharges, 1)

  run = adventureReducer(run, { type: 'use-companion-skill' })
  assert.equal(run.skillCharges, 0)
  assert.equal(run.skillUsedCount, 1)

  const depleted = adventureReducer(run, { type: 'use-companion-skill' })
  assert.equal(depleted, run)
})

test('normalization rejects an unknown game in an otherwise plausible active run', () => {
  const progress = emptyProgress()
  const run = createAdventureRun(progress, { seed: 42, now: '2026-07-16T12:00:00.000Z' })
  run.challenges[0] = { ...run.challenges[0], game: 'unknown-game' }
  assert.equal(normalizeProgress(storeActiveRun(progress, run)).adventure.activeRun, null)
})

test('reducer guards stages, challenge ids, and combo/skill charging', () => {
  const run = createAdventureRun(emptyProgress(), { seed: 7, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(adventureReducer(run, { type: 'complete-boss', result: {} }), run)

  const stale = { ...resultFor(run.challenges[0]), challengeId: 'stale' }
  assert.equal(adventureReducer(run, { type: 'complete-challenge', result: stale }), run)

  const wrongGame = { ...resultFor(run.challenges[0]), game: 'bamboo-beat' }
  assert.equal(adventureReducer(run, { type: 'complete-challenge', result: wrongGame }), run)

  const afterOne = adventureReducer(run, { type: 'complete-challenge', result: resultFor(run.challenges[0], run.challenges[0].game, 0) })
  assert.equal(afterOne.challengeIndex, 1)
  assert.equal(afterOne.combo, 1)
  assert.equal(afterOne.skillCharges, 2)

  const afterTwo = adventureReducer(afterOne, { type: 'complete-challenge', result: resultFor(run.challenges[1], run.challenges[1].game, 1) })
  assert.equal(afterTwo.combo, 0)
  assert.equal(afterTwo.maxCombo, 1)
})

test('mainline completion advances once with star grading and duplicate completion cannot reward twice', () => {
  const progress = emptyProgress()
  const finished = finishRun(createAdventureRun(progress, { seed: 91, now: '2026-07-16T12:00:00.000Z' }))
  assert.equal(finished.stage, 'reward')
  const first = completeJourney(storeActiveRun(progress, finished), finished, '2026-07-16T12:05:00.000Z')
  assert.equal(first.reward.earned, true)
  assert.equal(first.reward.stars, 3)
  assert.equal(first.reward.nextNodeIndex, 1)
  assert.equal(regionProgress(first.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(first.progress.sessions.length, 3)

  const duplicate = completeJourney(first.progress, finished, '2026-07-16T12:06:00.000Z')
  assert.equal(duplicate.reward.duplicate, true)
  assert.equal(regionProgress(duplicate.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(duplicate.progress.sessions.length, 3)
})

test('replay updates sessions and can upgrade node stars without advancing mainline', () => {
  const initial = emptyProgress()
  initial.adventure.regions[REGIONS[0].id].completedNodes = 1
  initial.adventure.nodeStars['echo-gate'] = 1
  const replay = finishRun(createAdventureRun(initial, { nodeIndex: 0, replay: true, seed: 12, now: '2026-07-16T12:00:00.000Z' }))
  const completed = completeJourney(storeActiveRun(initial, replay), replay, '2026-07-16T12:05:00.000Z')
  assert.equal(completed.reward.earned, false)
  assert.equal(completed.reward.stars, 3)
  assert.equal(completed.reward.bestStars, 3)
  assert.equal(completed.progress.adventure.nodeStars['echo-gate'], 3)
  assert.equal(regionProgress(completed.progress.adventure, REGIONS[0].id).completedNodes, 1)
  assert.equal(completed.progress.adventure.replayCounts['echo-gate'], 1)
})

test('node 7 triggers boss resonance stage and finishing a region unlocks the next region', () => {
  const initial = emptyProgress()
  initial.adventure.regions[REGIONS[0].id].completedNodes = 6
  const run = createAdventureRun(initial, { regionId: REGIONS[0].id, nodeIndex: 6, seed: 19, now: '2026-07-16T12:00:00.000Z' })
  assert.ok(run.boss)
  const finished = finishRun(run)
  const completed = completeJourney(storeActiveRun(initial, finished), finished, '2026-07-16T12:05:00.000Z')
  assert.equal(completed.reward.nextRegionId, REGIONS[1].id)
  assert.equal(completed.progress.adventure.currentRegionId, REGIONS[1].id)
  assert.equal(isRegionUnlocked(completed.progress.adventure, REGIONS[1].id), true)
  assert.equal(isRegionUnlocked(completed.progress.adventure, REGIONS[2].id), false)
})

test('all 35 mainline nodes complete one continuous five-region world with full stars', () => {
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
  assert.equal(totalStarsEarned(progress.adventure), 105)
  assert.equal(progress.adventure.completedRunIds.length, 35)
  assert.equal(progress.adventure.discoveries.length, 35)
  assert.equal(progress.adventure.companions.unlockedIds.length, 5)
  assert.equal(progress.adventure.companions.memories.length, 15)
  assert.equal(progress.sessions.length, 110)
  assert.ok(REGIONS.every((region) => regionProgress(progress.adventure, region.id).completedNodes === 7))
})

test('completion rejects a reward run that is not the persisted active run', () => {
  const progress = emptyProgress()
  const finished = finishRun(createAdventureRun(progress, { seed: 91, now: '2026-07-16T12:00:00.000Z' }))
  const rejected = completeJourney(progress, finished, '2026-07-16T12:05:00.000Z')
  assert.equal(rejected.reward, null)
  assert.equal(regionProgress(rejected.progress.adventure, REGIONS[0].id).completedNodes, 0)
})
