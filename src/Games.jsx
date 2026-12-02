import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  Check,
  Cloud,
  Drum,
  Ear,
  Eye,
  Flame,
  Hammer,
  MousePointer2,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Volume2,
  Wind,
} from 'lucide-react'
import { PINYIN_BY_ID } from './content/pinyinContent.js'
import { COMPANION_BY_ID } from './content/storyContent.js'
import { assembleDialSyllable, canAssemblePinyinParts, markPinyin } from './domain/pinyinRules.js'
import { GAME_FAMILIES, resolveKiteRouteTone, TONE_POINTS } from './domain/training.js'
import { speakDialedSyllable, speakNarration, speakPinyinItem } from './audio/pronunciationAudio.js'
import { playSfx } from './audio/soundEffects.js'
import { formatSyllableBuildSuccess, formatTargetInWord } from './gameFeedback.js'
import { NarrationButton } from './NarrationButton.jsx'

const GAME_NARRATION_CUES = Object.freeze({
  'sky-kite': 'game-tone-route',
  'lotus-crossing': 'game-listen-stones',
  'type-forge': 'game-syllable-build',
  'bamboo-beat': 'game-syllable-beats',
  'script-restorer': 'game-spelling-repair',
  'mist-seeker': 'game-picture-search',
  boss: 'game-synthesis',
})

const TONE_ROUTE_COPY = Object.freeze({
  0: { name: '轻声', cue: '轻轻短短', mark: '·' },
  1: { name: '一声', cue: '平平飞高', mark: 'ˉ' },
  2: { name: '二声', cue: '一路上扬', mark: 'ˊ' },
  3: { name: '三声', cue: '先降再扬', mark: 'ˇ' },
  4: { name: '四声', cue: '干脆落下', mark: 'ˋ' },
})

const SEAL_TOOLS = Object.freeze([
  { id: 'hide-dots', label: '藏起 ü 两点' },
  { id: 'guide-y', label: '请 y 来引路' },
  { id: 'guide-w', label: '请 w 来引路' },
])

function useCompleteOnce(challengeId, game, onComplete) {
  const startedAt = useRef(0)
  const completed = useRef(false)
  useEffect(() => {
    startedAt.current = Date.now()
    completed.current = false
  }, [challengeId])
  return (details) => {
    if (completed.current) return
    completed.current = true
    const durationMs = Math.max(0, Date.now() - (startedAt.current || Date.now()))
    const fallbackItemDuration = Math.round(durationMs / Math.max(1, details.itemResults.length))
    onComplete({
      challengeId,
      game,
      correct: details.correct ?? 1,
      attempts: Math.max(1, details.attempts),
      mistakes: details.mistakes,
      durationMs,
      itemResults: details.itemResults.map((entry) => ({
        ...entry,
        durationMs: entry.durationMs || fallbackItemDuration,
      })),
    }, details.assistedItemIds || [])
  }
}

function itemResult(target, mistakes, attempts, confusionId = null) {
  return {
    itemId: target.id,
    correctFirstTry: mistakes === 0,
    attempts: Math.max(1, attempts),
    durationMs: 0,
    confusionId,
  }
}

function ActionPictograms() {
  return <div className="action-pictograms" aria-label="先听提示，再看画面，最后动手">
    <span title="听提示"><Ear /></span>
    <ArrowRight aria-hidden="true" />
    <span title="看画面"><Eye /></span>
    <ArrowRight aria-hidden="true" />
    <span title="动手做"><MousePointer2 /></span>
  </div>
}

function FeedbackBar({ feedback, mistakes, success }) {
  const text = feedback || '仔细听一听，再动手试试。'
  const cue = success ? 'feedback-correct' : mistakes ? 'feedback-retry' : 'feedback-listen'
  return <div className={`game-feedback ${success ? 'is-success' : mistakes ? 'is-retry' : ''}`}>
    <span className="feedback-state" aria-hidden="true">{success ? <Check /> : mistakes ? <RotateCcw /> : <Ear />}</span>
    <span aria-live="polite">{text}</span>
    <NarrationButton className="is-compact" cue={cue} text={text} auto={success || mistakes > 0} autoKey={`${mistakes}:${success}:${text}`} label="播放答题反馈" />
  </div>
}

function PronounceButton({ item, label = '听词语', onPlay }) {
  return <button
    type="button"
    className="sound-button"
    onClick={() => { onPlay?.(); speakPinyinItem(item) }}
    aria-label={`播放${item.word}的读音`}
    title={`播放${item.word}的读音`}
  >
    <Volume2 />{label}
  </button>
}

function CompanionSkillBar({ companionId, skillCharges = 0, skillUsedInWave = false, disabled = false, onUseSkill }) {
  const companion = COMPANION_BY_ID[companionId]
  if (!companion || !onUseSkill) return null
  return <div className="skill-bar">
    <img src={companion.listenImage} alt="" />
    <div className="skill-copy">
      <small>{companion.name} · 灵力 {skillCharges}</small>
      <strong>{companion.skillName}</strong>
    </div>
    <button
      type="button"
      className="skill-trigger"
      onClick={() => { playSfx('skill-cast'); onUseSkill() }}
      disabled={disabled || skillCharges <= 0 || skillUsedInWave}
      title={companion.skillDesc}
    >
      <Shield aria-hidden="true" />{skillUsedInWave ? '已护持' : '释放技能'}
    </button>
  </div>
}

function GameFrame({
  challenge,
  prompt,
  detail,
  narrationCue,
  narrationText,
  narrationAutoKey,
  mistakes,
  waveIndex = 0,
  waveCount = 1,
  combo = 0,
  skillCharges = 0,
  skillUsedInWave = false,
  onUseSkill,
  feedback,
  success,
  onContinue,
  continueLabel = '收好这道声音',
  children,
}) {
  const info = GAME_FAMILIES[challenge.game] || { name: challenge.instrument?.name || '主器共振', mark: '器', color: '#b94b3f' }
  const instruction = narrationText || `${prompt}。${detail || ''}。先听提示，再动手操作。`
  const cue = narrationCue === undefined ? (GAME_NARRATION_CUES[challenge.game] || 'game-listen-stones') : narrationCue
  const autoKey = narrationAutoKey || `${challenge.id}:${waveIndex}:${cue || 'text'}`

  return <section className={`game-card game-${challenge.game}`} style={{ '--game-accent': info.color }}>
    <header className="game-heading">
      <span className="game-mark" aria-hidden="true">{info.mark}</span>
      <div className="game-heading-copy">
        <div className="game-meta-badges">
          <small>{info.name}</small>
          {waveCount > 1 && <span className="wave-pill">第 {waveIndex + 1}/{waveCount} 波</span>}
          {combo > 0 && <span className="combo-pill"><Flame aria-hidden="true" />连击 x{combo}</span>}
        </div>
        <div className="game-prompt-row">
          <h1>{prompt}</h1>
          <div className="pre-reader-tools">
            <NarrationButton cue={cue} text={instruction} auto autoKey={autoKey} label="播放玩法语音提示" />
            <ActionPictograms />
          </div>
        </div>
        {detail && <p>{detail}</p>}
      </div>
      <div className="game-heading-meta">
        <CompanionSkillBar
          companionId={challenge.companionId}
          skillCharges={skillCharges}
          skillUsedInWave={skillUsedInWave}
          disabled={success}
          onUseSkill={onUseSkill}
        />
        <span className="mistake-counter">试了 {mistakes + 1} 次</span>
      </div>
    </header>
    <FeedbackBar feedback={feedback} mistakes={mistakes} success={success} />
    <div className="game-board">{children}</div>
    <footer className="game-action-row">
      {success
        ? <button type="button" className="primary-action" onClick={onContinue}><Check />{continueLabel}<ArrowRight /></button>
        : <span>仔细听音动手试试，小音灵会一直陪着你。</span>}
    </footer>
  </section>
}

