import { PINYIN_BY_ID, PINYIN_ITEMS, SENTENCE_ITEMS, SPELLING_CASES, WORD_BY_ID, WORD_ITEMS } from '../content/pinyinContent.js'
import { REGIONS, REGION_BY_ID } from '../content/sceneContent.js'
import { canAssemblePinyinParts, INITIAL_CALL_SYLLABLE, markPinyin, numberedFromMarked, stripTone } from './pinyinRules.js'

export const TONE_POINTS = Object.freeze({
  0: [[20, 50], [35, 50], [50, 50], [65, 50], [80, 50]],
  1: [[8, 20], [29, 20], [50, 20], [71, 20], [92, 20]],
  2: [[8, 72], [29, 58], [50, 44], [71, 30], [92, 16]],
  3: [[8, 40], [29, 64], [50, 84], [71, 60], [92, 34]],
  4: [[8, 16], [29, 34], [50, 52], [71, 70], [92, 88]],
})

export function interpolateToneY(tone, xPercent) {
  const points = TONE_POINTS[tone] || TONE_POINTS[1]
  if (xPercent <= points[0][0]) return points[0][1]
  if (xPercent >= points[points.length - 1][0]) return points[points.length - 1][1]
  for (let idx = 0; idx < points.length - 1; idx += 1) {
    const [x1, y1] = points[idx]
    const [x2, y2] = points[idx + 1]
    if (xPercent >= x1 && xPercent <= x2) {
      const ratio = (xPercent - x1) / (x2 - x1 || 1)
      return y1 + (y2 - y1) * ratio
    }
  }
  return points[0][1]
}

/**
 * Resolve which tone route in `routeTones` best matches a pointer drag or tap trace (0-100 coordinates).
 */
export function resolveKiteRouteTone(trace, routeTones = [1, 2, 3, 4]) {
  const candidates = routeTones?.length ? routeTones : [1, 2, 3, 4]
  if (!Array.isArray(trace) || trace.length === 0) return candidates[0]

  const first = trace[0]
  const last = trace[trace.length - 1]
  const dx = last.x - first.x
  const dy = last.y - first.y
  const span = Math.hypot(dx, dy)

  if (span < 10) {
    let bestTone = candidates[0]
    let bestDist = Infinity
    for (const tone of candidates) {
      const dist = Math.abs(interpolateToneY(tone, last.x) - last.y)
      if (dist < bestDist) {
        bestDist = dist
        bestTone = tone
      }
    }
    return bestTone
  }

  const maxY = Math.max(...trace.map((pt) => pt.y))
  const dipRise = Math.min(maxY - first.y, maxY - last.y)
  if (dipRise >= 8 && candidates.includes(3)) return 3

  let bestTone = candidates[0]
  let bestScore = Infinity
  const isRising = dy <= -12
  const isFalling = dy >= 12
  const isFlat = Math.abs(dy) < 10 && Math.abs(dx) >= 12

  for (const tone of candidates) {
    const curveDist = trace.reduce((sum, pt) => sum + Math.abs(pt.y - interpolateToneY(tone, pt.x)), 0) / trace.length
    let penalty = 0
    if (isRising && tone !== 2) penalty += 25
    if (isFalling && tone !== 4) penalty += 25
    if (isFlat && tone !== 1 && tone !== 0) penalty += 20
    const score = curveDist + penalty
    if (score < bestScore) {
      bestScore = score
      bestTone = tone
    }
  }
  return bestTone
}

export const GAME_FAMILIES = Object.freeze({
  'sky-kite': { name: '御风纸鸢', short: '御风调', mark: '风', color: '#d5a63c' },
  'lotus-crossing': { name: '荷叶渡河', short: '踏荷叶', mark: '渡', color: '#426f8c' },
  'type-forge': { name: '活字机关坊', short: '拨活字', mark: '活', color: '#3f806c' },
  'bamboo-beat': { name: '竹林击鼓', short: '敲竹鼓', mark: '鼓', color: '#9a4e48' },
  'script-restorer': { name: '声纹修补匠', short: '修声纹', mark: '修', color: '#8c5970' },
  'mist-seeker': { name: '拨云寻音', short: '拨云寻', mark: '云', color: '#7b8d45' },
})

export const GAME_IDS = Object.freeze(Object.keys(GAME_FAMILIES))

