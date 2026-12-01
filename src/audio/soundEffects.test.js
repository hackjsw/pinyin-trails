import test from 'node:test'
import assert from 'node:assert/strict'
import { configureSfx, playSfx } from './soundEffects.js'

test('sound effects degrade safely in non-browser environments and trigger AudioContext when present', () => {
  const originalWindow = globalThis.window
  try {
    delete globalThis.window
    assert.equal(playSfx('drum-hit'), false)

    let started = 0
    class FakeAudioContext {
      constructor() {
        this.currentTime = 0
        this.state = 'running'
        this.destination = {}
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          start() { started += 1 },
          stop() {},
        }
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
        }
      }
    }

    globalThis.window = { AudioContext: FakeAudioContext }
    configureSfx({ enabled: true, volume: 0.6 })
    assert.equal(playSfx('kite-note', { tone: 3 }), true)
    assert.equal(playSfx('stage-star'), true)
    assert.ok(started >= 6)

    configureSfx({ enabled: false })
    assert.equal(playSfx('drum-hit'), false)
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
    configureSfx({ enabled: true, volume: 0.72 })
  }
})