function ToneLine({ tone }) {
  const points = TONE_POINTS[tone] || TONE_POINTS[1]
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <polyline vectorEffect="non-scaling-stroke" points={points.map(([x, y]) => `${x},${y}`).join(' ')} />
  </svg>
}

function SkyKiteWave({ wave, skillActive, onWaveDone, onMistake, onAttempt, onFeedback }) {
  const target = PINYIN_BY_ID[wave.targetId]
  const [phase, setPhase] = useState('route')
  const [flyingTone, setFlyingTone] = useState(null)
  const [kitePos, setKitePos] = useState({ x: 14, y: 50 })
  const [dragging, setDragging] = useState(false)
  const [previewTone, setPreviewTone] = useState(null)
  const [waveDone, setWaveDone] = useState(false)
  const stageRef = useRef(null)
  const traceRef = useRef([])
  const flightAdvancedRef = useRef(false)

  const dimmedTones = useMemo(() => {
    if (!skillActive) return new Set()
    const others = wave.routeTones.filter((t) => t !== target.tone)
    return new Set(others.slice(0, Math.max(1, others.length - 1)))
  }, [skillActive, target.tone, wave.routeTones])

  const activeTones = useMemo(
    () => wave.routeTones.filter((tone) => !dimmedTones.has(tone)),
    [dimmedTones, wave.routeTones],
  )

  useEffect(() => {
    if (phase !== 'flight') return undefined
    flightAdvancedRef.current = false
    const timer = window.setTimeout(() => {
      if (flightAdvancedRef.current) return
      flightAdvancedRef.current = true
      setPhase('mark')
      onFeedback(`纸鸢穿门成功！现在选出「${target.hanzi}」的带调音节。`)
    }, 950)
    return () => window.clearTimeout(timer)
  }, [onFeedback, phase, target.hanzi])

  function finishFlight() {
    if (flightAdvancedRef.current) return
    flightAdvancedRef.current = true
    setPhase('mark')
    onFeedback(`纸鸢穿门成功！现在选出「${target.hanzi}」的带调音节。`)
  }

  function testRoute(tone) {
    if (phase !== 'route' || waveDone) return
    onAttempt()
    playSfx('kite-note', { tone })
    if (tone === target.tone) {
      setFlyingTone(tone)
      setPhase('flight')
      onFeedback(`风道找对了！纸鸢正沿${TONE_ROUTE_COPY[tone].name}穿过风铃门。`)
    } else {
      onMistake(null)
      onFeedback(`刚才识别为${TONE_ROUTE_COPY[tone].name}，和目标词语高低不同，再听一遍试试。`)
    }
  }

  function pointerToPercent(event) {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect || !rect.height) return { x: 50, y: 50 }
    const x = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100))
    const y = Math.max(10, Math.min(90, ((event.clientY - rect.top) / rect.height) * 100))
    return { x, y }
  }

  function resetDrag() {
    setDragging(false)
    setPreviewTone(null)
    traceRef.current = []
  }

  function chooseMark(marked) {
    if (phase !== 'mark' || waveDone) return
    onAttempt()
    if (marked === target.marked) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(`${target.marked} 的声调徽章锁定成功！`)
      onWaveDone(target)
    } else {
      onMistake(null)
      playSfx('retry-soft')
      onFeedback('带调徽章的方向还差一点，再听一次词语。')
    }
  }

  const flightStyle = flyingTone !== null
    ? Object.fromEntries(TONE_POINTS[flyingTone].flatMap(([x, y], index) => [
      [`--tone-x-${index + 1}`, `${x}%`],
      [`--tone-y-${index + 1}`, `${y}%`],
    ]))
    : undefined

  return <div className="kite-arena">
    <div className="kite-toolbar">
      <div className="prompt-object compact-object">
        <img src={target.image} alt={target.word} />
        <div>
          <strong>{target.word}</strong>
          <small>目标字：「{target.hanzi}」</small>
        </div>
        <PronounceButton item={target} label="听目标词语" />
      </div>
      <div className="kite-gates" aria-hidden="true">
        {[1, 2, 3].map((gate) => (
          <span key={gate} className={phase !== 'route' ? 'is-lit' : ''}>
            <Wind />门 {gate}
          </span>
        ))}
      </div>
    </div>

    {phase === 'route' && <>
      <div
        ref={stageRef}
        className={`kite-sky-canvas ${dragging ? 'is-dragging' : ''}`}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId)
          const pos = pointerToPercent(event)
          traceRef.current = [pos]
          setDragging(true)
          setKitePos(pos)
          setPreviewTone(resolveKiteRouteTone([pos], activeTones))
        }}
        onPointerMove={(event) => {
          if (!dragging) return
          const pos = pointerToPercent(event)
          traceRef.current.push(pos)
          setKitePos(pos)
          setPreviewTone(resolveKiteRouteTone(traceRef.current, activeTones))
        }}
        onPointerUp={(event) => {
          if (!dragging) return
          const pos = pointerToPercent(event)
          const trace = [...traceRef.current, pos]
          const pickedTone = resolveKiteRouteTone(trace, activeTones)
          resetDrag()
          if (!dimmedTones.has(pickedTone)) testRoute(pickedTone)
        }}
        onPointerCancel={resetDrag}
        aria-label="在风道画布中顺着声调高低划动纸鸢选择声调风道"
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="kite-lanes-svg" aria-hidden="true">
          {wave.routeTones.map((tone) => (
            <polyline
              key={tone}
              className={`kite-lane-line ${dimmedTones.has(tone) ? 'is-dimmed' : ''} ${previewTone === tone ? 'is-previewed' : ''}`}
              vectorEffect="non-scaling-stroke"
              points={TONE_POINTS[tone].map(([x, y]) => `${x},${y}`).join(' ')}
            />
          ))}
        </svg>
        <span className="kite-avatar" style={{ left: `${kitePos.x}%`, top: `${kitePos.y}%` }} aria-hidden="true">
          <Send />
        </span>
        {previewTone !== null && (
          <span className="kite-preview-badge">
            松手飞入：{TONE_ROUTE_COPY[previewTone].name} {TONE_ROUTE_COPY[previewTone].mark}
          </span>
        )}
        <span className="kite-drag-hint">顺着声调高低划动纸鸢（— ╱ ∨ ╲），或直接点下方风道</span>
      </div>
      <div className="tone-routes">
        {wave.routeTones.map((tone) => (
          <button
            type="button"
            className={`tone-route-option ${dimmedTones.has(tone) ? 'is-dimmed' : ''} ${previewTone === tone ? 'is-previewed' : ''}`}
            key={tone}
            onClick={() => testRoute(tone)}
            disabled={dimmedTones.has(tone)}
            aria-label={`选择${TONE_ROUTE_COPY[tone].name}：${TONE_ROUTE_COPY[tone].cue}`}
          >
            <span className="tone-route-copy">
              <strong>{TONE_ROUTE_COPY[tone].name}</strong>
              <small>{TONE_ROUTE_COPY[tone].cue}</small>
            </span>
            <span className="tone-route-line"><ToneLine tone={tone} /></span>
          </button>
        ))}
      </div>
    </>}

    {phase === 'flight' && flyingTone !== null && (
      <div className="tone-flight" aria-label={`纸鸢沿${TONE_ROUTE_COPY[flyingTone].name}穿过三座风铃门`}>
        <div className="tone-flight-heading">
          <strong>{TONE_ROUTE_COPY[flyingTone].name}</strong>
          <span>{TONE_ROUTE_COPY[flyingTone].cue}</span>
        </div>
        <div className="tone-flight-track" style={flightStyle}>
          <ToneLine tone={flyingTone} />
          <span className="tone-kite" aria-hidden="true" onAnimationEnd={finishFlight}><Send /></span>
        </div>
        <button type="button" className="quiet-button" onClick={finishFlight}>
          立即挑选带调徽章
        </button>
      </div>
    )}

    {phase === 'mark' && (
      <div className="marked-options">
        {wave.markedOptions.map((marked) => (
          <button
            type="button"
            key={marked}
            className={waveDone && marked === target.marked ? 'is-correct' : ''}
            onClick={() => chooseMark(marked)}
            disabled={waveDone}
          >
            {marked}
          </button>
        ))}
      </div>
    )}
  </div>
}

function SkyKiteGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const [waveIndex, setWaveIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [waveMistakes, setWaveMistakes] = useState(0)
  const [results, setResults] = useState([])
  const [skillUsedInWave, setSkillUsedInWave] = useState(false)
  const [feedback, setFeedback] = useState('先听词语，再拖动纸鸢或点选风道穿过风铃门。')
  const [success, setSuccess] = useState(false)

  const waves = challenge.waves
  const wave = waves[waveIndex]
  const target = PINYIN_BY_ID[wave.targetId]

  function handleWaveDone(completedTarget) {
    const nextResults = [...results, itemResult(completedTarget, waveMistakes, Math.max(1, waveMistakes + 1))]
    setResults(nextResults)
    if (waveIndex < waves.length - 1) {
      window.setTimeout(() => {
        setWaveIndex((v) => v + 1)
        setWaveMistakes(0)
        setSkillUsedInWave(false)
        setFeedback('第一架纸鸢起飞了！再来领飞下一段风道。')
      }, 420)
    } else {
      setSuccess(true)
      playSfx('stage-star')
      setFeedback('所有风铃门都鸣响了，带调声纹已收好！')
    }
  }

  return <GameFrame
    challenge={challenge}
    prompt="御风纸鸢穿风门"
    detail={`第 ${waveIndex + 1} 段：${formatTargetInWord(target)}`}
    mistakes={mistakes}
    waveIndex={waveIndex}
    waveCount={waves.length}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsedInWave}
    onUseSkill={() => { setSkillUsedInWave(true); onUseSkill?.(); setFeedback('灵力吹散了干扰风道，快选高亮的风路！') }}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: waves.length, attempts, mistakes, itemResults: results })}
  >
    <SkyKiteWave
      key={`${challenge.id}-${wave.id}`}
      wave={wave}
      skillActive={skillUsedInWave}
      onAttempt={() => setAttempts((v) => v + 1)}
      onMistake={() => { setMistakes((v) => v + 1); setWaveMistakes((v) => v + 1) }}
      onFeedback={setFeedback}
      onWaveDone={handleWaveDone}
    />
  </GameFrame>
}

function LotusCrossingGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const waves = challenge.waves
  const [rowIndex, setRowIndex] = useState(0)
  const [sunkIds, setSunkIds] = useState([])
  const [clearedChoiceIds, setClearedChoiceIds] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [rowMistakes, setRowMistakes] = useState(0)
  const [rowConfusion, setRowConfusion] = useState(null)
  const [results, setResults] = useState([])
  const [skillUsedInRow, setSkillUsedInRow] = useState(false)
  const [feedback, setFeedback] = useState('先听渡河口令，再踩上对应的荷叶跳到对岸。')
  const [success, setSuccess] = useState(false)

  const currentWave = waves[rowIndex]
  const currentTarget = PINYIN_BY_ID[currentWave.targetId]
  const companion = COMPANION_BY_ID[challenge.companionId] || Object.values(COMPANION_BY_ID)[0]

  function triggerSkill() {
    if (skillUsedInRow || success) return
    setSkillUsedInRow(true)
    onUseSkill?.()
    const wrongIds = currentWave.optionIds.filter((id) => id !== currentTarget.id && !sunkIds.includes(id))
    const sinkNow = wrongIds.slice(0, Math.max(1, wrongIds.length - 1))
    setSunkIds((prev) => [...new Set([...prev, ...sinkNow])])
    setFeedback(`${companion.name}震开了 ${sinkNow.length} 片假荷叶，水面更清楚了！`)
  }

  function stepPad(id) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (id === currentTarget.id) {
      playSfx('lotus-hop')
      const nextResults = [...results, itemResult(currentTarget, rowMistakes, rowMistakes + 1, rowConfusion)]
      setResults(nextResults)
      setClearedChoiceIds((prev) => [...prev, id])
      if (rowIndex < waves.length - 1) {
        const nextRow = rowIndex + 1
        setRowIndex(nextRow)
        setSunkIds([])
        setRowMistakes(0)
        setRowConfusion(null)
        setSkillUsedInRow(false)
        const nextTarget = PINYIN_BY_ID[waves[nextRow].targetId]
        setFeedback(`跳上 ${currentTarget.marked}！再听下一排「${nextTarget.word}」。`)
        speakPinyinItem(nextTarget)
      } else {
        setSuccess(true)
        playSfx('stage-star')
        setFeedback(`稳稳踩过三排荷叶，${companion.name}顺利登岸了！`)
      }
    } else {
      playSfx('water-splash')
      setMistakes((v) => v + 1)
      setRowMistakes((v) => v + 1)
      setRowConfusion(id)
      setSunkIds((prev) => [...new Set([...prev, id])])
      setFeedback('那片荷叶晃了一下沉进水里，再听一次口令试试。')
    }
  }

  return <GameFrame
    challenge={challenge}
    prompt="连跳三排荷叶渡河"
    detail={`第 ${rowIndex + 1}/${waves.length} 排：听「${currentTarget.word}」里的「${currentTarget.hanzi}」`}
    narrationAutoKey={challenge.id}
    mistakes={mistakes}
    waveIndex={rowIndex}
    waveCount={waves.length}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsedInRow}
    onUseSkill={triggerSkill}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: waves.length, attempts, mistakes, itemResults: results })}
  >
    <div className="lotus-controls">
      <div className="prompt-object compact-object">
        <img src={currentTarget.image} alt={currentTarget.word} />
        <div>
          <strong>{currentTarget.word}</strong>
          <small>目标字：「{currentTarget.hanzi}」</small>
        </div>
        <PronounceButton item={currentTarget} label="播放渡河口令" />
      </div>
      <div className="lotus-bank-status">
        <img src={companion.guideImage} alt="" />
        <span>已过 {clearedChoiceIds.length}/{waves.length} 排</span>
      </div>
    </div>
    <div className="river-crossing-grid" role="group" aria-label="三排渡河荷叶">
      {waves.map((wave, rIdx) => {
        const isCurrent = rIdx === rowIndex && !success
        const isDone = rIdx < rowIndex || success
        return <div key={wave.id} className={`lotus-row ${isCurrent ? 'is-active' : ''} ${isDone ? 'is-cleared' : 'is-upcoming'}`}>
          <span className="lotus-row-tag">第 {rIdx + 1} 排</span>
          <div className="lotus-pads">
            {wave.optionIds.map((id) => {
              const item = PINYIN_BY_ID[id]
              const sunk = isCurrent && sunkIds.includes(id)
              const chosen = isDone && clearedChoiceIds[rIdx] === id
              return <button
                type="button"
                key={`${wave.id}-${id}`}
                className={`lotus-pad ${chosen ? 'is-correct' : ''} ${sunk ? 'is-cracked' : ''}`}
                onClick={() => stepPad(id)}
                disabled={!isCurrent || sunk || success}
              >
                <span>{item.marked}</span>
              </button>
            })}
          </div>
        </div>
      })}
    </div>
  </GameFrame>
}