const ROTATION_INDICES = Object.freeze([
  [0, 1, 2],
  [3, 4, 5],
  [0, 2, 4],
  [1, 3, 5],
  [0, 1, 4],
  [2, 3, 5],
  [1, 2, 4],
])

function rotationsForPool(pool) {
  return Object.freeze(
    ROTATION_INDICES.map((indices) => Object.freeze(indices.map((idx) => pool[idx % pool.length]))),
  )
}

export const REGION_GAME_ROTATIONS = Object.freeze(
  Object.fromEntries(REGIONS.map((region) => [region.id, rotationsForPool(region.gamePool)])),
)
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

function unique(values) {
  return [...new Set(values.filter((value) => value !== undefined && value !== null))]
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

function buildSkyKiteWave(target, pool, difficulty, seed, waveIndex) {
  const base = stripTone(target.numbered)
  const routeTones = target.tone === 0 ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]
  const markedPool = target.tone === 0 ? [0, 1, 2, 4] : [1, 2, 3, 4]
  const markedOptions = seededShuffle(markedPool.map((tone) => markPinyin(`${base}${tone}`)), seed + 17 + waveIndex * 23)
  return Object.freeze({
    id: `kite-w${waveIndex + 1}`,
    targetId: target.id,
    routeTones: Object.freeze(routeTones),
    markedOptions: Object.freeze(markedOptions),
    optionIds: Object.freeze(optionItems(target, pool, seed + waveIndex * 31, difficulty === 'start' ? 3 : 4).map((item) => item.id)),
  })
}

function buildLotusWave(target, pool, difficulty, seed, waveIndex) {
  const optionCount = difficulty === 'start' ? 3 : 4
  const options = optionItems(target, pool, seed + waveIndex * 43, optionCount)
  return Object.freeze({
    id: `lotus-w${waveIndex + 1}`,
    targetId: target.id,
    optionIds: Object.freeze(options.map((item) => item.id)),
  })
}

function buildTypeForgeWave(target, pool, difficulty, seed, waveIndex) {
  const partCount = difficulty === 'start' ? 3 : 4
  if (!canAssemblePinyinParts(target)) {
    const completeItems = seededShuffle(
      unique([
        target.id,
        ...pool.filter((item) => !canAssemblePinyinParts(item) && item.id !== target.id).map((item) => item.id),
        ...PINYIN_ITEMS.filter((item) => !canAssemblePinyinParts(item) && item.id !== target.id).map((item) => item.id),
      ]).slice(0, partCount),
      seed + waveIndex * 19,
    )
    return Object.freeze({
      id: `forge-w${waveIndex + 1}`,
      targetId: target.id,
      mode: 'whole',
      initials: Object.freeze([]),
      finals: Object.freeze([]),
      tones: Object.freeze([]),
      optionIds: Object.freeze(completeItems),
    })
  }
  const partPool = pool.filter(canAssemblePinyinParts)
  const fallbackPool = PINYIN_ITEMS.filter(canAssemblePinyinParts)
  const initials = seededShuffle(
    unique([target.initial, ...partPool.map((i) => i.initial), ...fallbackPool.map((i) => i.initial)]).slice(0, partCount),
    seed + waveIndex * 11,
  )
  const finals = seededShuffle(
    unique([target.final, ...partPool.map((i) => i.final), ...fallbackPool.map((i) => i.final)]).slice(0, partCount),
    seed + waveIndex * 17,
  )
  const tones = target.tone === 0 ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]
  return Object.freeze({
    id: `forge-w${waveIndex + 1}`,
    targetId: target.id,
    mode: 'parts',
    initials: Object.freeze(initials),
    finals: Object.freeze(finals),
    tones: Object.freeze(tones),
    optionIds: Object.freeze(optionItems(target, partPool.length >= partCount ? partPool : fallbackPool, seed + waveIndex * 37, partCount, canAssemblePinyinParts).map((item) => item.id)),
  })
}

function chooseWordForFocus(focusItems, seed, offset = 0) {
  const focusSet = new Set(focusItems.map((item) => item.id))
  const matched = WORD_ITEMS.filter((word) => word.syllables.some((s) => focusSet.has(s.itemId)))
  const pool = matched.length >= 2 ? matched : WORD_ITEMS
  return pool[Math.abs(seed * 3 + offset) % pool.length]
}

