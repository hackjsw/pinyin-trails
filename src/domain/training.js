import { MOUTH_SHAPES, PINYIN_BY_ID, PINYIN_ITEMS, SENTENCE_ITEMS, SORT_CASES, SPELLING_CASES, WORD_BY_ID, WORD_ITEMS } from '../content/pinyinContent.js'
import { REGIONS, REGION_BY_ID } from '../content/sceneContent.js'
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
  'mouth-shape-match': { name: '口型镜湖', short: '看口型', mark: '口', color: '#4d947f' },
  'sound-sort': { name: '声韵归巢', short: '分一分', mark: '分', color: '#9a6b3f' },
  'syllable-beats': { name: '拍音竹鼓', short: '拍音节', mark: '拍', color: '#9a4e48' },
  'sentence-echo': { name: '星语传声', short: '传短句', mark: '句', color: '#536f99' },
})

export const GAME_IDS = Object.freeze(Object.keys(GAME_FAMILIES))

function rotationsForPool(pool) {
  return Object.freeze(Array.from({ length: 7 }, (_, nodeIndex) => Object.freeze(
    Array.from({ length: 3 }, (_entry, offset) => pool[(nodeIndex * 3 + offset) % pool.length]),
  )))
}

export const REGION_GAME_ROTATIONS = Object.freeze(Object.fromEntries(REGIONS.map((region) => [region.id, rotationsForPool(region.gamePool)])))
export const GAME_ROTATIONS = REGION_GAME_ROTATIONS[REGIONS[0].id]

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

export function validateGameRotation(rotations = GAME_ROTATIONS, pool = REGIONS[0].gamePool) {
  if (rotations.length < 3) return false
  if (rotations.some((plan) => plan.length !== 3 || new Set(plan).size !== 3 || plan.some((id) => !GAME_FAMILIES[id]))) return false
  for (let index = 1; index < rotations.length; index += 1) {
    if ([...rotations[index]].sort().join('|') === [...rotations[index - 1]].sort().join('|')) return false
  }
  for (let index = 0; index <= rotations.length - 3; index += 1) {
    const covered = new Set(rotations.slice(index, index + 3).flat())
    if (pool.some((id) => !covered.has(id))) return false
  }
  return true
}

export function gamePlanForNode(nodeIndex, regionId = REGIONS[0].id) {
  const rotations = REGION_GAME_ROTATIONS[REGION_BY_ID[regionId] ? regionId : REGIONS[0].id]
  const index = Math.max(0, Math.min(rotations.length - 1, Math.floor(nodeIndex)))
  return [...rotations[index]]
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

function chooseSentence(seed, nodeIndex) {
  return SENTENCE_ITEMS[Math.abs(seed * 5 + nodeIndex) % SENTENCE_ITEMS.length]
}

function chooseSortCase(seed, nodeIndex) {
  return SORT_CASES[Math.abs(seed * 7 + nodeIndex) % SORT_CASES.length]
}

function hasMouthShape(item) {
  return MOUTH_SHAPES.some((shape) => shape.finals.includes(item?.final))
}

function hasTaughtInitial(item) {
  return Boolean(item?.initial)
}

export function createChallenge({ regionId = REGIONS[0].id, nodeIndex, game, mastery = {}, difficulty = 'bridge', seed, sequence = 0, assist = false, companionId = null, now }) {
  const region = REGION_BY_ID[regionId] || REGIONS[0]
  const scene = region.nodes[nodeIndex]
  const ranked = rankReviewItems(scene.focusIds, mastery, now, seed + sequence * 31, difficulty)
  const isAllowed = game === 'syllable-build' ? canAssemblePinyinParts : game === 'initial-search' ? hasTaughtInitial : game === 'mouth-shape-match' ? hasMouthShape : null
  const eligibleRanked = isAllowed ? ranked.filter(isAllowed) : ranked
  const fallbackItems = isAllowed ? PINYIN_ITEMS.filter(isAllowed) : PINYIN_ITEMS
  const target = eligibleRanked[0] || fallbackItems[0]
  const optionCount = difficulty === 'start' ? 3 : 4
  const options = optionItems(target, eligibleRanked.length >= optionCount ? eligibleRanked : fallbackItems, seed + sequence * 47, optionCount, isAllowed)
  const spelling = game === 'spelling-repair' ? chooseSpellingCase(seed, nodeIndex) : null
  const word = game === 'word-team' || game === 'syllable-beats' ? chooseWord(seed, nodeIndex) : null
  const sentence = game === 'sentence-echo' ? chooseSentence(seed, nodeIndex) : null
  const sortCase = game === 'sound-sort' ? chooseSortCase(seed, nodeIndex) : null
  const sentenceFirstWord = sentence ? WORD_BY_ID[sentence.chunks[0].wordId] : null
  const targetId = spelling
    ? spelling.itemId
    : sortCase ? sortCase.categories[0].itemIds[0]
      : sentenceFirstWord ? sentenceFirstWord.syllables[0].itemId
        : word ? word.syllables[0].itemId : target.id
  const targetItem = PINYIN_BY_ID[targetId] || target
  const mouthShape = game === 'mouth-shape-match' ? MOUTH_SHAPES.find((shape) => shape.finals.includes(targetItem.final)) : null
  const itemIds = spelling
    ? [...new Set([spelling.itemId, ...options.map((item) => item.id)])]
    : sortCase
      ? [...new Set(sortCase.categories.flatMap((category) => category.itemIds))]
      : sentence
        ? [...new Set(sentence.chunks.flatMap((chunk) => WORD_BY_ID[chunk.wordId]?.syllables.map((syllable) => syllable.itemId) || []))]
    : word
      ? [...new Set([...word.syllables.map((syllable) => syllable.itemId), ...options.map((item) => item.id)])]
      : options.map((item) => item.id)
  const optionIds = sortCase ? itemIds : seededShuffle(options.map((item) => item.id), seed + 97)

  return Object.freeze({
    id: `${region.id}-n${nodeIndex + 1}-${sequence + 1}-${game}-${Math.abs(seed)}`,
    game,
    seed,
    regionId: region.id,
    nodeIndex,
    difficulty,
    assist,
    companionId,
    variant: (nodeIndex + sequence) % 3,
    targetId,
    itemIds,
    optionIds,
    spellingCaseId: spelling?.id || null,
    wordId: word?.id || null,
    sentenceId: sentence?.id || null,
    mouthShapeId: mouthShape?.id || null,
    sortCaseId: sortCase?.id || null,
  })
}

export function createJourneyChallenges({ regionId = REGIONS[0].id, nodeIndex, mastery = {}, difficulty = 'bridge', seed, assist = false, companionId = null, now = new Date().toISOString() }) {
  return gamePlanForNode(nodeIndex, regionId).map((game, sequence) => createChallenge({
    regionId,
    nodeIndex,
    game,
    mastery,
    difficulty,
    seed: seed + sequence * 101,
    sequence,
    assist,
    companionId,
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
    sentenceId: challenge.sentenceId,
    mouthShapeId: challenge.mouthShapeId,
    sortCaseId: challenge.sortCaseId,
    companionId: challenge.companionId,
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
