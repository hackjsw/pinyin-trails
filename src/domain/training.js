import { PINYIN_BY_ID, PINYIN_ITEMS, SPELLING_CASES, WORD_ITEMS } from '../content/pinyinContent.js'
import { SCENES } from '../content/sceneContent.js'
import { canAssemblePinyinParts } from './pinyinRules.js'

export const GAME_FAMILIES = Object.freeze({
  'initial-search': { name: '声母驿站', short: '找声母', mark: '声', color: '#b94b3f' },
  'final-match': { name: '韵母流泉', short: '配韵母', mark: '韵', color: '#3f806c' },
  'tone-trace': { name: '四声飞檐', short: '走声调', mark: '调', color: '#d5a63c' },
  'syllable-build': { name: '音节工坊', short: '拼音节', mark: '拼', color: '#69a9bf' },
  'listen-stones': { name: '听音渡河', short: '听一听', mark: '听', color: '#426f8c' },
  'picture-search': { name: '看图寻音', short: '看图找', mark: '图', color: '#7b8d45' },
  'spelling-repair': { name: '拼写纠察', short: '改拼写', mark: '正', color: '#8c5970' },
  'word-team': { name: '词语归队', short: '组词语', mark: '词', color: '#b57632' },
})

export const GAME_IDS = Object.freeze(Object.keys(GAME_FAMILIES))

export const GAME_ROTATIONS = Object.freeze([
  ['initial-search', 'final-match', 'tone-trace'],
  ['syllable-build', 'listen-stones', 'picture-search'],
  ['spelling-repair', 'word-team', 'initial-search'],
  ['final-match', 'tone-trace', 'syllable-build'],
  ['listen-stones', 'picture-search', 'spelling-repair'],
  ['word-team', 'initial-search', 'tone-trace'],
  ['syllable-build', 'final-match', 'word-team'],
].map(Object.freeze))

const GRADE_RANK = Object.freeze({ start: 0, bridge: 1, solidify: 2 })

export function hashString(value) {
  return [...String(value)].reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0)
}

export function seededShuffle(items, suppliedSeed) {
  const result = [...items]
  let seed = Math.abs(Math.floor(suppliedSeed)) || 1
  for (let index = result.length - 1; index > 0; index -= 1) {
    seed = (seed * 16807) % 2147483647
    const target = seed % (index + 1)
    ;[result[index], result[target]] = [result[target], result[index]]
  }
  return result
}

export function validateGameRotation(rotations = GAME_ROTATIONS) {
  if (rotations.length < 3) return false
  if (rotations.some((plan) => plan.length !== 3 || new Set(plan).size !== 3 || plan.some((id) => !GAME_FAMILIES[id]))) return false
  for (let index = 1; index < rotations.length; index += 1) {
    if ([...rotations[index]].sort().join('|') === [...rotations[index - 1]].sort().join('|')) return false
  }
  for (let index = 0; index <= rotations.length - 3; index += 1) {
    if (new Set(rotations.slice(index, index + 3).flat()).size !== GAME_IDS.length) return false
  }
  return true
}

export function gamePlanForNode(nodeIndex) {
  const index = Math.max(0, Math.min(GAME_ROTATIONS.length - 1, Math.floor(nodeIndex)))
  return [...GAME_ROTATIONS[index]]
}

function masteryScore(item, record, nowMs) {
  if (!record) return 80
  const due = Date.parse(record.nextReviewAt || 0) <= nowMs ? 120 : 0
  const mistakes = Math.min(5, record.recentMistakes?.length || 0) * 18
  const lowAccuracy = record.attempts ? Math.round((1 - record.correct / record.attempts) * 45) : 30
  const confusion = item.confusions.some((id) => record.recentMistakes?.some((mistake) => mistake.confusionId === id)) ? 20 : 0
  return due + mistakes + lowAccuracy + confusion
}

export function rankReviewItems(itemIds, mastery = {}, now = new Date().toISOString(), seed = 1, difficulty = 'bridge') {
  const maxRank = GRADE_RANK[difficulty] ?? GRADE_RANK.bridge
  const candidates = itemIds
    .map((id) => PINYIN_BY_ID[id])
    .filter(Boolean)
    .filter((item) => (GRADE_RANK[item.grade] ?? 1) <= maxRank)
  const fallback = candidates.length ? candidates : itemIds.map((id) => PINYIN_BY_ID[id]).filter(Boolean)
  const nowMs = Date.parse(now)
  return [...fallback].sort((left, right) => {
    const score = masteryScore(right, mastery[right.id], nowMs) - masteryScore(left, mastery[left.id], nowMs)
    if (score) return score
    return Math.abs(hashString(`${seed}-${left.id}`)) - Math.abs(hashString(`${seed}-${right.id}`))
  })
}

