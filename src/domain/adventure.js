import { MOUTH_SHAPE_BY_ID, PINYIN_BY_ID, SENTENCE_BY_ID, SORT_CASE_BY_ID, SPELLING_CASES, WORD_BY_ID } from '../content/pinyinContent.js'
import { COMPANION_MEMORIES, REPLAY_EVENTS, STORY_BY_SCENE } from '../content/storyContent.js'
import { completedRegionCount, isRegionUnlocked, REGIONS, REGION_BY_ID, regionProgress, SCENE_BY_ID } from '../content/sceneContent.js'
import { createJourneyChallenges, createSynthesisChallenge, GAME_IDS, hashString, normalizeGameResult } from './training.js'
import { normalizeMasteryRecord, updateMastery } from './mastery.js'

export const PROGRESS_VERSION = 2
export const STORAGE_KEY = 'pinyin-trails-progress-v1'

const DIFFICULTIES = new Set(['start', 'bridge', 'solidify'])
const RUN_STAGES = new Set(['story', 'choice', 'challenge', 'interlude', 'synthesis', 'reward'])
const GAME_ID_SET = new Set(GAME_IDS)
const SPELLING_CASE_IDS = new Set(SPELLING_CASES.map((entry) => entry.id))
const COMPANION_IDS = new Set(REGIONS.map((entry) => entry.companionId))

function clamp(value, min, max, fallback = min) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? Math.max(min, Math.min(max, numeric)) : fallback
}

function uniqueKnown(values, known) {
  return [...new Set(Array.isArray(values) ? values.filter((id) => known.has(id)) : [])]
}

function emptyRegions() {
  return Object.fromEntries(REGIONS.map((entry) => [entry.id, { completedNodes: 0 }]))
}

export function emptyProgress() {
  return {
    version: PROGRESS_VERSION,
    profile: { difficulty: 'bridge' },
    settings: {
      reducedMotion: false,
      bgmEnabled: true,
      bgmVolume: 0.18,
      pronunciationEnabled: true,
      pronunciationVolume: 0.9,
    },
    adventure: {
      currentRegionId: REGIONS[0].id,
      regions: emptyRegions(),
      activeRun: null,
      completedRunIds: [],
      choices: {},
      discoveries: [],
      companions: { unlockedIds: [REGIONS[0].companionId], selectedId: REGIONS[0].companionId, memories: [], assistedItems: [] },
      replayCounts: {},
    },
    mastery: {},
    sessions: [],
  }
}

function normalizeSettings(value = {}) {
  return {
    reducedMotion: value.reducedMotion === true,
    bgmEnabled: value.bgmEnabled !== false,
    bgmVolume: clamp(value.bgmVolume, 0, 1, 0.18),
    pronunciationEnabled: value.pronunciationEnabled !== false,
    pronunciationVolume: clamp(value.pronunciationVolume, 0, 1, 0.9),
  }
}

function validChallenge(challenge) {
  if (!challenge || typeof challenge.id !== 'string' || !GAME_ID_SET.has(challenge.game) || !Number.isInteger(challenge.nodeIndex)) return false
  if (!PINYIN_BY_ID[challenge.targetId] || !Array.isArray(challenge.optionIds)) return false
  if (challenge.game === 'spelling-repair' && !SPELLING_CASE_IDS.has(challenge.spellingCaseId)) return false
  if (challenge.game === 'word-team' && !WORD_BY_ID[challenge.wordId]) return false
  if (challenge.game === 'syllable-beats' && !WORD_BY_ID[challenge.wordId]) return false
  if (challenge.game === 'sentence-echo' && !SENTENCE_BY_ID[challenge.sentenceId]) return false
  if (challenge.game === 'mouth-shape-match' && !MOUTH_SHAPE_BY_ID[challenge.mouthShapeId]) return false
  if (challenge.game === 'sound-sort' && !SORT_CASE_BY_ID[challenge.sortCaseId]) return false
  return true
}

