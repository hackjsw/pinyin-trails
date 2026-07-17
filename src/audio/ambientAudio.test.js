import test from 'node:test'
import assert from 'node:assert/strict'
import { AMBIENT_TRACKS, DEFAULT_BGM_VOLUME, configureAmbient, normalizeAudioVolume, setAmbientTrack, stopAmbient, unlockAmbient } from './ambientAudio.js'

test('ambient catalog has three distinct local tracks and normalizes volume', () => {
  assert.equal(AMBIENT_TRACKS.length, 3)
  assert.equal(new Set(AMBIENT_TRACKS.map((track) => track.src)).size, 3)
  assert.ok(AMBIENT_TRACKS.every((track) => track.src.startsWith('/assets/audio/')))
  assert.equal(normalizeAudioVolume(-1), 0)
  assert.equal(normalizeAudioVolume(2), 1)
  assert.equal(normalizeAudioVolume('bad'), DEFAULT_BGM_VOLUME)
})

test('ambient player unlocks once, switches track, and pauses while hidden', async () => {
  const originalWindow = globalThis.window
  const originalDocument = globalThis.document
  const players = []
  const intervals = new Map()
  let intervalId = 0

  class FakeDocument extends EventTarget {
    constructor() {
      super()
      this.hidden = false
    }
  }

  class FakeAudio {
    constructor() {
      this.src = ''
      this.volume = 0
      this.paused = true
      this.playCalls = 0
      players.push(this)
    }
    play() { this.paused = false; this.playCalls += 1; return Promise.resolve() }
    pause() { this.paused = true }
    load() {}
    removeAttribute(name) { if (name === 'src') this.src = '' }
  }

  try {
    globalThis.document = new FakeDocument()
    globalThis.window = {
      Audio: FakeAudio,
      setInterval(callback) { intervalId += 1; intervals.set(intervalId, callback); return intervalId },
      clearInterval(id) { intervals.delete(id) },
    }
    configureAmbient({ enabled: true, volume: 0.18 })
    unlockAmbient(0)
    await Promise.resolve()
    assert.equal(players.length, 1)
    assert.equal(players[0].playCalls, 1)
    assert.ok(players[0].src.endsWith('/assets/audio/valley-breeze.mp3'))

    setAmbientTrack(1)
    await Promise.resolve()
    assert.equal(players.length, 1)
    assert.equal(players[0].playCalls, 2)
    assert.ok(players[0].src.endsWith('/assets/audio/reed-water.mp3'))

    globalThis.document.hidden = true
    globalThis.document.dispatchEvent(new Event('visibilitychange'))
    assert.equal(players[0].paused, true)
  } finally {
    stopAmbient()
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
    if (originalDocument === undefined) delete globalThis.document
    else globalThis.document = originalDocument
  }
})
