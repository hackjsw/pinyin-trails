import test from 'node:test'
import assert from 'node:assert/strict'
import { formatSyllableBuildSuccess, formatTargetInWord, formatToneTraceDetail } from './gameFeedback.js'

test('syllable-build feedback names each assembled part', () => {
  assert.equal(
    formatSyllableBuildSuccess({ initial: 'b', final: 'ai', tone: 2 }, 'bái'),
    'b + ai + 2 声，拼成 bái。',
  )
})

test('single-syllable prompts identify the target character inside its word context', () => {
  assert.equal(formatTargetInWord({ hanzi: '月', word: '月亮' }), '词语「月亮」里的「月」')
  assert.equal(formatTargetInWord({ hanzi: '月', word: '月' }), '「月」')
})

test('tone tracing names the action required in each phase', () => {
  const item = { hanzi: '八' }
  assert.equal(formatToneTraceDetail('route', item), '第 1 步：听词语，选择和「八」声音高低一样的路线。')
  assert.equal(formatToneTraceDetail('flight', item), '路线选对了，纸鸢正在飞。')
  assert.equal(formatToneTraceDetail('mark', item), '第 2 步：选择「八」的带调音节。')
})