function TypeForgeWave({ wave, skillActive, onAttempt, onMistake, onFeedback, onWaveDone }) {
  const target = PINYIN_BY_ID[wave.targetId]
  const [selected, setSelected] = useState({ initial: null, final: null, tone: null })
  const [waveDone, setWaveDone] = useState(false)

  const effectiveInitial = skillActive && wave.mode === 'parts' ? target.initial : selected.initial
  const effectiveFinal = skillActive && wave.mode === 'parts' && selected.initial === target.initial
    ? target.final
    : selected.final
  const effectiveTone = selected.tone

  const baseCheck = effectiveInitial && effectiveFinal
    ? assembleDialSyllable(effectiveInitial, effectiveFinal, 1)
    : null

  const preview = effectiveInitial && effectiveFinal && effectiveTone !== null
    ? assembleDialSyllable(effectiveInitial, effectiveFinal, effectiveTone)
    : null

  const ruleNote = preview?.ruleNote || (baseCheck?.legal ? baseCheck.ruleNote : '')

  function auditionAssembled() {
    if (!preview || !preview.legal) return
    speakDialedSyllable(preview)
  }

  function submitParts() {
    if (waveDone) return
    if (!effectiveInitial || !effectiveFinal || effectiveTone === null) {
      onFeedback('先把声母、韵母和声调三轨都拨好，再来转动合音机。')
      return
    }
    onAttempt()
    if (effectiveInitial === target.initial && effectiveFinal === target.final && effectiveTone === target.tone) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(formatSyllableBuildSuccess({ initial: effectiveInitial, final: effectiveFinal, tone: effectiveTone }, target.marked))
      onWaveDone(target)
    } else {
      playSfx('retry-soft')
      onMistake(null)
      onFeedback('这组活字和目标词语不一样，可以先点「试听当前拼读」对比听听。')
    }
  }

  function chooseWhole(id) {
    if (waveDone) return
    onAttempt()
    if (id === target.id) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(target.whole ? `找对了！${formatTargetInWord(target)}读作 ${target.marked}，是整体认读音节。` : `找对了！${formatTargetInWord(target)}读作 ${target.marked}。`)
      onWaveDone(target)
    } else {
      playSfx('retry-soft')
      onMistake(id)
      onFeedback('这枚完整音印和声音还不一样，再听一次词语。')
    }
  }

  if (wave.mode === 'whole' || !canAssemblePinyinParts(target)) {
    return <div className="workshop-layout">
      <div className="prompt-object">
        <img src={target.image} alt={target.word} />
        <strong>{target.hanzi} · {target.word}</strong>
        <PronounceButton item={target} />
      </div>
      <div className="marked-options">
        {wave.optionIds.map((id) => {
          const item = PINYIN_BY_ID[id]
          return <button
            type="button"
            key={id}
            className={waveDone && id === target.id ? 'is-correct' : ''}
            onClick={() => chooseWhole(id)}
            disabled={waveDone}
          >
            {item.marked}
          </button>
        })}
      </div>
    </div>
  }

  const previewText = preview
    ? (preview.legal ? preview.marked : '不可拼')
    : baseCheck
      ? (baseCheck.legal ? `${baseCheck.base} · 待选声调` : '不可拼')
      : '？'
  const previewInvalid = Boolean((preview && !preview.legal) || (baseCheck && !baseCheck.legal))

  return <div className="workshop-layout">
    <div className="prompt-object">
      <img src={target.image} alt={target.word} />
      <strong>{target.hanzi} · {target.word}</strong>
      <PronounceButton item={target} />
    </div>
    <div className="workshop-controls">
      <div className="syllable-slots">
        <span className={effectiveInitial ? 'is-picked' : ''}>{effectiveInitial || '声母'}</span>
        <b>+</b>
        <span className={effectiveFinal ? 'is-picked' : ''}>{effectiveFinal || '韵母'}</span>
        <b>+</b>
        <span className={effectiveTone !== null ? 'is-picked' : ''}>
          {effectiveTone !== null ? `${TONE_ROUTE_COPY[effectiveTone].mark} ${effectiveTone === 0 ? '轻声' : `${effectiveTone}声`}` : '声调'}
        </span>
        <b aria-hidden="true">=</b>
        <span className={`forge-preview ${previewInvalid ? 'is-invalid' : ''}`}>
          {previewText}
        </span>
      </div>
      {ruleNote && <div className="forge-rule-note"><Sparkles aria-hidden="true" /><span>{ruleNote}</span></div>}
      <div className="parts-rack">
        <div>
          <span className="rail-label">声母</span>
          {wave.initials.map((value) => (
            <button
              type="button"
              key={value}
              className={effectiveInitial === value ? 'is-selected' : ''}
              onClick={() => { playSfx('gear-click'); setSelected((cur) => ({ ...cur, initial: value })) }}
              disabled={waveDone}
            >
              {value}
            </button>
          ))}
        </div>
        <div>
          <span className="rail-label">韵母</span>
          {wave.finals.map((value) => (
            <button
              type="button"
              key={value}
              className={effectiveFinal === value ? 'is-selected' : ''}
              onClick={() => { playSfx('gear-click'); setSelected((cur) => ({ ...cur, final: value })) }}
              disabled={waveDone}
            >
              {value}
            </button>
          ))}
        </div>
        <div>
          <span className="rail-label">声调</span>
          {wave.tones.map((value) => (
            <button
              type="button"
              key={value}
              className={effectiveTone === value ? 'is-selected' : ''}
              onClick={() => { playSfx('kite-note', { tone: value }); setSelected((cur) => ({ ...cur, tone: value })) }}
              disabled={waveDone}
            >
              {TONE_ROUTE_COPY[value].mark} {value === 0 ? '轻声' : `${value}声`}
            </button>
          ))}
        </div>
      </div>
      <div className="forge-actions">
        <button type="button" className="sound-button" onClick={auditionAssembled} disabled={!preview?.legal}>
          <Volume2 />试听当前拼读
        </button>
        <button type="button" className="machine-button" onClick={submitParts} disabled={waveDone}>
          <Sparkles />转动合音机
        </button>
      </div>
    </div>
  </div>
}

function TypeForgeGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const waves = challenge.waves
  const [waveIndex, setWaveIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [waveMistakes, setWaveMistakes] = useState(0)
  const [results, setResults] = useState([])
  const [skillUsedInWave, setSkillUsedInWave] = useState(false)
  const [feedback, setFeedback] = useState('拨动声母、韵母和声调滑轨，可以随时试听拼出来的声音。')
  const [success, setSuccess] = useState(false)

  const wave = waves[waveIndex]
  const target = PINYIN_BY_ID[wave.targetId]
  const isWholeMode = wave.mode === 'whole' || !canAssemblePinyinParts(target)

  function handleWaveDone(completedTarget) {
    const nextResults = [...results, itemResult(completedTarget, waveMistakes, Math.max(1, waveMistakes + 1))]
    setResults(nextResults)
    if (waveIndex < waves.length - 1) {
      window.setTimeout(() => {
        setWaveIndex((v) => v + 1)
        setWaveMistakes(0)
        setSkillUsedInWave(false)
        setFeedback('第一枚活字铸好了，再来拼下一枚！')
      }, 420)
    } else {
      setSuccess(true)
      playSfx('stage-star')
      setFeedback('活字机关咬合转动，音节全部铸造完成！')
    }
  }

  return <GameFrame
    challenge={challenge}
    prompt={isWholeMode ? (target.whole ? '找到整体认读音节' : '找到完整音节') : '拨动活字滑轨，拼出正确音节'}
    detail={isWholeMode ? `听词语「${target.word}」，选择「${target.hanzi}」的完整拼音。` : `第 ${waveIndex + 1} 枚：${formatTargetInWord(target)}`}
    narrationCue={isWholeMode ? 'game-complete-syllable' : 'game-syllable-build'}
    mistakes={mistakes}
    waveIndex={waveIndex}
    waveCount={waves.length}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsedInWave}
    onUseSkill={() => { setSkillUsedInWave(true); onUseSkill?.(); setFeedback('灵力替你锁准了起音滑轨，再配好韵母和声调吧！') }}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: waves.length, attempts, mistakes, itemResults: results })}
  >
    <TypeForgeWave
      key={`${challenge.id}-${wave.id}`}
      wave={wave}
      skillActive={skillUsedInWave}
      onAttempt={() => setAttempts((v) => v + 1)}
      onMistake={() => { setMistakes((v) => v + 1); setWaveMistakes((v) => v + 1) }}
      onFeedback={setFeedback}
      onWaveDone={handleWaveDone}
    />
  </GameFrame>
}

function BambooBeatWave({ wave, skillActive, onAttempt, onMistake, onFeedback, onWaveDone }) {
  const [phase, setPhase] = useState('drum')
  const [beats, setBeats] = useState(0)
  const [selected, setSelected] = useState([])
  const [waveDone, setWaveDone] = useState(false)

  const targetItem = PINYIN_BY_ID[wave.targetId]
  const effectiveBeats = skillActive && phase === 'drum' ? wave.beatCount : beats

  function tapDrum() {
    if (phase !== 'drum' || waveDone) return
    playSfx('drum-hit')
    setBeats((cur) => (cur >= 4 ? 1 : cur + 1))
  }

  function confirmBeats() {
    if (phase !== 'drum' || waveDone) return
    onAttempt()
    if (effectiveBeats === wave.beatCount) {
      playSfx('seal-fix')
      setPhase('order')
      onFeedback(`敲出了 ${wave.beatCount} 拍！现在按顺序把词音放上竹鼓。`)
    } else {
      playSfx('retry-soft')
      onMistake(null)
      onFeedback(`刚才敲了 ${effectiveBeats} 拍，再听一次仔细数一数有几拍。`)
    }
  }

  function chooseTile(tile) {
    if (phase !== 'order' || waveDone || selected.includes(tile.key)) return
    onAttempt()
    const expectedKey = wave.correctOrder[selected.length]
    if (tile.key !== expectedKey) {
      playSfx('retry-soft')
      onMistake(null)
      onFeedback('这一拍的声音还没轮到，再听一遍顺序。')
      return
    }
    playSfx('drum-hit')
    const next = [...selected, tile.key]
    setSelected(next)
    if (next.length === wave.correctOrder.length) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(`${wave.displayText} 的 ${wave.beatCount} 拍全都敲齐了！`)
      onWaveDone(wave.tiles.map((t) => PINYIN_BY_ID[t.itemId]).filter(Boolean))
    } else {
      onFeedback('这一拍落对了，继续敲下一拍。')
    }
  }

  return <div className="syllable-beats-layout">
    <div className="prompt-object">
      {wave.image ? <img src={wave.image} alt={wave.displayText} /> : <span className="sentence-badge"><Drum /></span>}
      <strong>{wave.displayText}</strong>
      {wave.mode === 'sentence'
        ? <NarrationButton cue={`sentence-${wave.sentenceId}`} text={wave.displayText} label={`播放短句：${wave.displayText}`} />
        : <button type="button" className="sound-button" onClick={() => speakNarration(null, wave.displayText)} aria-label={`播放${wave.displayText}的读音`}><Volume2 />听完整词语</button>}
    </div>

    {phase === 'drum' ? (
      <div className="drum-pad-board">
        <div className="drum-nodes" aria-label={`当前敲击 ${effectiveBeats} 拍`}>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={n <= effectiveBeats ? 'is-lit' : ''}>{n}</span>
          ))}
        </div>
        <div className="drum-actions">
          <button type="button" className="drum-big-button" onClick={tapDrum}>
            <Drum aria-hidden="true" />
            <span>敲竹鼓 ({effectiveBeats} 拍)</span>
          </button>
          <div className="drum-sub-buttons">
            <button type="button" className="quiet-button" onClick={() => setBeats(0)}>重敲</button>
            <button type="button" className="primary-action" onClick={confirmBeats} disabled={effectiveBeats === 0}>
              <Check />定拍出鼓面
            </button>
          </div>
        </div>
      </div>
    ) : (
      <div className="drum-order-stage">
        <div className="bamboo-drums">
          {wave.correctOrder.map((key, index) => {
            const tile = wave.tiles.find((t) => t.key === key)
            const filled = index < selected.length
            return <span key={key} className={filled ? 'is-filled' : ''}>
              <i>{index + 1}</i>
              <b>{filled ? tile?.label : '？'}</b>
            </span>
          })}
        </div>
        <div className="beat-tiles">
          {wave.tiles.map((tile) => (
            <div key={tile.key} className={`beat-tile-wrap ${selected.includes(tile.key) ? 'is-used' : ''}`}>
              {wave.mode === 'sentence' && (
                <NarrationButton
                  className="is-compact"
                  cue={`sentence-chunk-${tile.wordId}`}
                  text={tile.label}
                  label={`播放短句片段：${tile.label}`}
                />
              )}
              <button
                type="button"
                onClick={() => chooseTile(tile)}
                disabled={selected.includes(tile.key) || waveDone}
              >
                {tile.label}{tile.hanzi ? <small>{tile.hanzi}</small> : null}
              </button>
            </div>
          ))}
        </div>
      </div>
    )}
    {targetItem && <span className="sr-only">{targetItem.word}</span>}
  </div>
}

function BambooBeatGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const waves = challenge.waves
  const [waveIndex, setWaveIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [waveMistakes, setWaveMistakes] = useState(0)
  const [results, setResults] = useState([])
  const [skillUsedInWave, setSkillUsedInWave] = useState(false)
  const [feedback, setFeedback] = useState('听声音，亲手敲出对应的拍数，再把词音摆回竹鼓。')
  const [success, setSuccess] = useState(false)

  const wave = waves[waveIndex]

  function handleWaveDone(items) {
    const waveResults = (items.length ? items : [PINYIN_BY_ID[wave.targetId]]).map((item) => itemResult(item, waveMistakes, Math.max(1, waveMistakes + 1)))
    const nextResults = [...results, ...waveResults]
    setResults(nextResults)
    if (waveIndex < waves.length - 1) {
      window.setTimeout(() => {
        setWaveIndex((v) => v + 1)
        setWaveMistakes(0)
        setSkillUsedInWave(false)
        setFeedback('第一面竹鼓敲响了，再来听下一段节拍！')
      }, 420)
    } else {
      setSuccess(true)
      playSfx('stage-star')
      setFeedback('整段竹鼓连奏完成，韵律清亮！')
    }
  }

  return <GameFrame
    challenge={challenge}
    prompt="敲竹鼓数拍，再按顺序落音"
    detail={`第 ${waveIndex + 1}/${waves.length} 段：${wave.displayText}`}
    mistakes={mistakes}
    waveIndex={waveIndex}
    waveCount={waves.length}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsedInWave}
    onUseSkill={() => { setSkillUsedInWave(true); onUseSkill?.(); setFeedback('灵力帮你在鼓面上点亮了准确拍数！') }}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: waves.length, attempts, mistakes, itemResults: results })}
  >
    <BambooBeatWave
      key={`${challenge.id}-${wave.id}`}
      wave={wave}
      skillActive={skillUsedInWave}
      onAttempt={() => setAttempts((v) => v + 1)}
      onMistake={() => { setMistakes((v) => v + 1); setWaveMistakes((v) => v + 1) }}
      onFeedback={setFeedback}
      onWaveDone={handleWaveDone}
    />
  </GameFrame>
}