function normalizeActiveRun(value) {
  if (!value || typeof value !== 'object') return null
  const scene = SCENE_BY_ID[value.sceneId]
  const region = scene ? REGION_BY_ID[scene.regionId] : null
  if (typeof value.id !== 'string' || !scene || !region || value.nodeIndex !== scene.order || !RUN_STAGES.has(value.stage)) return null
  if (!STORY_BY_SCENE[scene.id] || !value.story || value.story.sceneId !== scene.id || !Number.isInteger(value.story.lineCount) || value.story.lineCount < 1 || !Array.isArray(value.story.choiceOptionIds)) return null
  if (!Array.isArray(value.challenges) || value.challenges.length !== 3 || !value.challenges.every((challenge) => validChallenge(challenge) && challenge.nodeIndex === value.nodeIndex)) return null
  if (!value.synthesis || typeof value.synthesis.id !== 'string' || !Array.isArray(value.synthesis.phases) || value.synthesis.phases.length !== 3) return null
  if (value.synthesis.phases.some((phase) => !GAME_ID_SET.has(phase.game) || !PINYIN_BY_ID[phase.targetId])) return null

  const regionId = value.regionId || region.id
  if (regionId !== region.id) return null
  return {
    ...value,
    regionId,
    companionId: COMPANION_IDS.has(value.companionId) ? value.companionId : REGIONS[0].companionId,
    challengeIndex: Math.floor(clamp(value.challengeIndex, 0, 2, 0)),
    lineIndex: Math.floor(clamp(value.lineIndex, 0, Math.max(0, value.story.lineCount - 1), 0)),
    challenges: value.challenges.map((challenge) => ({ ...challenge, regionId, companionId: COMPANION_IDS.has(challenge.companionId) ? challenge.companionId : COMPANION_IDS.has(value.companionId) ? value.companionId : REGIONS[0].companionId })),
    results: Array.isArray(value.results) ? value.results.slice(0, 4) : [],
    assistedItemIds: uniqueKnown(value.assistedItemIds, new Set(Object.keys(PINYIN_BY_ID))),
  }
}

function normalizeRegions(adventure) {
  const legacyCompleted = Math.floor(clamp(adventure.completedNodes, 0, 7, 0))
  return Object.fromEntries(REGIONS.map((entry) => {
    const raw = adventure.regions?.[entry.id]
    const completedNodes = raw && typeof raw === 'object'
      ? Math.floor(clamp(raw.completedNodes, 0, 7, 0))
      : entry.order === 0 ? legacyCompleted : 0
    return [entry.id, { completedNodes }]
  }))
}

function firstIncompleteUnlockedRegion(adventure) {
  return REGIONS.find((entry) => isRegionUnlocked(adventure, entry.id) && regionProgress(adventure, entry.id).completedNodes < 7)?.id || REGIONS.at(-1).id
}

function normalizeSessions(value) {
  if (!Array.isArray(value)) return []
  return value
    .filter((entry) => entry && typeof entry.id === 'string' && Number.isFinite(Date.parse(entry.completedAt)))
    .map((entry) => ({ ...entry, regionId: REGION_BY_ID[entry.regionId] ? entry.regionId : SCENE_BY_ID[entry.nodeId]?.regionId || REGIONS[0].id }))
    .slice(-400)
}

