export function formatSyllableBuildSuccess(selected, marked) {
  return `${selected.initial} + ${selected.final} + ${selected.tone} 声，拼成 ${marked}。`
}

export function formatTargetInWord(item) {
  return item.word === item.hanzi ? `「${item.hanzi}」` : `词语「${item.word}」里的「${item.hanzi}」`
}

export function formatToneTraceDetail(phase, item) {
  if (phase === 'flight') return '路线选对了，纸鸢正在飞。'
  if (phase === 'mark') return `第 2 步：选择「${item.hanzi}」的带调音节。`
  return `第 1 步：听词语，选择和「${item.hanzi}」声音高低一样的路线。`
}