function applyOrthographyTools(wrong, activeTools) {
  let result = wrong
  if (activeTools.includes('hide-dots')) {
    result = result
      .normalize('NFD')
      .replaceAll('\u0308', '')
      .normalize('NFC')
      .replaceAll('ü', 'u')
  }
  if (activeTools.includes('guide-y') && !result.startsWith('y')) result = `y${result}`
  if (activeTools.includes('guide-w') && !result.startsWith('w')) result = `w${result}`
  return result.normalize('NFC')
}

function ScriptRestorerWave({ wave, skillActive, onAttempt, onMistake, onFeedback, onWaveDone }) {
  const target = PINYIN_BY_ID[wave.targetId]
  const [selectedTone, setSelectedTone] = useState(wave.wrongTone ?? 1)
  const [placedIndex, setPlacedIndex] = useState(wave.wrongVowelIndex ?? -1)
  const [dirty, setDirty] = useState(false)
  const [activeTools, setActiveTools] = useState([])
  const [waveDone, setWaveDone] = useState(false)

  const displayTone = dirty
    ? selectedTone
    : (skillActive && wave.mode === 'tone-hat' ? wave.correctTone : (wave.wrongTone ?? null))
  const displayIndex = dirty
    ? placedIndex
    : (skillActive && wave.mode === 'tone-hat' ? wave.correctVowelIndex : (wave.wrongVowelIndex ?? -1))

  const liveToneWord = useMemo(() => {
    if (wave.mode !== 'tone-hat') return ''
    if (!dirty && !skillActive) return wave.wrong
    if (displayTone === 0) return wave.letters.join('')
    if (displayTone === null || displayIndex < 0) return wave.wrong
    return wave.letters.map((ch, idx) => (idx === displayIndex ? markPinyin(`${ch}${displayTone}`) : ch)).join('')
  }, [dirty, displayIndex, displayTone, skillActive, wave])

  const effectiveTools = useMemo(() => {
    if (!skillActive || wave.mode !== 'orthography-seal') return activeTools
    return [...new Set([...activeTools, wave.requiredTools[0]])]
  }, [activeTools, skillActive, wave])

  const liveSealWord = wave.mode === 'orthography-seal' ? applyOrthographyTools(wave.wrong, effectiveTools) : ''

  function selectHat(tone) {
    if (waveDone) return
    playSfx('kite-note', { tone })
    setSelectedTone(tone)
    setDirty(true)
    if (tone !== 0 && placedIndex < 0) {
      const firstVowel = wave.letters.findIndex((ch) => 'aeiouü'.includes(ch))
      if (firstVowel >= 0) setPlacedIndex(firstVowel)
    }
  }

  function applyToneToLetter(idx, overrideTone = null) {
    if (waveDone) return
    playSfx('gear-click')
    const nextTone = overrideTone !== null ? overrideTone : (selectedTone === 0 ? (wave.wrongTone || 1) : selectedTone)
    setSelectedTone(nextTone)
    setPlacedIndex(idx)
    setDirty(true)
  }

  function submitToneHat() {
    if (waveDone) return
    onAttempt()
    const ok = displayTone === wave.correctTone && (wave.correctTone === 0 || displayIndex === wave.correctVowelIndex)
    if (ok) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(wave.rule)
      onWaveDone(target)
    } else {
      playSfx('retry-soft')
      onMistake(null)
      onFeedback('声调帽的声调或所在元音还差一点，记得“有 a 找 a，iu 并列标在后”。')
    }
  }

  function toggleTool(toolId) {
    if (waveDone) return
    playSfx('gear-click')
    setActiveTools((cur) => cur.includes(toolId) ? cur.filter((id) => id !== toolId) : [...cur, toolId])
  }

  function submitSeal() {
    if (waveDone) return
    onAttempt()
    const ok = liveSealWord.normalize('NFC') === wave.correct.normalize('NFC')
    if (ok) {
      setWaveDone(true)
      playSfx('seal-fix')
      onFeedback(wave.rule)
      onWaveDone(target)
    } else {
      playSfx('retry-soft')
      onMistake(null)
      onFeedback('再检查一次正字印章，看看要不要藏起 ü 两点或请 y/w 引路。')
    }
  }

  if (wave.mode === 'tone-hat') {
    return <div className="repair-workbench">
      <div className="prompt-object compact-object">
        <img src={target.image} alt={target.word} />
        <div>
          <strong>{target.word}</strong>
          <small>待修石刻：{wave.wrong}</small>
        </div>
        <PronounceButton item={target} />
      </div>

      <div className="tone-hat-palette" role="group" aria-label="选择声调帽">
        {wave.toneOptions.map((tone) => (
          <button
            type="button"
            key={tone}
            draggable={!waveDone}
            onDragStart={(event) => event.dataTransfer.setData('text/plain', String(tone))}
            className={displayTone === tone ? 'is-selected' : ''}
            onClick={() => selectHat(tone)}
            disabled={waveDone}
          >
            <strong>{TONE_ROUTE_COPY[tone].mark}</strong>
            <small>{TONE_ROUTE_COPY[tone].name}</small>
          </button>
        ))}
      </div>

      <div className="letter-slot-row" aria-label="点击或拖放声调帽到元音字母上">
        {wave.letters.map((letter, idx) => {
          const rendered = displayTone !== null && displayTone !== 0 && idx === displayIndex
            ? markPinyin(`${letter}${displayTone}`)
            : letter
          const isVowel = 'aeiouü'.includes(letter)
          return <button
            type="button"
            key={`${letter}-${idx}`}
            className={`letter-block ${isVowel ? 'is-vowel' : ''} ${idx === displayIndex && displayTone !== null ? 'is-capped' : ''}`}
            onClick={() => applyToneToLetter(idx)}
            onDragOver={(event) => { if (isVowel) event.preventDefault() }}
            onDrop={(event) => {
              if (!isVowel) return
              event.preventDefault()
              const dropped = Number(event.dataTransfer.getData('text/plain'))
              if (Number.isInteger(dropped)) applyToneToLetter(idx, dropped)
            }}
            disabled={!isVowel || waveDone}
            aria-label={`把声调放到字母 ${letter} 上`}
          >
            {rendered}
          </button>
        })}
      </div>

      <div className="repair-preview-bar">
        <span>当前声纹：<strong>{liveToneWord}</strong></span>
        <button type="button" className="primary-action" onClick={submitToneHat} disabled={waveDone || (!dirty && !skillActive)}>
          <Hammer />刻入声纹
        </button>
      </div>
    </div>
  }

  return <div className="repair-workbench">
    <div className="prompt-object compact-object">
      <img src={target.image} alt={target.word} />
      <div>
        <strong>{target.word}</strong>
        <small>待修石刻：{wave.wrong}</small>
      </div>
      <PronounceButton item={target} />
    </div>

    <div className="seal-tablet">
      <small>实时修补效果</small>
      <div className={`broken-spelling ${waveDone ? 'is-fixed' : ''}`}>{liveSealWord}</div>
    </div>

    <div className="seal-tool-row">
      {SEAL_TOOLS.map((tool) => (
        <button
          type="button"
          key={tool.id}
          className={effectiveTools.includes(tool.id) ? 'is-selected' : ''}
          onClick={() => toggleTool(tool.id)}
          disabled={waveDone}
        >
          {tool.label}
        </button>
      ))}
    </div>

    <div className="repair-preview-bar">
      <button type="button" className="primary-action" onClick={submitSeal} disabled={waveDone}>
        <Hammer />落印修好
      </button>
    </div>
  </div>
}

function ScriptRestorerGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const waves = challenge.waves
  const [waveIndex, setWaveIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [waveMistakes, setWaveMistakes] = useState(0)
  const [results, setResults] = useState([])
  const [skillUsedInWave, setSkillUsedInWave] = useState(false)
  const [feedback, setFeedback] = useState('先选声调帽或正字印章，再点石刻字母完成修补。')
  const [success, setSuccess] = useState(false)

  const wave = waves[waveIndex]
  const target = PINYIN_BY_ID[wave.targetId]

  function handleWaveDone(completedTarget) {
    const nextResults = [...results, itemResult(completedTarget, waveMistakes, Math.max(1, waveMistakes + 1))]
    setResults(nextResults)
    if (waveIndex < waves.length - 1) {
      window.setTimeout(() => {
        setWaveIndex((v) => v + 1)
        setWaveMistakes(0)
        setSkillUsedInWave(false)
        setFeedback('第一块声纹修好了，再来修下一块！')
      }, 420)
    } else {
      setSuccess(true)
      playSfx('stage-star')
      setFeedback('两块石刻的拼写规则都修好了！')
    }
  }

  return <GameFrame
    challenge={challenge}
    prompt={wave.mode === 'tone-hat' ? '把声调帽戴到正确的元音上' : '用正字印章修好拼写'}
    detail={`第 ${waveIndex + 1}/${waves.length} 块：修好「${target.word}」的声纹`}
    mistakes={mistakes}
    waveIndex={waveIndex}
    waveCount={waves.length}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsedInWave}
    onUseSkill={() => { setSkillUsedInWave(true); onUseSkill?.(); setFeedback('灵力帮你在石刻上点出了关键一笔！') }}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: waves.length, attempts, mistakes, itemResults: results })}
  >
    <ScriptRestorerWave
      key={`${challenge.id}-${wave.id}`}
      wave={wave}
      skillActive={skillUsedInWave}
      onAttempt={() => setAttempts((v) => v + 1)}
      onMistake={() => { setMistakes((v) => v + 1); setWaveMistakes((v) => v + 1) }}
      onFeedback={setFeedback}
      onWaveDone={handleWaveDone}
    />
  </GameFrame>
}

function MistClueEmblem({ wave }) {
  if (wave.ruleType === 'tone') {
    const toneInfo = TONE_ROUTE_COPY[wave.clueValue] || TONE_ROUTE_COPY[1]
    return <div className="mist-clue-emblem is-tone" aria-hidden="true">
      <ToneLine tone={wave.clueValue} />
      <small>{toneInfo.mark} {toneInfo.name}</small>
    </div>
  }
  if (wave.ruleType === 'whole') {
    return <div className="mist-clue-emblem" aria-hidden="true">
      <strong>整</strong>
      <small>整体认读</small>
    </div>
  }
  return <div className="mist-clue-emblem" aria-hidden="true">
    <strong>{wave.clueValue || '?'}</strong>
    <small>{wave.ruleType === 'final' ? '韵母' : '声母'}</small>
  </div>
}

