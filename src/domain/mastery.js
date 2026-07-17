const DAY_MS = 24 * 60 * 60 * 1000

function validDate(value, fallback) {
  return Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : fallback
}

export function normalizeMasteryRecord(value) {
  if (!value || typeof value !== 'object') return null
  const attempts = Math.max(0, Math.floor(Number(value.attempts) || 0))
  const correct = Math.max(0, Math.min(attempts, Math.floor(Number(value.correct) || 0)))
  const lastSeenAt = validDate(value.lastSeenAt, new Date(0).toISOString())
  return {
    attempts,
    correct,
    streak: Math.max(0, Math.floor(Number(value.streak) || 0)),
    averageDurationMs: Math.max(0, Math.floor(Number(value.averageDurationMs) || 0)),
    recentMistakes: Array.isArray(value.recentMistakes)
      ? value.recentMistakes.slice(-8).map((entry) => ({ at: validDate(entry.at, lastSeenAt), confusionId: typeof entry.confusionId === 'string' ? entry.confusionId : null }))
      : [],
    lastSeenAt,
    nextReviewAt: validDate(value.nextReviewAt, lastSeenAt),
  }
}

function nextReview(streak, correctFirstTry, completedMs) {
  if (!correctFirstTry) return new Date(completedMs + 10 * 60 * 1000).toISOString()
  const intervalDays = streak <= 1 ? 1 : streak === 2 ? 3 : streak === 3 ? 7 : 14
  return new Date(completedMs + intervalDays * DAY_MS).toISOString()
}

export function updateMastery(mastery = {}, itemResults = [], completedAt = new Date().toISOString()) {
  const completedMs = Date.parse(completedAt)
  return itemResults.reduce((next, result) => {
    const previous = normalizeMasteryRecord(next[result.itemId]) || {
      attempts: 0,
      correct: 0,
      streak: 0,
      averageDurationMs: 0,
      recentMistakes: [],
      lastSeenAt: completedAt,
      nextReviewAt: completedAt,
    }
    const attempts = previous.attempts + 1
    const correct = previous.correct + (result.correctFirstTry ? 1 : 0)
    const streak = result.correctFirstTry ? previous.streak + 1 : 0
    const duration = Math.max(0, Number(result.durationMs) || 0)
    const averageDurationMs = Math.round((previous.averageDurationMs * previous.attempts + duration) / attempts)
    const recentMistakes = result.correctFirstTry
      ? previous.recentMistakes.slice(-7)
      : [...previous.recentMistakes, { at: completedAt, confusionId: result.confusionId || null }].slice(-8)
    next[result.itemId] = {
      attempts,
      correct,
      streak,
      averageDurationMs,
      recentMistakes,
      lastSeenAt: completedAt,
      nextReviewAt: nextReview(streak, result.correctFirstTry, completedMs),
    }
    return next
  }, { ...mastery })
}

export function dueItemIds(mastery = {}, now = new Date().toISOString()) {
  const nowMs = Date.parse(now)
  return Object.entries(mastery).filter(([, entry]) => Date.parse(entry.nextReviewAt) <= nowMs).map(([id]) => id)
}

function localDateKey(value) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

export function sevenDayActivity(sessions = [], now = new Date().toISOString()) {
  const today = new Date(now)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setHours(12, 0, 0, 0)
    date.setDate(today.getDate() - 6 + index)
    const key = localDateKey(date)
    return {
      key,
      label: `${date.getMonth() + 1}/${date.getDate()}`,
      count: sessions.filter((session) => localDateKey(session.completedAt) === key).length,
    }
  })
  const peak = Math.max(1, ...days.map((day) => day.count))
  return days.map((day) => ({ ...day, height: Math.max(0, Math.min(100, Math.round(day.count / peak * 100))) }))
}

export function confusedSounds(mastery = {}, limit = 4) {
  const counts = new Map()
  Object.values(mastery).forEach((entry) => entry.recentMistakes?.forEach((mistake) => {
    if (mistake.confusionId) counts.set(mistake.confusionId, (counts.get(mistake.confusionId) || 0) + 1)
  }))
  return [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, limit).map(([id, count]) => ({ id, count }))
}
