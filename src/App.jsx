import { useEffect, useRef, useState } from 'react'
import { AdventureExperience, AdventureMap, CollectionScreen, RecordsScreen, RewardScreen, SettingsDialog, WorldAtlas } from './Adventure.jsx'
import { PlaygroundScreen } from './Playground.jsx'
import { AMBIENT_TRACKS, configureAmbient, nextAmbientTrack, setAmbientTrack, stopAmbient, unlockAmbient } from './audio/ambientAudio.js'
import { configurePronunciation, stopPronunciation } from './audio/pronunciationAudio.js'
import { configureSfx } from './audio/soundEffects.js'
import { REGION_BY_ID, REGIONS } from './content/sceneContent.js'
import { adventureReducer, completeJourney, createAdventureRun, normalizeProgress, selectCompanion, setCurrentRegion, STORAGE_KEY, storeActiveRun } from './domain/adventure.js'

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
  const [view, setView] = useState(() => progress.adventure.activeRun ? 'journey' : 'world')
  const [rewardState, setRewardState] = useState(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const audioUnlocked = useRef(false)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  useEffect(() => {
    configureAmbient({ enabled: progress.settings.bgmEnabled, volume: progress.settings.bgmVolume })
    configurePronunciation({ enabled: progress.settings.pronunciationEnabled, volume: progress.settings.pronunciationVolume })
    configureSfx({ enabled: progress.settings.pronunciationEnabled, volume: progress.settings.pronunciationVolume * 0.8 })
  }, [progress.settings])

  useEffect(() => {
    const regionIndex = REGION_BY_ID[progress.adventure.currentRegionId]?.order || 0
    setAmbientTrack(regionIndex % AMBIENT_TRACKS.length)
  }, [progress.adventure.currentRegionId])

  useEffect(() => () => {
    stopAmbient()
    stopPronunciation()
  }, [])

  function unlockAudio() {
    if (audioUnlocked.current) return
    audioUnlocked.current = true
    const regionIndex = REGION_BY_ID[progress.adventure.currentRegionId]?.order || 0
    unlockAmbient(regionIndex % AMBIENT_TRACKS.length)
  }

  function enterRegion(regionId) {
    setProgress((current) => setCurrentRegion(current, regionId))
    setView('region')
  }

  function startNode(regionId, nodeIndex, replay = false) {
    if (progress.adventure.activeRun) {
      setView('journey')
      return
    }
    const run = createAdventureRun(progress, { regionId, nodeIndex, replay })
    if (!run) return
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
    const regionId = rewardState?.run.regionId
    const nodeIndex = rewardState?.run.nodeIndex
    if (!regionId || nodeIndex === undefined) return
    const run = createAdventureRun(progress, { regionId, nodeIndex, replay: true })
    if (!run) return
    setProgress(storeActiveRun(progress, run))
    setRewardState(null)
    setView('journey')
  }

  function nextFromReward() {
    const reward = rewardState?.reward
    if (!reward) return
    if (reward.nextRegionId) {
      setRewardState(null)
      setView('region')
      return
    }
    if (reward.nextNodeIndex !== null && reward.nextNodeIndex !== undefined) {
      const run = createAdventureRun(progress, { regionId: reward.regionId, nodeIndex: reward.nextNodeIndex, replay: false })
      if (!run) return
      setProgress(storeActiveRun(progress, run))
      setRewardState(null)
      setView('journey')
      return
    }
    setRewardState(null)
    setView('region')
  }

  const sharedPages = {
    onBack: () => setView('world'),
  }

  const currentRegion = REGION_BY_ID[progress.adventure.currentRegionId] || REGIONS[0]

  return <div className={`app-shell ${progress.settings.reducedMotion ? 'reduce-motion' : ''}`} onPointerDownCapture={unlockAudio} onKeyDownCapture={unlockAudio}>
    {view === 'world' && <WorldAtlas progress={progress} onRegion={enterRegion} onPlayground={() => setView('playground')} onCollection={() => setView('collection')} onRecords={() => setView('records')} onSettings={() => setSettingsOpen(true)} />}
    {view === 'region' && <AdventureMap progress={progress} region={currentRegion} onStart={startNode} onResume={() => setView('journey')} onWorld={() => setView('world')} onPlayground={() => setView('playground')} onCollection={() => setView('collection')} onRecords={() => setView('records')} onSettings={() => setSettingsOpen(true)} />}
    {view === 'journey' && progress.adventure.activeRun && <AdventureExperience run={progress.adventure.activeRun} onDispatch={dispatchAdventure} onExit={() => setView('region')} />}
    {view === 'reward' && rewardState && <RewardScreen {...rewardState} onNextNode={nextFromReward} onMap={() => { const toWorld = Boolean(rewardState.reward?.nextRegionId); setRewardState(null); setView(toWorld ? 'world' : 'region') }} onReplay={replayReward} />}
    {view === 'playground' && <PlaygroundScreen {...sharedPages} />}
    {view === 'collection' && <CollectionScreen progress={progress} onSelectCompanion={(companionId) => setProgress((current) => selectCompanion(current, companionId))} {...sharedPages} />}
    {view === 'records' && <RecordsScreen progress={progress} {...sharedPages} />}
    {settingsOpen && <SettingsDialog progress={progress} onSettings={updateSettings} onDifficulty={updateDifficulty} onNextTrack={nextAmbientTrack} onClose={() => setSettingsOpen(false)} />}
  </div>
}