function chooseSentenceForFocus(focusItems, seed, offset = 0) {
  const focusSet = new Set(focusItems.map((item) => item.id))
  const matched = SENTENCE_ITEMS.filter((sentence) =>
    sentence.chunks.some((chunk) => WORD_BY_ID[chunk.wordId]?.syllables.some((s) => focusSet.has(s.itemId))),
  )
  const pool = matched.length >= 1 ? matched : SENTENCE_ITEMS
  return pool[Math.abs(seed * 5 + offset) % pool.length]
}

function buildBambooBeatWave(focusItems, difficulty, regionId, nodeIndex, seed, waveIndex) {
  const useSentence = waveIndex === 1 && difficulty !== 'start' && (regionId === 'star-language-terrace' || nodeIndex >= 3)
  if (useSentence) {
    const sentence = chooseSentenceForFocus(focusItems, seed, waveIndex * 13)
    const chunks = sentence.chunks.map((chunk, index) => ({
      key: `${chunk.wordId}-${index}`,
      wordId: chunk.wordId,
      label: chunk.text,
      itemId: WORD_BY_ID[chunk.wordId]?.syllables[0]?.itemId || focusItems[0].id,
    }))
    const countOptions = seededShuffle(
      unique([chunks.length, Math.max(1, chunks.length - 1), Math.min(4, chunks.length + 1)]),
      seed + waveIndex * 31,
    )
    return Object.freeze({
      id: `beat-w${waveIndex + 1}`,
      mode: 'sentence',
      sentenceId: sentence.id,
      wordId: null,
      targetId: chunks[0].itemId,
      displayText: sentence.text,
      beatCount: chunks.length,
      countOptions: Object.freeze(countOptions),
      correctOrder: Object.freeze(chunks.map((c) => c.key)),
      tiles: Object.freeze(seededShuffle(chunks, seed + waveIndex * 41)),
    })
  }
  const word = chooseWordForFocus(focusItems, seed, waveIndex * 17 + nodeIndex)
  const syllables = word.syllables.map((syllable, index) => {
    const item = PINYIN_BY_ID[syllable.itemId]
    return {
      key: `${syllable.itemId}-${index}`,
      itemId: syllable.itemId,
      label: item.marked,
      hanzi: syllable.hanzi,
    }
  })
  const countOptions = seededShuffle(
    unique([syllables.length, Math.max(1, syllables.length - 1), Math.min(4, syllables.length + 1)]),
    seed + waveIndex * 29,
  )
  return Object.freeze({
    id: `beat-w${waveIndex + 1}`,
    mode: 'word',
    wordId: word.id,
    sentenceId: null,
    targetId: syllables[0].itemId,
    displayText: word.word,
    image: word.image,
    beatCount: syllables.length,
    countOptions: Object.freeze(countOptions),
    correctOrder: Object.freeze(syllables.map((s) => s.key)),
    tiles: Object.freeze(seededShuffle(syllables, seed + waveIndex * 37)),
  })
}

function resolveOrthographyTools(spelling) {
  if (['j-umlaut', 'x-umlaut', 'q-umlaut', 'yun-umlaut'].includes(spelling.id)) return ['hide-dots']
  if (['y-umlaut', 'yu-leading'].includes(spelling.id)) return ['guide-y', 'hide-dots']
  if (spelling.id === 'yi-leading') return ['guide-y']
  if (spelling.id === 'wu-leading') return ['guide-w']
  const tools = []
  if (spelling.correct.startsWith('y') && !spelling.wrong.startsWith('y')) tools.push('guide-y')
  if (spelling.correct.startsWith('w') && !spelling.wrong.startsWith('w')) tools.push('guide-w')
  if (spelling.wrong.includes('ü') && !spelling.correct.includes('ü')) tools.push('hide-dots')
  return tools.length ? tools : ['hide-dots']
}