export function normalizeProgress(value) {
  const fallback = emptyProgress()
  if (!value || typeof value !== 'object') return fallback
  const adventureValue = value.adventure && typeof value.adventure === 'object' ? value.adventure : {}
  const regions = normalizeRegions(adventureValue)
  const regionAdventure = { regions }
  const discoveryIds = new Set(REGIONS.flatMap((entry) => entry.nodes.map((scene) => scene.discovery.id)))
  const memoryIds = new Set(COMPANION_MEMORIES.map((memory) => memory.id))
  const itemIds = new Set(Object.keys(PINYIN_BY_ID))
  const choices = Object.fromEntries(Object.entries(adventureValue.choices || {}).filter(([sceneId, choiceId]) => STORY_BY_SCENE[sceneId]?.choice.options.some((option) => option.id === choiceId)))
  const replayCounts = Object.fromEntries(Object.entries(adventureValue.replayCounts || {}).filter(([sceneId]) => SCENE_BY_ID[sceneId]).map(([sceneId, count]) => [sceneId, Math.max(0, Math.floor(Number(count) || 0))]))
  const mastery = Object.fromEntries(Object.entries(value.mastery || {}).flatMap(([id, entry]) => {
    const normalized = itemIds.has(id) ? normalizeMasteryRecord(entry) : null
    return normalized ? [[id, normalized]] : []
  }))

  const legacyCompanion = adventureValue.companion && typeof adventureValue.companion === 'object' ? adventureValue.companion : {}
  const companionsValue = adventureValue.companions && typeof adventureValue.companions === 'object' ? adventureValue.companions : legacyCompanion
  const completedCompanions = REGIONS.filter((entry) => regions[entry.id].completedNodes >= 7).map((entry) => entry.companionId)
  const unlockedIds = uniqueKnown([REGIONS[0].companionId, ...(companionsValue.unlockedIds || []), ...completedCompanions], COMPANION_IDS)
  const selectedId = unlockedIds.includes(companionsValue.selectedId) ? companionsValue.selectedId : REGIONS[0].companionId
  const currentCandidate = REGION_BY_ID[adventureValue.currentRegionId] && isRegionUnlocked(regionAdventure, adventureValue.currentRegionId)
    ? adventureValue.currentRegionId
    : firstIncompleteUnlockedRegion(regionAdventure)

  return {
    version: PROGRESS_VERSION,
    profile: { difficulty: DIFFICULTIES.has(value.profile?.difficulty) ? value.profile.difficulty : 'bridge' },
    settings: normalizeSettings(value.settings),
    adventure: {
      currentRegionId: currentCandidate,
      regions,
      activeRun: normalizeActiveRun(adventureValue.activeRun),
      completedRunIds: uniqueKnown(adventureValue.completedRunIds, new Set((adventureValue.completedRunIds || []).filter((id) => typeof id === 'string'))).slice(-250),
      choices,
      discoveries: uniqueKnown(adventureValue.discoveries, discoveryIds),
      companions: {
        unlockedIds,
        selectedId,
        memories: uniqueKnown(companionsValue.memories, memoryIds).filter((id) => {
          const memory = COMPANION_MEMORIES.find((entry) => entry.id === id)
          return memory && regions[memory.regionId]?.completedNodes >= memory.unlockAt
        }),
        assistedItems: uniqueKnown(companionsValue.assistedItems, itemIds).slice(-100),
      },
      replayCounts,
    },
    mastery,
    sessions: normalizeSessions(value.sessions),
  }
}

export function setCurrentRegion(progressValue, regionId) {
  const progress = normalizeProgress(progressValue)
  if (!isRegionUnlocked(progress.adventure, regionId)) return progress
  return { ...progress, adventure: { ...progress.adventure, currentRegionId: regionId } }
}

export function selectCompanion(progressValue, companionId) {
  const progress = normalizeProgress(progressValue)
  if (!progress.adventure.companions.unlockedIds.includes(companionId)) return progress
  return { ...progress, adventure: { ...progress.adventure, companions: { ...progress.adventure.companions, selectedId: companionId } } }
}