function optionItems(target, pool, seed, count, isAllowed = null) {
  const allowed = (item) => !isAllowed || isAllowed(item)
  const confusionItems = target.confusions.map((id) => PINYIN_BY_ID[id]).filter((item) => item && allowed(item))
  const remaining = pool.filter((item) => allowed(item) && item.id !== target.id && !confusionItems.some((candidate) => candidate.id === item.id))
  const distractors = seededShuffle([...confusionItems, ...seededShuffle(remaining, seed + 13)], seed + 29).slice(0, count - 1)
  return seededShuffle([target, ...distractors], seed)
}

function chooseSpellingCase(seed, nodeIndex) {
  return SPELLING_CASES[Math.abs(seed + nodeIndex) % SPELLING_CASES.length]
}

function chooseWord(seed, nodeIndex) {
  return WORD_ITEMS[Math.abs(seed * 3 + nodeIndex) % WORD_ITEMS.length]
}

function hasTaughtInitial(item) {
  return Boolean(item?.initial)
}

export function createChallenge({ nodeIndex, game, mastery = {}, difficulty = 'bridge', seed, sequence = 0, assist = false, now }) {
  const scene = SCENES[nodeIndex]
  const ranked = rankReviewItems(scene.focusIds, mastery, now, seed + sequence * 31, difficulty)
  const isAllowed = game === 'syllable-build' ? canAssemblePinyinParts : game === 'initial-search' ? hasTaughtInitial : null
  const eligibleRanked = isAllowed ? ranked.filter(isAllowed) : ranked
  const fallbackItems = isAllowed ? PINYIN_ITEMS.filter(isAllowed) : PINYIN_ITEMS
  const target = eligibleRanked[0] || fallbackItems[0]
  const optionCount = difficulty === 'start' ? 3 : 4
  const options = optionItems(target, eligibleRanked.length >= optionCount ? eligibleRanked : fallbackItems, seed + sequence * 47, optionCount, isAllowed)
  const spelling = game === 'spelling-repair' ? chooseSpellingCase(seed, nodeIndex) : null
  const word = game === 'word-team' ? chooseWord(seed, nodeIndex) : null
  const targetId = spelling ? spelling.itemId : word ? word.syllables[0].itemId : target.id
  const itemIds = spelling
    ? [...new Set([spelling.itemId, ...options.map((item) => item.id)])]
    : word
      ? [...new Set([...word.syllables.map((syllable) => syllable.itemId), ...options.map((item) => item.id)])]
      : options.map((item) => item.id)

  return Object.freeze({
    id: `n${nodeIndex + 1}-${sequence + 1}-${game}-${Math.abs(seed)}`,
    game,
    seed,
    nodeIndex,
    difficulty,
    assist,
    variant: (nodeIndex + sequence) % 3,
    targetId,
    itemIds,
    optionIds: seededShuffle(options.map((item) => item.id), seed + 97),
    spellingCaseId: spelling?.id || null,
    wordId: word?.id || null,
  })
}

export function createJourneyChallenges({ nodeIndex, mastery = {}, difficulty = 'bridge', seed, assist = false, now = new Date().toISOString() }) {
  return gamePlanForNode(nodeIndex).map((game, sequence) => createChallenge({
    nodeIndex,
    game,
    mastery,
    difficulty,
    seed: seed + sequence * 101,
    sequence,
    assist,
    now,
  }))
}

export function createSynthesisChallenge(challenges, seed) {
  const phases = challenges.slice(0, 3).map((challenge, index) => ({
    id: `${challenge.id}-s${index + 1}`,
    game: challenge.game,
    targetId: challenge.targetId,
    optionIds: challenge.optionIds,
    spellingCaseId: challenge.spellingCaseId,
    wordId: challenge.wordId,
  }))
  return Object.freeze({ id: `synthesis-${Math.abs(seed)}`, game: 'synthesis', seed, phases })
}

export function normalizeGameResult(result, expectedChallengeId) {
  if (!result || result.challengeId !== expectedChallengeId) return null
  const attempts = Math.max(1, Math.floor(Number(result.attempts) || 1))
  const mistakes = Math.max(0, Math.min(attempts, Math.floor(Number(result.mistakes) || 0)))
  const itemResults = Array.isArray(result.itemResults)
    ? result.itemResults.filter((entry) => PINYIN_BY_ID[entry.itemId]).map((entry) => ({
      itemId: entry.itemId,
      correctFirstTry: entry.correctFirstTry === true,
      attempts: Math.max(1, Math.floor(Number(entry.attempts) || 1)),
      durationMs: Math.max(0, Math.floor(Number(entry.durationMs) || 0)),
      confusionId: PINYIN_BY_ID[entry.confusionId] ? entry.confusionId : null,
    }))
    : []
  return {
    challengeId: expectedChallengeId,
    game: typeof result.game === 'string' ? result.game : 'unknown',
    correct: Math.max(0, Math.floor(Number(result.correct) || 0)),
    attempts,
    mistakes,
    durationMs: Math.max(0, Math.floor(Number(result.durationMs) || 0)),
    itemResults,
  }
}