function buildScriptRestorerWave(spelling, waveIndex) {
  const target = PINYIN_BY_ID[spelling.itemId]
  const sameBase = stripTone(spelling.wrong) === stripTone(spelling.correct)
  if (sameBase) {
    const letters = [...stripTone(spelling.correct)]
    const correctChars = [...spelling.correct.normalize('NFC')]
    const wrongChars = [...spelling.wrong.normalize('NFC')]
    const correctVowelIndex = target.tone === 0 ? -1 : letters.findIndex((ch, idx) => correctChars[idx] !== ch)
    const wrongVowelIndex = letters.findIndex((ch, idx) => wrongChars[idx] !== ch)
    const wrongDigit = Number(numberedFromMarked(spelling.wrong).slice(-1))
    const wrongTone = wrongDigit === 5 ? 0 : wrongDigit
    return Object.freeze({
      id: `script-w${waveIndex + 1}`,
      mode: 'tone-hat',
      spellingCaseId: spelling.id,
      targetId: target.id,
      wrong: spelling.wrong,
      correct: spelling.correct,
      rule: spelling.rule,
      letters: Object.freeze(letters),
      correctVowelIndex,
      correctTone: target.tone,
      wrongVowelIndex,
      wrongTone,
      toneOptions: Object.freeze(target.tone === 0 ? [1, 2, 3, 4, 0] : [1, 2, 3, 4]),
    })
  }
  const requiredTools = resolveOrthographyTools(spelling)
  return Object.freeze({
    id: `script-w${waveIndex + 1}`,
    mode: 'orthography-seal',
    spellingCaseId: spelling.id,
    targetId: target.id,
    wrong: spelling.wrong,
    correct: spelling.correct,
    rule: spelling.rule,
    requiredTools: Object.freeze(requiredTools),
    allTools: Object.freeze(['hide-dots', 'guide-y', 'guide-w']),
  })
}

function buildMistSeekerWave(ranked, difficulty, regionId, seed, waveIndex = 0) {
  const needMatches = difficulty === 'start' ? 2 : 3
  const totalCards = difficulty === 'start' ? 4 : 6
  const lead = ranked[0] || PINYIN_ITEMS[0]

  const candidatesByType = [
    {
      ruleType: 'initial',
      value: lead.initial,
      label: lead.initial ? `找出从 ${lead.initial} 起音的词物` : '',
      match: (item) => Boolean(lead.initial) && item.initial === lead.initial,
    },
    {
      ruleType: 'tone',
      value: lead.tone,
      label: `找出读作${lead.tone === 0 ? '轻' : `${lead.tone} `}声的词物`,
      match: (item) => item.tone === lead.tone,
    },
    {
      ruleType: 'final',
      value: lead.final,
      label: `找出韵母带有 ${lead.final} 的词物`,
      match: (item) => item.final === lead.final,
    },
    {
      ruleType: 'whole',
      value: true,
      label: '找出整体认读音节的词物',
      match: (item) => item.whole === true,
    },
  ]

  let chosenRule = candidatesByType[0]
  if (regionId === 'flow-rhyme-marsh') chosenRule = candidatesByType[2]
  else if (regionId === 'four-tone-city') chosenRule = candidatesByType[1]
  else if (regionId === 'pinyin-workshop' && lead.whole) chosenRule = candidatesByType[3]
  else if (!lead.initial) chosenRule = candidatesByType[1]

  const allPool = unique([...ranked, ...PINYIN_ITEMS])
  let matches = []
  const seenWords = new Set()
  for (const candidate of [chosenRule, ...candidatesByType]) {
    if (!candidate.label) continue
    const found = []
    const words = new Set()
    for (const item of allPool) {
      if (candidate.match(item) && !words.has(item.word)) {
        found.push(item)
        words.add(item.word)
      }
    }
    if (found.length >= needMatches) {
      chosenRule = candidate
      matches = found.slice(0, needMatches)
      matches.forEach((m) => seenWords.add(m.word))
      break
    }
  }

  const distractors = []
  for (const item of seededShuffle(allPool, seed + 53)) {
    if (!chosenRule.match(item) && !seenWords.has(item.word)) {
      distractors.push(item)
      seenWords.add(item.word)
    }
    if (distractors.length >= totalCards - matches.length) break
  }

  const cards = seededShuffle(
    [
      ...matches.map((item) => ({ itemId: item.id, isMatch: true })),
      ...distractors.map((item) => ({ itemId: item.id, isMatch: false })),
    ],
    seed + 61 + waveIndex * 7,
  )

  const cardIds = new Set(cards.map((card) => card.itemId))
  const exampleItem = allPool.find((item) => chosenRule.match(item) && !cardIds.has(item.id) && !seenWords.has(item.word))
    || allPool.find((item) => chosenRule.match(item) && !cardIds.has(item.id))
    || matches[0]
    || lead

  const toneNames = { 0: '轻声', 1: '一声', 2: '二声', 3: '三声', 4: '四声' }
  let clueAudioText = `拨开云雾，听一听读音，找出像「${exampleItem.word}」里的「${exampleItem.hanzi}」一样的词物。`
  if (chosenRule.ruleType === 'initial') {
    const callChar = INITIAL_CALL_SYLLABLE[chosenRule.value] || exampleItem.hanzi
    clueAudioText = `拨开云雾，听一听读音。找出从声母「${callChar}」起音的词物，就像「${exampleItem.word}」里的「${exampleItem.hanzi}」。`
  } else if (chosenRule.ruleType === 'final') {
    clueAudioText = `拨开云雾，听一听读音。找出有相同韵尾的词物，就像「${exampleItem.word}」里的「${exampleItem.hanzi}」。`
  } else if (chosenRule.ruleType === 'tone') {
    clueAudioText = `拨开云雾，听一听读音。找出读作${toneNames[chosenRule.value] || ''}、高低像「${exampleItem.word}」里「${exampleItem.hanzi}」一样的词物。`
  } else if (chosenRule.ruleType === 'whole') {
    clueAudioText = `拨开云雾，听一听读音。找出整体认读音节的词物，就像「${exampleItem.word}」里的「${exampleItem.hanzi}」。`
  }

  return Object.freeze({
    id: `mist-w${waveIndex + 1}`,
    targetId: matches[0]?.id || lead.id,
    clueLabel: chosenRule.label,
    clueValue: chosenRule.value,
    clueAudioText,
    exampleItemId: exampleItem.id,
    ruleType: chosenRule.ruleType,
    matchCount: matches.length,
    cards: Object.freeze(cards),
  })
}