export function createAdventureRun(progressValue, options = {}) {
  const progress = normalizeProgress(progressValue)
  const requestedRegionId = options.regionId || progress.adventure.currentRegionId
  const region = isRegionUnlocked(progress.adventure, requestedRegionId) ? REGION_BY_ID[requestedRegionId] : REGIONS[0]
  const completedNodes = regionProgress(progress.adventure, region.id).completedNodes
  const requestedNode = Number.isInteger(options.nodeIndex) ? options.nodeIndex : completedNodes
  const nodeIndex = Math.max(0, Math.min(region.nodes.length - 1, requestedNode))
  const replay = options.replay === true || nodeIndex < completedNodes || completedNodes >= region.nodes.length
  const scene = region.nodes[nodeIndex]
  const now = options.now || new Date().toISOString()
  const replayCount = progress.adventure.replayCounts[scene.id] || 0
  const seed = Number.isFinite(options.seed) ? Math.floor(options.seed) : Math.abs(hashString(`${region.id}-${scene.id}-${completedNodes}-${replayCount}-${now.slice(0, 10)}`))
  const companionId = progress.adventure.companions.selectedId
  const assist = true
  const challenges = createJourneyChallenges({
    regionId: region.id,
    nodeIndex,
    mastery: progress.mastery,
    difficulty: progress.profile.difficulty,
    seed,
    assist,
    companionId,
    now,
  })
  const story = STORY_BY_SCENE[scene.id]
  if (!story) return null
  const regionalReplayEvents = REPLAY_EVENTS.filter((event) => event.regionId === region.id)
  const replayEvent = replay ? regionalReplayEvents[Math.abs(seed + replayCount) % regionalReplayEvents.length] : null

  return {
    id: `run-${region.id}-${scene.id}-${Math.abs(seed)}-${Math.abs(hashString(now))}`,
    seed,
    regionId: region.id,
    nodeIndex,
    sceneId: scene.id,
    companionId,
    replay,
    canEarnProgress: !replay && nodeIndex === completedNodes,
    stage: 'story',
    lineIndex: 0,
    challengeIndex: 0,
    choice: null,
    challenges,
    synthesis: createSynthesisChallenge(challenges, seed + 701),
    results: [],
    assistedItemIds: [],
    startedAt: now,
    story: {
      sceneId: scene.id,
      lineCount: replay ? 1 : story.lines.length,
      choiceOptionIds: story.choice.options.map((option) => option.id),
      replayEventId: replayEvent?.id || null,
    },
  }
}

export function adventureReducer(run, action) {
  if (!run || !action || !RUN_STAGES.has(run.stage)) return run
  switch (action.type) {
    case 'advance-story': {
      if (run.stage !== 'story') return run
      if (run.lineIndex < run.story.lineCount - 1) return { ...run, lineIndex: run.lineIndex + 1 }
      return { ...run, stage: 'choice' }
    }
    case 'choose-story': {
      if (run.stage !== 'choice' || !run.story.choiceOptionIds.includes(action.optionId)) return run
      return { ...run, stage: 'challenge', choice: action.optionId, challengeIndex: 0 }
    }
    case 'complete-challenge': {
      if (run.stage !== 'challenge') return run
      const challenge = run.challenges[run.challengeIndex]
      const result = normalizeGameResult(action.result, challenge.id)
      if (!result || result.game !== challenge.game) return run
      const nextResults = [...run.results, result]
      const assistedItemIds = uniqueKnown([...run.assistedItemIds, ...(action.assistedItemIds || [])], new Set(Object.keys(PINYIN_BY_ID)))
      if (run.challengeIndex === run.challenges.length - 1) return { ...run, stage: 'synthesis', results: nextResults, assistedItemIds }
      return { ...run, stage: 'interlude', results: nextResults, assistedItemIds }
    }
    case 'continue-interlude':
      if (run.stage !== 'interlude') return run
      return { ...run, stage: 'challenge', challengeIndex: run.challengeIndex + 1 }
    case 'complete-synthesis': {
      if (run.stage !== 'synthesis') return run
      const result = normalizeGameResult(action.result, run.synthesis.id)
      if (!result || result.game !== 'synthesis') return run
      return { ...run, stage: 'reward', results: [...run.results, result] }
    }
    default:
      return run
  }
}

export function storeActiveRun(progressValue, run) {
  const progress = normalizeProgress(progressValue)
  return { ...progress, adventure: { ...progress.adventure, activeRun: run } }
}

