export function formatSyllableBuildSuccess(selected, marked) {
  return `${selected.initial} + ${selected.final} + ${selected.tone} 声，拼成 ${marked}。`
}

export function formatTargetInWord(item) {
  return item.word === item.hanzi ? `「${item.hanzi}」` : `词语「${item.word}」里的「${item.hanzi}」`
}

export function formatToneTraceDetail(phase, item) {
  if (phase === 'flight') return '风道找对了，纸鸢正穿过风铃门。'
  if (phase === 'mark') return `第 2 步：选出「${item.hanzi}」的带调音节徽章。`
  return `第 1 步：听词语，拖动或点选「${item.hanzi}」的声调风道。`
}

export function formatStarsLabel(stars) {
  const safe = Math.max(1, Math.min(3, Math.floor(Number(stars) || 1)))
  return `${'★'.repeat(safe)}${'☆'.repeat(3 - safe)}`
}