export function createChallenge({
  regionId = REGIONS[0].id,
  nodeIndex,
  game,
  mastery = {},
  difficulty = 'bridge',
  seed,
  sequence = 0,
  assist = false,
  companionId = null,
  now,
}) {
  const region = REGION_BY_ID[regionId] || REGIONS[0]
  const scene = region.nodes[nodeIndex] || region.nodes[0]
  const ranked = rankReviewItems(scene.focusIds, mastery, now, seed + sequence * 31, difficulty)
  const isAllowed = game === 'type-forge' ? canAssemblePinyinParts : null
  const eligibleRanked = isAllowed ? ranked.filter(isAllowed) : ranked
  const fallbackPool = isAllowed ? PINYIN_ITEMS.filter(isAllowed) : PINYIN_ITEMS
  const effectivePool = eligibleRanked.length ? eligibleRanked : fallbackPool
  const optionCount = difficulty === 'start' ? 3 : 4

  let waves = []
  let targetId = effectivePool[0].id

  if (game === 'sky-kite') {
    const waveTargets = [effectivePool[0], effectivePool[1 % effectivePool.length]]
    waves = waveTargets.map((item, idx) => buildSkyKiteWave(item, effectivePool, difficulty, seed + sequence * 19, idx))
    targetId = waveTargets[0].id
  } else if (game === 'lotus-crossing') {
    const waveTargets = [0, 1, 2].map((idx) => effectivePool[idx % effectivePool.length])
    waves = waveTargets.map((item, idx) => buildLotusWave(item, effectivePool, difficulty, seed + sequence * 23, idx))
    targetId = waveTargets[0].id
  } else if (game === 'type-forge') {
    const waveTargets = [effectivePool[0], effectivePool[1 % effectivePool.length]]
    waves = waveTargets.map((item, idx) => buildTypeForgeWave(item, effectivePool, difficulty, seed + sequence * 29, idx))
    targetId = waveTargets[0].id
  } else if (game === 'bamboo-beat') {
    waves = [0, 1].map((idx) => buildBambooBeatWave(ranked, difficulty, region.id, nodeIndex, seed + sequence * 37, idx))
    targetId = waves[0].targetId
  } else if (game === 'script-restorer') {
    const toneHatCases = SPELLING_CASES.filter((c) => stripTone(c.wrong) === stripTone(c.correct))
    const sealCases = SPELLING_CASES.filter((c) => stripTone(c.wrong) !== stripTone(c.correct))
    const first = toneHatCases[Math.abs(seed + nodeIndex) % toneHatCases.length]
    const second = sealCases[Math.abs(seed * 3 + nodeIndex + sequence) % sealCases.length]
    waves = [buildScriptRestorerWave(first, 0), buildScriptRestorerWave(second, 1)]
    targetId = waves[0].targetId
  } else if (game === 'mist-seeker') {
    const wave = buildMistSeekerWave(ranked, difficulty, region.id, seed + sequence * 41, 0)
    waves = [wave]
    targetId = wave.targetId
  }

  const targetItem = PINYIN_BY_ID[targetId] || effectivePool[0]
  const options = optionItems(targetItem, effectivePool.length >= optionCount ? effectivePool : fallbackPool, seed + sequence * 47, optionCount, isAllowed)
  const waveItemIds = waves.flatMap((wave) => {
    if (wave.cards) return wave.cards.filter((c) => c.isMatch).map((c) => c.itemId)
    if (wave.wordId && WORD_BY_ID[wave.wordId]) return WORD_BY_ID[wave.wordId].syllables.map((s) => s.itemId)
    if (wave.sentenceId && wave.tiles) return wave.tiles.map((t) => t.itemId)
    return wave.targetId ? [wave.targetId] : []
  })
  const itemIds = unique([targetId, ...waveItemIds, ...options.map((item) => item.id)])
  const optionIds = seededShuffle(options.map((item) => item.id), seed + 97)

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
    waves: Object.freeze(waves),
  })
}

