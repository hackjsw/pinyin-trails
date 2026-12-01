import { normalizeAudioVolume } from './ambientAudio.js'

let enabled = true
let volume = 0.72
let sharedContext = null

export function configureSfx(settings = {}) {
  enabled = settings.enabled !== false
  volume = normalizeAudioVolume(settings.volume, 0.72)
}

function audioContext() {
  if (!enabled || typeof window === 'undefined') return null
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  if (!sharedContext || sharedContext.state === 'closed') {
    sharedContext = new Ctor()
  }
  if (sharedContext.state === 'suspended') {
    sharedContext.resume?.().catch?.(() => {})
  }
  return sharedContext
}

function playTone(ctx, { freq = 440, endFreq = freq, duration = 0.14, type = 'triangle', gain = 0.22, delay = 0 }) {
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration)
  const peak = Math.max(0.01, gain * volume)
  amp.gain.setValueAtTime(0.001, start)
  amp.gain.exponentialRampToValueAtTime(peak, start + 0.014)
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.connect(amp)
  amp.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.02)
}

const TONE_GLIDE = Object.freeze({
  0: { freq: 392, endFreq: 350, duration: 0.12 },
  1: { freq: 523.25, endFreq: 523.25, duration: 0.24 },
  2: { freq: 349.23, endFreq: 554.37, duration: 0.24 },
  3: { freq: 329.63, endFreq: 246.94, duration: 0.14, second: { freq: 246.94, endFreq: 415.3, duration: 0.14, delay: 0.12 } },
  4: { freq: 587.33, endFreq: 293.66, duration: 0.22 },
})

/**
 * Play a lightweight Web Audio Chinese-instrument-inspired synthesized sound effect.
 */
export function playSfx(kind, options = {}) {
  const ctx = audioContext()
  if (!ctx) return false
  try {
    if (kind === 'kite-note') {
      const profile = TONE_GLIDE[options.tone ?? 1] || TONE_GLIDE[1]
      playTone(ctx, { ...profile, type: 'sine', gain: 0.24 })
      if (profile.second) playTone(ctx, { ...profile.second, type: 'sine', gain: 0.22 })
      return true
    }
    if (kind === 'lotus-hop') {
      playTone(ctx, { freq: 440, endFreq: 659.25, duration: 0.14, type: 'sine', gain: 0.22 })
      return true
    }
    if (kind === 'water-splash' || kind === 'retry-soft') {
      playTone(ctx, { freq: 293.66, endFreq: 196, duration: 0.18, type: 'triangle', gain: 0.18 })
      return true
    }
    if (kind === 'gear-click') {
      playTone(ctx, { freq: 330, endFreq: 392, duration: 0.07, type: 'triangle', gain: 0.16 })
      return true
    }
    if (kind === 'drum-hit') {
      playTone(ctx, { freq: 164.81, endFreq: 98, duration: 0.16, type: 'sine', gain: 0.34 })
      playTone(ctx, { freq: 329.63, endFreq: 220, duration: 0.08, type: 'triangle', gain: 0.14 })
      return true
    }
    if (kind === 'seal-fix') {
      playTone(ctx, { freq: 523.25, endFreq: 659.25, duration: 0.16, type: 'sine', gain: 0.22 })
      playTone(ctx, { freq: 783.99, endFreq: 783.99, duration: 0.18, type: 'sine', gain: 0.18, delay: 0.09 })
      return true
    }
    if (kind === 'cloud-part') {
      playTone(ctx, { freq: 392, endFreq: 523.25, duration: 0.12, type: 'sine', gain: 0.18 })
      return true
    }
    if (kind === 'skill-cast') {
      playTone(ctx, { freq: 440, endFreq: 587.33, duration: 0.12, type: 'sine', gain: 0.22 })
      playTone(ctx, { freq: 587.33, endFreq: 880, duration: 0.2, type: 'sine', gain: 0.22, delay: 0.08 })
      return true
    }
    if (kind === 'combo-up') {
      playTone(ctx, { freq: 523.25, endFreq: 659.25, duration: 0.12, type: 'triangle', gain: 0.2 })
      playTone(ctx, { freq: 659.25, endFreq: 783.99, duration: 0.16, type: 'triangle', gain: 0.2, delay: 0.08 })
      return true
    }
    if (kind === 'stage-star') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
        playTone(ctx, { freq, endFreq: freq, duration: 0.22, type: 'sine', gain: 0.2, delay: index * 0.07 })
      })
      return true
    }
    return false
  } catch {
    return false
  }
}
