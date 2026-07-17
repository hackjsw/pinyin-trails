export const DEFAULT_BGM_VOLUME = 0.18

export const AMBIENT_TRACKS = Object.freeze([
  { id: 'valley-breeze', title: '风过空谷', instrument: '拨弦', src: '/assets/audio/valley-breeze.mp3' },
  { id: 'reed-water', title: '芦岸清流', instrument: '笛音', src: '/assets/audio/reed-water.mp3' },
  { id: 'summit-bells', title: '主铃晨光', instrument: '钟与琵琶', src: '/assets/audio/summit-bells.mp3' },
  { id: 'workshop-clockwork', title: '月轮工坊', instrument: '木鱼与拨弦', src: '/assets/audio/workshop-clockwork.mp3' },
  { id: 'moonlit-terrace', title: '星语月台', instrument: '笛与轻铃', src: '/assets/audio/moonlit-terrace.mp3' },
])

let player = null
let enabled = true
let unlocked = false
let volume = DEFAULT_BGM_VOLUME
let trackIndex = 0
let fadeTimer = null
let visibilityBound = false
let playRevision = 0

export function normalizeAudioVolume(value, fallback = DEFAULT_BGM_VOLUME) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : fallback
}

function clearFade() {
  if (fadeTimer !== null && typeof window !== 'undefined') window.clearInterval(fadeTimer)
  fadeTimer = null
}

function fadeTo(target, duration = 500, onDone) {
  if (!player) return
  clearFade()
  if (typeof window === 'undefined' || duration <= 0) {
    player.volume = target
    onDone?.()
    return
  }
  const activePlayer = player
  const startVolume = activePlayer.volume
  const startTime = Date.now()
  fadeTimer = window.setInterval(() => {
    if (player !== activePlayer) return clearFade()
    const progress = Math.min(1, (Date.now() - startTime) / duration)
    activePlayer.volume = startVolume + (target - startVolume) * progress
    if (progress >= 1) {
      clearFade()
      onDone?.()
    }
  }, 40)
}

function shouldPlay() {
  return enabled && unlocked && typeof document !== 'undefined' && !document.hidden
}

function ensurePlayer() {
  if (player || typeof window === 'undefined' || !window.Audio) return player
  player = new window.Audio()
  player.loop = true
  player.preload = 'auto'
  player.src = AMBIENT_TRACKS[trackIndex].src
  bindVisibility()
  return player
}

function startPlayer() {
  if (!shouldPlay()) return
  const activePlayer = ensurePlayer()
  if (!activePlayer) return
  const revision = ++playRevision
  activePlayer.volume = 0
  const attempt = activePlayer.play()
  if (!attempt?.then) return fadeTo(volume, 900)
  attempt.then(() => {
    if (revision === playRevision && player === activePlayer && shouldPlay()) fadeTo(volume, 900)
  }).catch(() => {})
}

function pausePlayer(immediate = false) {
  playRevision += 1
  if (!player) return
  if (immediate) {
    clearFade()
    player.volume = 0
    player.pause()
    return
  }
  fadeTo(0, 240, () => player?.pause())
}

function handleVisibility() {
  if (document.hidden) pausePlayer(true)
  else startPlayer()
}

function bindVisibility() {
  if (visibilityBound || typeof document === 'undefined') return
  document.addEventListener('visibilitychange', handleVisibility)
  visibilityBound = true
}

export function configureAmbient(settings = {}) {
  enabled = settings.enabled !== false
  volume = normalizeAudioVolume(settings.volume)
  if (player) player.volume = enabled ? volume : 0
  if (!enabled) pausePlayer(true)
}

export function unlockAmbient(index = trackIndex) {
  trackIndex = Math.max(0, Math.min(AMBIENT_TRACKS.length - 1, Math.floor(Number(index) || 0)))
  unlocked = true
  const activePlayer = ensurePlayer()
  if (activePlayer && activePlayer.src !== AMBIENT_TRACKS[trackIndex].src) activePlayer.src = AMBIENT_TRACKS[trackIndex].src
  startPlayer()
}

export function setAmbientEnabled(value) {
  enabled = value === true
  if (enabled) startPlayer()
  else pausePlayer()
}

export function setAmbientVolume(value) {
  volume = normalizeAudioVolume(value)
  if (player && shouldPlay()) fadeTo(volume, 180)
}

export function setAmbientTrack(index) {
  const nextIndex = Math.max(0, Math.min(AMBIENT_TRACKS.length - 1, Math.floor(Number(index) || 0)))
  if (nextIndex === trackIndex) return
  trackIndex = nextIndex
  const activePlayer = ensurePlayer()
  if (!activePlayer) return
  playRevision += 1
  clearFade()
  activePlayer.pause()
  activePlayer.src = AMBIENT_TRACKS[trackIndex].src
  activePlayer.load?.()
  startPlayer()
}

export function nextAmbientTrack() {
  setAmbientTrack((trackIndex + 1) % AMBIENT_TRACKS.length)
}

export function stopAmbient() {
  playRevision += 1
  clearFade()
  if (visibilityBound && typeof document !== 'undefined') document.removeEventListener('visibilitychange', handleVisibility)
  visibilityBound = false
  if (player) {
    player.pause()
    player.removeAttribute?.('src')
    player.load?.()
  }
  player = null
  unlocked = false
}
