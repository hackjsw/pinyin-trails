import { useEffect, useRef, useState } from 'react'
import { AdventureExperience, AdventureMap, CollectionScreen, RecordsScreen, RewardScreen, SettingsDialog } from './Adventure.jsx'
import { configureAmbient, nextAmbientTrack, setAmbientTrack, stopAmbient, unlockAmbient } from './audio/ambientAudio.js'
import { configurePronunciation, stopPronunciation } from './audio/pronunciationAudio.js'
import { adventureReducer, completeJourney, createAdventureRun, normalizeProgress, STORAGE_KEY, storeActiveRun } from './domain/adventure.js'

function loadProgress() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) return normalizeProgress(JSON.parse(stored))
  } catch {
    // Malformed browser storage falls through to the normalized default.
  }
  const progress = normalizeProgress(null)
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) progress.settings.reducedMotion = true
  return progress
}

export default function App() {
  const [progress, setProgress] = useState(loadProgress)
  const [view, setView] = useState(() => progress.adventure.activeRun ? 'journey' : 'map')
  const [rewardState, setRewardState] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const audioUnlocked = useRef(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  useEffect(() => {
    configureAmbient({ enabled: progress.settings.bgmEnabled, volume: progress.settings.bgmVolume })
    configurePronunciation({ enabled: progress.settings.pronunciationEnabled, volume: progress.settings.pronunciationVolume })
  }, [progress.settings])

  useEffect(() => {
    setAmbientTrack(Math.min(2, Math.floor(progress.adventure.completedNodes / 3)))
  }, [progress.adventure.completedNodes])

  useEffect(() => () => {
    stopAmbient()
    stopPronunciation()
  }, [])

  function unlockAudio() {
    if (audioUnlocked.current) return
    audioUnlocked.current = true
    unlockAmbient(Math.min(2, Math.floor(progress.adventure.completedNodes / 3)))
  }

  function startNode(nodeIndex, replay = false) {
    if (progress.adventure.activeRun) {
      setView('journey')
      return
    }
    const run = createAdventureRun(progress, { nodeIndex, replay })
    setProgress(storeActiveRun(progress, run))
    setRewardState(null)
    setView('journey')
  }

  function dispatchAdventure(action) {
    const run = progress.adventure.activeRun
    if (!run) return
    const nextRun = adventureReducer(run, action)
    if (nextRun === run) return
    if (nextRun.stage === 'reward') {
      const completed = completeJourney(storeActiveRun(progress, nextRun), nextRun)
      setProgress(completed.progress)
      setRewardState({ run: nextRun, reward: completed.reward })
      setView('reward')
      return
    }
    setProgress(storeActiveRun(progress, nextRun))
  }

  function updateSettings(patch) {
    setProgress((current) => ({ ...current, settings: { ...current.settings, ...patch } }))
  }

  function updateDifficulty(difficulty) {
    setProgress((current) => ({ ...current, profile: { ...current.profile, difficulty } }))
  }

  function replayReward() {
    const nodeIndex = rewardState?.run.nodeIndex
    if (nodeIndex === undefined) return
    const run = createAdventureRun(progress, { nodeIndex, replay: true })
    setProgress(storeActiveRun(progress, run))
    setRewardState(null)
    setView('journey')
  }

  const sharedPages = {
    onBack: () => setView('map'),
  }

  return <div className={`app-shell ${progress.settings.reducedMotion ? 'reduce-motion' : ''}`} onPointerDownCapture={unlockAudio} onKeyDownCapture={unlockAudio}>
    {view === 'map' && <AdventureMap progress={progress} onStart={startNode} onResume={() => setView('journey')} onCollection={() => setView('collection')} onRecords={() => setView('records')} onSettings={() => setSettingsOpen(true)} />}
    {view === 'journey' && progress.adventure.activeRun && <AdventureExperience run={progress.adventure.activeRun} onDispatch={dispatchAdventure} onExit={() => setView('map')} />}
    {view === 'reward' && rewardState && <RewardScreen {...rewardState} onMap={() => { setRewardState(null); setView('map') }} onReplay={replayReward} />}
    {view === 'collection' && <CollectionScreen progress={progress} {...sharedPages} />}
    {view === 'records' && <RecordsScreen progress={progress} {...sharedPages} />}
    {settingsOpen && <SettingsDialog progress={progress} onSettings={updateSettings} onDifficulty={updateDifficulty} onNextTrack={nextAmbientTrack} onClose={() => setSettingsOpen(false)} />}
  </div>
}