function MistSeekerGame({ challenge, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(challenge.id, challenge.game, onComplete)
  const wave = challenge.waves[0]
  const exampleItem = PINYIN_BY_ID[wave.exampleItemId] || PINYIN_BY_ID[wave.targetId]
  const [revealed, setRevealed] = useState([])
  const [collected, setCollected] = useState([])
  const [dimmed, setDimmed] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [skillUsed, setSkillUsed] = useState(false)
  const [feedback, setFeedback] = useState('先听蓝色小喇叭或「听示范」，再点云团听词语，把一样的词物收入灯笼。')

  const success = collected.length >= wave.matchCount

  function revealCloud(itemId) {
    const item = PINYIN_BY_ID[itemId]
    if (item) speakPinyinItem(item)
    if (revealed.includes(itemId)) return
    playSfx('cloud-part')
    setRevealed((prev) => [...prev, itemId])
  }

  function triggerSkill() {
    if (skillUsed || success) return
    setSkillUsed(true)
    onUseSkill?.()
    setRevealed(wave.cards.map((c) => c.itemId))
    const falseIds = wave.cards.filter((c) => !c.isMatch).map((c) => c.itemId).slice(0, 2)
    setDimmed(falseIds)
    setFeedback('一阵清风吹散了所有云雾，还吹走了两枚干扰词物！')
  }

  function collectCard(card) {
    if (success || collected.includes(card.itemId) || dimmed.includes(card.itemId)) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (card.isMatch) {
      playSfx('seal-fix')
      const next = [...collected, card.itemId]
      setCollected(next)
      if (next.length >= wave.matchCount) {
        playSfx('stage-star')
        setFeedback(`太棒了！${wave.matchCount} 件目标词物全都收进共鸣灯笼了。`)
      } else {
        setFeedback(`收好第 ${next.length}/${wave.matchCount} 件「${PINYIN_BY_ID[card.itemId].word}」，继续找！`)
      }
    } else {
      playSfx('retry-soft')
      setMistakes((v) => v + 1)
      setDimmed((prev) => [...prev, card.itemId])
      setFeedback(`「${PINYIN_BY_ID[card.itemId].word}」不符合这次的线索，再点「听示范」对比一下。`)
    }
  }

  const itemResults = wave.cards
    .filter((c) => c.isMatch)
    .map((c) => itemResult(PINYIN_BY_ID[c.itemId], mistakes, attempts))

  return <GameFrame
    challenge={challenge}
    prompt={wave.clueLabel}
    detail={`听示范「${exampleItem.word}」里的「${exampleItem.hanzi}」，再拨云找出 ${wave.matchCount} 件一样的词物。`}
    narrationCue={null}
    narrationText={wave.clueAudioText}
    mistakes={mistakes}
    waveIndex={0}
    waveCount={1}
    combo={combo}
    skillCharges={skillCharges}
    skillUsedInWave={skillUsed}
    onUseSkill={triggerSkill}
    feedback={feedback}
    success={success}
    onContinue={() => finish({ correct: wave.matchCount, attempts, mistakes, itemResults })}
  >
    <div className="mist-clue-banner">
      <MistClueEmblem wave={wave} />
      <div className="mist-clue-copy">
        <small>听示范，找一样的音</small>
        <strong>例词：{exampleItem.word}（{exampleItem.marked}）</strong>
      </div>
      <div className="mist-clue-actions">
        <NarrationButton cue={null} text={wave.clueAudioText} label="听题目线索" />
        <PronounceButton item={exampleItem} label={`听示范：${exampleItem.word}`} />
      </div>
    </div>
    <div className="mist-lantern-bar">
      <span>共鸣灯笼：<strong>{collected.length} / {wave.matchCount}</strong></span>
      <div className="lantern-dots" aria-hidden="true">
        {Array.from({ length: wave.matchCount }, (_, idx) => (
          <i key={idx} className={idx < collected.length ? 'is-lit' : ''} />
        ))}
      </div>
    </div>
    <div className="mist-cloud-grid">
      {wave.cards.map((card) => {
        const item = PINYIN_BY_ID[card.itemId]
        const isRevealed = revealed.includes(card.itemId)
        const isCollected = collected.includes(card.itemId)
        const isDimmed = dimmed.includes(card.itemId)
        return <div key={card.itemId} className={`mist-card ${isRevealed ? 'is-revealed' : ''} ${isCollected ? 'is-collected' : ''} ${isDimmed ? 'is-dimmed' : ''}`}>
          {!isRevealed ? (
            <button type="button" className="cloud-cover" onClick={() => revealCloud(card.itemId)}>
              <Cloud aria-hidden="true" />
              <span>拨开听音</span>
            </button>
          ) : (
            <div className="mist-card-inner">
              <button
                type="button"
                className="mist-audition-face"
                onClick={() => speakPinyinItem(item)}
                aria-label={`播放${item.word}的读音`}
              >
                <img src={item.image} alt={item.word} />
                <strong>{item.word}</strong>
                {item.word.length > 1 && <small className="mist-hanzi-tag">「{item.hanzi}」</small>}
              </button>
              <div className="mist-card-actions">
                <button type="button" className="icon-button" onClick={() => speakPinyinItem(item)} aria-label={`试听${item.word}`}>
                  <Volume2 />
                </button>
                <button
                  type="button"
                  className="collect-button"
                  onClick={() => collectCard(card)}
                  disabled={isCollected || isDimmed || success}
                >
                  {isCollected ? <><Check />已收入</> : '收入灯笼'}
                </button>
              </div>
            </div>
          )}
        </div>
      })}
    </div>
  </GameFrame>
}

export function BossResonanceGame({ boss, companionId, combo, skillCharges, onUseSkill, onComplete }) {
  const finish = useCompleteOnce(boss.id, 'boss', onComplete)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [phaseMistakes, setPhaseMistakes] = useState(0)
  const [results, setResults] = useState([])
  const [skillUsedInPhase, setSkillUsedInPhase] = useState(false)
  const [feedback, setFeedback] = useState(`静默封印阻挡着${boss.instrument.name}，先突破第一重声调风障！`)
  const [success, setSuccess] = useState(false)

  const phase = boss.phases[phaseIndex]

  function handlePhaseDone(completedItems) {
    const items = Array.isArray(completedItems) ? completedItems : [completedItems]
    const nextResults = [...results, ...items.map((item) => itemResult(item, phaseMistakes, Math.max(1, phaseMistakes + 1)))]
    setResults(nextResults)
    if (phaseIndex < boss.phases.length - 1) {
      window.setTimeout(() => {
        setPhaseIndex((v) => v + 1)
        setPhaseMistakes(0)
        setSkillUsedInPhase(false)
        setFeedback(`封印裂开了一层！准备破除第 ${phaseIndex + 2} 重封印！`)
      }, 450)
    } else {
      setSuccess(true)
      playSfx('stage-star')
      setFeedback(`${boss.instrument.name}彻底共鸣，整片山海重新亮起来了！`)
    }
  }

  return <section className="game-card game-boss" style={{ '--game-accent': '#b94b3f' }}>
    <header className="game-heading">
      <span className="game-mark" aria-hidden="true">主</span>
      <div className="game-heading-copy">
        <div className="game-meta-badges">
          <small>区域主器唤醒战 · {boss.instrument.name}</small>
          <span className="wave-pill">封印 {phaseIndex + (success ? 1 : 0)}/3</span>
          {combo > 0 && <span className="combo-pill"><Flame aria-hidden="true" />连击 x{combo}</span>}
        </div>
        <div className="game-prompt-row">
          <h1>{phase.title}</h1>
          <div className="pre-reader-tools">
            <NarrationButton cue="game-synthesis" text={`${boss.instrument.title}。${phase.title}。用刚才学会的本领击破封印。`} auto autoKey={`${boss.id}:${phaseIndex}`} label="播放首领战语音提示" />
            <ActionPictograms />
          </div>
        </div>
        <div className="boss-seal-bar" aria-label={`封印破除进度 ${success ? 3 : phaseIndex}/3`}>
          {boss.phases.map((entry, idx) => (
            <span key={entry.id} className={idx < phaseIndex || success ? 'is-broken' : idx === phaseIndex ? 'is-current' : ''}>
              {idx < phaseIndex || success ? '已破除' : `封印 ${idx + 1}`}
            </span>
          ))}
        </div>
      </div>
      <div className="game-heading-meta">
        <CompanionSkillBar
          companionId={companionId}
          skillCharges={skillCharges}
          skillUsedInWave={skillUsedInPhase}
          disabled={success}
          onUseSkill={() => { setSkillUsedInPhase(true); onUseSkill?.(); setFeedback('伙伴释放灵力护持，这一段更容易过关了！') }}
        />
        <span className="mistake-counter">试了 {mistakes + 1} 次</span>
      </div>
    </header>
    <FeedbackBar feedback={feedback} mistakes={mistakes} success={success} />
    <div className="game-board">
      {phase.kind === 'kite-surge' && (
        <SkyKiteWave
          key={`${boss.id}-${phase.id}`}
          wave={phase.wave}
          skillActive={skillUsedInPhase}
          onAttempt={() => setAttempts((v) => v + 1)}
          onMistake={() => { setMistakes((v) => v + 1); setPhaseMistakes((v) => v + 1) }}
          onFeedback={setFeedback}
          onWaveDone={(item) => handlePhaseDone(item)}
        />
      )}
      {phase.kind === 'forge-lock' && (
        <TypeForgeWave
          key={`${boss.id}-${phase.id}`}
          wave={phase.wave}
          skillActive={skillUsedInPhase}
          onAttempt={() => setAttempts((v) => v + 1)}
          onMistake={() => { setMistakes((v) => v + 1); setPhaseMistakes((v) => v + 1) }}
          onFeedback={setFeedback}
          onWaveDone={(item) => handlePhaseDone(item)}
        />
      )}
      {phase.kind === 'drum-resonance' && (
        <BambooBeatWave
          key={`${boss.id}-${phase.id}`}
          wave={phase.wave}
          skillActive={skillUsedInPhase}
          onAttempt={() => setAttempts((v) => v + 1)}
          onMistake={() => { setMistakes((v) => v + 1); setPhaseMistakes((v) => v + 1) }}
          onFeedback={setFeedback}
          onWaveDone={(items) => handlePhaseDone(items)}
        />
      )}
    </div>
    <footer className="game-action-row">
      {success
        ? <button type="button" className="primary-action" onClick={() => finish({ correct: 3, attempts: Math.max(3, attempts), mistakes, itemResults: results })}><Sparkles />唤醒{boss.instrument.name}<ArrowRight /></button>
        : <span>三步连破封印，就能唤醒整片区域的声音！</span>}
    </footer>
  </section>
}

const GAME_COMPONENTS = Object.freeze({
  'sky-kite': SkyKiteGame,
  'lotus-crossing': LotusCrossingGame,
  'type-forge': TypeForgeGame,
  'bamboo-beat': BambooBeatGame,
  'script-restorer': ScriptRestorerGame,
  'mist-seeker': MistSeekerGame,
})

export function GameShell({ challenge, combo = 0, skillCharges = 0, onUseSkill, onComplete }) {
  const Component = GAME_COMPONENTS[challenge.game]
  return <Component
    key={challenge.id}
    challenge={challenge}
    combo={combo}
    skillCharges={skillCharges}
    onUseSkill={onUseSkill}
    onComplete={onComplete}
  />
}

export function ResetGameButton({ onReset }) {
  return <button type="button" className="quiet-button" onClick={onReset}><RotateCcw />重新开始这一题</button>
}