export function createJourneyChallenges({
  regionId = REGIONS[0].id,
  nodeIndex,
  mastery = {},
  difficulty = 'bridge',
  seed,
  assist = false,
  companionId = null,
  now = new Date().toISOString(),
}) {
  return gamePlanForNode(nodeIndex, regionId).map((game, sequence) =>
    createChallenge({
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
    }),
  )
}

export function createBossChallenge({
  regionId = REGIONS[0].id,
  nodeIndex = 6,
  challenges = [],
  mastery = {},
  difficulty = 'bridge',
  seed,
  now = new Date().toISOString(),
}) {
  const region = REGION_BY_ID[regionId] || REGIONS[0]
  const scene = region.nodes[nodeIndex] || region.nodes[region.nodes.length - 1]
  const ranked = rankReviewItems(scene.focusIds, mastery, now, seed + 503, difficulty)
  const partsPool = ranked.filter(canAssemblePinyinParts)
  const kiteItem = ranked[0] || PINYIN_ITEMS[0]
  const forgeItem = partsPool[0] || PINYIN_ITEMS.find(canAssemblePinyinParts)
  const kiteWave = buildSkyKiteWave(kiteItem, ranked, difficulty, seed + 509, 0)
  const forgeWave = buildTypeForgeWave(forgeItem, partsPool.length ? partsPool : PINYIN_ITEMS.filter(canAssemblePinyinParts), difficulty, seed + 521, 0)
  const beatWave = buildBambooBeatWave(ranked, difficulty, region.id, nodeIndex, seed + 541, 0)

  const phases = Object.freeze([
    Object.freeze({ id: 'boss-kite', kind: 'kite-surge', title: '第一重封印 · 御风破障', wave: kiteWave }),
    Object.freeze({ id: 'boss-forge', kind: 'forge-lock', title: '第二重封印 · 活字合音', wave: forgeWave }),
    Object.freeze({ id: 'boss-beat', kind: 'drum-resonance', title: '最终封印 · 竹鼓共振', wave: beatWave }),
  ])

  const targetIds = unique([
    kiteItem.id,
    forgeItem.id,
    beatWave.targetId,
    ...challenges.map((c) => c.targetId),
  ])

  return Object.freeze({
    id: `boss-${region.id}-${Math.abs(seed)}`,
    game: 'boss',
    regionId: region.id,
    instrument: region.bossInstrument,
    seed,
    phases,
    targetIds,
  })
}

export function computeRunStars(results = []) {
  if (!results.length) return 1
  const totalMistakes = results.reduce((sum, entry) => sum + (Number(entry?.mistakes) || 0), 0)
  if (totalMistakes <= 1) return 3
  if (totalMistakes <= 4) return 2
  return 1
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
