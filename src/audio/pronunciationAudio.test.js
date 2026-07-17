import test from 'node:test'
import assert from 'node:assert/strict'
import { configurePronunciation, speakNarration, stopPronunciation } from './pronunciationAudio.js'

test('narration uses the shared learning-voice setting and Chinese speech', () => {
  const originalWindow = globalThis.window
  const utterances = []
  let cancelCalls = 0

  class FakeUtterance {
    constructor(text) {
      this.text = text
    }
  }

  try {
    globalThis.window = {
      SpeechSynthesisUtterance: FakeUtterance,
      speechSynthesis: {
        cancel() { cancelCalls += 1 },
        speak(utterance) { utterances.push(utterance) },
      },
    }
    configurePronunciation({ enabled: true, volume: 0.42 })
    assert.equal(speakNarration('先听，再点。'), true)
    assert.equal(utterances.length, 1)
    assert.equal(utterances[0].text, '先听，再点。')
    assert.equal(utterances[0].lang, 'zh-CN')
    assert.equal(utterances[0].rate, 0.86)
    assert.equal(utterances[0].volume, 0.42)
    assert.ok(cancelCalls >= 1)

    configurePronunciation({ enabled: false })
    assert.equal(speakNarration('不会播放'), false)
    assert.equal(utterances.length, 1)
  } finally {
    stopPronunciation()
    configurePronunciation({ enabled: true, volume: 0.9 })
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }
})

test('bundled narration plays before the browser speech fallback', () => {
  const originalWindow = globalThis.window
  const players = []
  const utterances = []

  class FakeAudio {
    constructor(src) {
      this.src = src
      this.volume = 0
      players.push(this)
    }
    addEventListener() {}
    play() { return Promise.resolve() }
    pause() {}
    removeAttribute(name) { if (name === 'src') this.src = '' }
  }

  try {
    globalThis.window = {
      Audio: FakeAudio,
      speechSynthesis: { cancel() {}, speak(utterance) { utterances.push(utterance) } },
    }
    configurePronunciation({ enabled: true, volume: 0.65 })
    assert.equal(speakNarration('game-tone-route', '备用文字'), true)
    assert.equal(players.length, 1)
    assert.equal(players[0].src, '/assets/narration/game-tone-route.mp3')
    assert.equal(players[0].volume, 0.65)
    assert.equal(utterances.length, 0)
  } finally {
    stopPronunciation()
    configurePronunciation({ enabled: true, volume: 0.9 })
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }
})