function sessionFromResult(run, result, completedAt, index) {
  return {
    id: `${run.id}-${index + 1}`,
    runId: run.id,
    regionId: run.regionId,
    nodeId: run.sceneId,
    game: result.game,
    challengeId: result.challengeId,
    correct: result.correct,
    attempts: result.attempts,
    mistakes: result.mistakes,
    accuracy: result.attempts ? result.correct / result.attempts : 0,
    durationMs: result.durationMs,
    itemResults: result.itemResults,
    replay: run.replay,
    completedAt,
  }
}

export function completeJourney(progressValue, run, completedAt = new Date().toISOString()) {
  const progress = normalizeProgress(progressValue)
  const scene = run ? SCENE_BY_ID[run.sceneId] : null
  const region = scene ? REGION_BY_ID[scene.regionId] : null
  if (!run || !region || run.regionId !== region.id || run.stage !== 'reward') return { progress, reward: null }
  if (progress.adventure.completedRunIds.includes(run.id)) {
    return { progress: { ...progress, adventure: { ...progress.adventure, activeRun: null } }, reward: { earned: false, duplicate: true } }
  }
  if (progress.adventure.activeRun?.id !== run.id) return { progress, reward: null }

  const sessions = run.results.map((result, index) => sessionFromResult(run, result, completedAt, index))
  const itemResults = sessions.flatMap((session) => session.itemResults)
  const previousCompleted = regionProgress(progress.adventure, region.id).completedNodes
  const earned = run.canEarnProgress && !run.replay && previousCompleted === run.nodeIndex
  const regionCompletedNodes = earned ? Math.min(region.nodes.length, previousCompleted + 1) : previousCompleted
  const regionFinishedNow = earned && previousCompleted < region.nodes.length && regionCompletedNodes >= region.nodes.length
  const nextRegion = regionFinishedNow ? REGIONS[region.order + 1] : null
  const unlockedCompanionId = regionFinishedNow && region.order > 0 ? region.companionId : null
  const replayCounts = run.replay
    ? { ...progress.adventure.replayCounts, [scene.id]: (progress.adventure.replayCounts[scene.id] || 0) + 1 }
    : progress.adventure.replayCounts
  const regions = { ...progress.adventure.regions, [region.id]: { completedNodes: regionCompletedNodes } }
  const memories = COMPANION_MEMORIES
    .filter((memory) => regions[memory.regionId]?.completedNodes >= memory.unlockAt)
    .map((memory) => memory.id)
  const unlockedIds = unlockedCompanionId
    ? [...new Set([...progress.adventure.companions.unlockedIds, unlockedCompanionId])]
    : progress.adventure.companions.unlockedIds

  const next = {
    ...progress,
    adventure: {
      ...progress.adventure,
      currentRegionId: nextRegion?.id || region.id,
      regions,
      activeRun: null,
      completedRunIds: [...progress.adventure.completedRunIds, run.id].slice(-250),
      choices: run.choice ? { ...progress.adventure.choices, [scene.id]: run.choice } : progress.adventure.choices,
      discoveries: earned ? [...new Set([...progress.adventure.discoveries, scene.discovery.id])] : progress.adventure.discoveries,
      companions: {
        ...progress.adventure.companions,
        unlockedIds,
        memories: [...new Set([...progress.adventure.companions.memories, ...memories])],
        assistedItems: [...new Set([...progress.adventure.companions.assistedItems, ...run.assistedItemIds])].slice(-100),
      },
      replayCounts,
    },
    mastery: updateMastery(progress.mastery, itemResults, completedAt),
    sessions: [...progress.sessions, ...sessions].slice(-400),
  }

  return {
    progress: next,
    reward: {
      earned,
      duplicate: false,
      regionId: region.id,
      sceneId: scene.id,
      discovery: earned ? scene.discovery : null,
      completedNodes: regionCompletedNodes,
      regionCompletedNodes,
      completedRegions: completedRegionCount(next.adventure),
      nextRegionId: nextRegion?.id || null,
      worldComplete: completedRegionCount(next.adventure) >= REGIONS.length,
      unlockedCompanionId,
      unlockedMemories: memories.filter((id) => !progress.adventure.companions.memories.includes(id)),
    },
  }
}
