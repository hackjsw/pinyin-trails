import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Ear, Eye, GripVertical, MousePointer2, Move, RotateCcw, Send, Sparkles, Volume2, Waves } from 'lucide-react'
import { MOUTH_SHAPE_BY_ID, MOUTH_SHAPES, PINYIN_BY_ID, PINYIN_ITEMS, SENTENCE_BY_ID, SORT_CASE_BY_ID, SPELLING_CASES, WORD_BY_ID, WORD_ITEMS } from './content/pinyinContent.js'
import { COMPANION_BY_ID } from './content/storyContent.js'
import { canAssemblePinyinParts, markPinyin, stripTone } from './domain/pinyinRules.js'
import { GAME_FAMILIES, seededShuffle } from './domain/training.js'
import { speakPinyinItem } from './audio/pronunciationAudio.js'
import { formatSyllableBuildSuccess, formatTargetInWord, formatToneTraceDetail } from './gameFeedback.js'
import { NarrationButton } from './NarrationButton.jsx'

const SPELLING_BY_ID = Object.freeze(Object.fromEntries(SPELLING_CASES.map((entry) => [entry.id, entry])))
const GAME_NARRATION_CUES = Object.freeze({
  'initial-search': 'game-initial-search',
  'final-match': 'game-final-match',
  'tone-trace': 'game-tone-route',
  'syllable-build': 'game-syllable-build',
  'listen-stones': 'game-listen-stones',
  'picture-search': 'game-picture-search',
  'spelling-repair': 'game-spelling-repair',
  'word-team': 'game-word-team',
  'mouth-shape-match': 'game-mouth-shape-match',
  'sound-sort': 'game-sound-sort',
  'syllable-beats': 'game-syllable-beats',
  'sentence-echo': 'game-sentence-echo',
})

function unique(values) {
  return [...new Set(values.filter((value) => value !== undefined && value !== null))]
}

function assistHint(challenge, target, fallback, specific = '') {
  if (!challenge.assist) return fallback
  const companion = COMPANION_BY_ID[challenge.companionId]
  if (!companion) return fallback
  if (specific) return `${companion.name}来帮忙：${specific}`
  if (companion.abilityId === 'final-shape') return `涟涟画出水纹口型：再听韵尾 ${target?.final || ''}，看嘴巴怎样变化。`
  if (companion.abilityId === 'tone-contour') {
    const route = TONE_ROUTE_COPY[target?.tone]
    return `铃豆亮起钟光：${route ? `${route.name}${route.cue}` : '先听声音的高低'}，再试一次。`
  }
  if (companion.abilityId === 'remove-part') return '巧巧敲了敲机关：先检查开头、韵尾和声调，换掉不合适的零件。'
  if (companion.abilityId === 'chunk-replay') return '星点把声音放慢分开了：先听第一小段，再接后面的声音。'
  return '音芽按顺序提醒：先听一遍，再看画面，最后点答案。'
}

function completeSyllableOptions(target, optionIds, seed) {
  const sourceItems = optionIds.map((id) => PINYIN_BY_ID[id]).filter(Boolean)
  return seededShuffle(unique([
    target.id,
    ...sourceItems.filter((item) => !canAssemblePinyinParts(item)).map((item) => item.id),
    ...PINYIN_ITEMS.filter((item) => !canAssemblePinyinParts(item)).map((item) => item.id),
  ]).slice(0, 4), seed).map((id) => PINYIN_BY_ID[id])
}

function useCompleteOnce(challenge, onComplete) {
  const startedAt = useRef(0)
  const completed = useRef(false)
  useEffect(() => {
    startedAt.current = Date.now()
    completed.current = false
  }, [challenge.id])
  return (details) => {
    if (completed.current) return
    completed.current = true
    const durationMs = Math.max(0, Date.now() - (startedAt.current || Date.now()))
    const fallbackItemDuration = Math.round(durationMs / Math.max(1, details.itemResults.length))
    onComplete({
      challengeId: challenge.id,
      game: challenge.game,
      correct: details.correct ?? 1,
      attempts: Math.max(1, details.attempts),
      mistakes: details.mistakes,
      durationMs,
      itemResults: details.itemResults.map((entry) => ({ ...entry, durationMs: entry.durationMs || fallbackItemDuration })),
    }, details.assistedItemIds || [])
  }
}

function ActionPictograms() {
  return <div className="action-pictograms" aria-label="先听提示，再看画面，最后点答案">
    <span title="听提示"><Ear /></span><ArrowRight aria-hidden="true" /><span title="看画面"><Eye /></span><ArrowRight aria-hidden="true" /><span title="点答案"><MousePointer2 /></span>
  </div>
}

function FeedbackBar({ feedback, mistakes, success }) {
  const text = feedback || '仔细看一看，再开始。'
  const cue = success ? 'feedback-correct' : mistakes ? 'feedback-retry' : 'feedback-listen'
  return <div className={`game-feedback ${success ? 'is-success' : mistakes ? 'is-retry' : ''}`}>
    <span className="feedback-state" aria-hidden="true">{success ? <Check /> : mistakes ? <RotateCcw /> : <Ear />}</span>
    <span aria-live="polite">{text}</span>
    <NarrationButton className="is-compact" cue={cue} text={text} auto={success || mistakes > 0} autoKey={`${mistakes}:${success}`} label="播放答题反馈" />
  </div>
}

function GameFrame({ challenge, prompt, detail, narrationCue, mistakes, feedback, success, onContinue, children }) {
  const info = GAME_FAMILIES[challenge.game]
  const storyMission = challenge.storyMission
  const companion = challenge.assist ? COMPANION_BY_ID[challenge.companionId] : null
  const instruction = storyMission ? `${storyMission.title}。${storyMission.text}。先听提示，再看画面，最后点答案。` : `${prompt}。${detail || ''}`
  const cue = storyMission?.cue || narrationCue || GAME_NARRATION_CUES[challenge.game]
  return <section className={`game-card game-${challenge.game}`} style={{ '--game-accent': info.color }}>
    <header className="game-heading">
      <span className="game-mark" aria-hidden="true">{info.mark}</span>
      <div className="game-heading-copy">{storyMission && <div className="story-mission"><Sparkles aria-hidden="true" /><span><small>声音任务 {storyMission.step}/3</small><strong>{storyMission.title}</strong><p>{storyMission.text}</p></span></div>}<small>{info.name}</small><div className="game-prompt-row"><h1>{prompt}</h1><div className="pre-reader-tools"><NarrationButton cue={cue} text={instruction} auto autoKey={`${cue}:${instruction}`} label="播放玩法语音提示" /><ActionPictograms /></div></div>{detail && <p>{detail}</p>}</div>
      <div className="game-heading-meta">{companion && <span className="game-companion" title={`${companion.name}正在同行`}><img src={companion.listenImage} alt="" /><b>{companion.name}</b></span>}<span className="mistake-counter">试了 {mistakes + 1} 次</span></div>
    </header>
    <FeedbackBar feedback={feedback} mistakes={mistakes} success={success} />
    <div className="game-board">{children}</div>
    <footer className="game-action-row">
      {success ? <button className="primary-action" onClick={onContinue}><Check />收好这道声音<ArrowRight /></button> : <span>答错也可以继续试，声音不会跑掉。</span>}
    </footer>
  </section>
}

function PronounceButton({ item, label = '听词语', onPlay }) {
  return <button className="sound-button" onClick={() => { onPlay?.(); speakPinyinItem(item) }} aria-label={`播放${item.word}的读音`} title={`播放${item.word}的读音`}>
    <Volume2 />{label}
  </button>
}

function itemResult(target, mistakes, attempts, confusionId = null) {
  return { itemId: target.id, correctFirstTry: mistakes === 0, attempts, durationMs: 0, confusionId }
}

function InitialSearchGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)
  const [confusionId, setConfusionId] = useState(null)
  const completeOptions = completeSyllableOptions(target, challenge.optionIds, challenge.seed + 11)
  const options = useMemo(() => {
    const fromItems = challenge.optionIds.map((id) => PINYIN_BY_ID[id]?.initial).filter(Boolean)
    const fallback = target.initial === 'b' ? ['p', 'm', 'f'] : target.initial === 'n' ? ['l', 'd', 't'] : ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l']
    return seededShuffle(unique([target.initial, ...fromItems, ...fallback]).slice(0, 4), challenge.seed)
  }, [challenge, target.initial])

  function choose(initial) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (initial === target.initial) {
      setSuccess(true)
      setFeedback(`找到了！${formatTargetInWord(target)}从 ${initial} 起音。`)
      return
    }
    const confused = challenge.optionIds.map((id) => PINYIN_BY_ID[id]).find((item) => item?.initial === initial)
    setConfusionId(confused?.id || null)
    setMistakes((value) => value + 1)
    setFeedback(assistHint(challenge, target, '这个起音很像，再听一次。'))
  }

  function chooseComplete(id) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (id === target.id) {
      setSuccess(true)
      setFeedback(target.whole ? `找到了！${formatTargetInWord(target)}读作 ${target.marked}，是整体认读音节。` : `找到了！${formatTargetInWord(target)}读作 ${target.marked}。`)
    } else {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '这个完整音节还不一样，再听一次。'))
    }
  }

  if (!target.initial) {
    return <GameFrame challenge={challenge} prompt={target.whole ? '找到整体认读音节' : '找到完整音节'} detail={`听词语「${target.word}」，选择「${target.hanzi}」的完整拼音。`} narrationCue="game-complete-syllable" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)], assistedItemIds: challenge.assist && mistakes ? [target.id] : [] })}>
      <div className="workshop-layout">
        <div className="prompt-object"><img src={target.image} alt={target.word} /><PronounceButton item={target} /></div>
        <div className="marked-options">{completeOptions.map((item) => <button className={success && item.id === target.id ? 'is-correct' : ''} onClick={() => chooseComplete(item.id)} key={item.id} disabled={success}>{item.marked}</button>)}</div>
      </div>
    </GameFrame>
  }

  return <GameFrame challenge={challenge} prompt={`找到${formatTargetInWord(target)}的起音`} detail="声母会换位置，听清再找。" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts, confusionId)], assistedItemIds: challenge.assist && mistakes ? [target.id] : [] })}>
    <div className="prompt-object compact-object"><img src={target.image} alt={target.word} /><PronounceButton item={target} /></div>
    <div className="initial-grid">{options.map((initial) => <button key={initial} className={success && initial === target.initial ? 'is-correct' : ''} onClick={() => choose(initial)} disabled={success}>{initial}</button>)}</div>
  </GameFrame>
}

function FinalMatchGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)
  const finals = useMemo(() => {
    const source = challenge.optionIds.map((id) => PINYIN_BY_ID[id]?.final)
    return seededShuffle(unique([target.final, ...source, 'a', 'i', 'u', 'ao', 'eng']).slice(0, 4), challenge.seed + 5)
  }, [challenge, target.final])

  function place(final) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (final === target.final) {
      setSuccess(true)
      setFeedback(`清泉接住了 ${final}，读作 ${target.marked}。`)
    } else {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '泉水没有亮，再换一块韵母。'))
    }
  }

  function drop(event) {
    event.preventDefault()
    place(event.dataTransfer.getData('text/plain'))
  }

  return <GameFrame challenge={challenge} prompt="把韵母送进泉眼" detail={`给${formatTargetInWord(target)}接上韵母。`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)] })}>
    <div className="final-match-layout">
      <div className="prompt-object"><img src={target.image} alt={target.word} /><strong>{target.hanzi}</strong><PronounceButton item={target} /></div>
      <div className={`final-spring ${success ? 'is-filled' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={drop}><Waves /><span>{success ? target.final : '把韵母放到这里'}</span></div>
      <div className="final-tiles">{finals.map((final) => <button draggable onDragStart={(event) => event.dataTransfer.setData('text/plain', final)} onClick={() => place(final)} key={final} disabled={success}><GripVertical />{final}</button>)}</div>
    </div>
  </GameFrame>
}

const TONE_POINTS = Object.freeze({
  0: [[30, 50], [40, 50], [50, 50], [60, 50], [70, 50]],
  1: [[8, 35], [29, 35], [50, 35], [71, 35], [92, 35]],
  2: [[8, 72], [29, 61], [50, 49], [71, 35], [92, 18]],
  3: [[8, 30], [29, 52], [50, 70], [71, 48], [92, 24]],
  4: [[8, 18], [29, 30], [50, 45], [71, 61], [92, 76]],
})

const TONE_ROUTE_COPY = Object.freeze({
  0: { name: '轻声', cue: '轻轻短短' },
  1: { name: '一声', cue: '平平地走' },
  2: { name: '二声', cue: '往上扬' },
  3: { name: '三声', cue: '先降再扬' },
  4: { name: '四声', cue: '往下降' },
})

function ToneLine({ tone }) {
  const points = TONE_POINTS[tone]
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline vectorEffect="non-scaling-stroke" points={points.map(([x, y]) => `${x},${y}`).join(' ')} /></svg>
}

function ToneFlight({ tone, onDone }) {
  const flightStyle = Object.fromEntries(TONE_POINTS[tone].flatMap(([x, y], index) => [
    [`--tone-x-${index + 1}`, `${x}%`],
    [`--tone-y-${index + 1}`, `${y}%`],
  ]))
  const route = TONE_ROUTE_COPY[tone]
  return <div className="tone-flight" aria-label={`纸鸢沿${route.name}路线飞行`}>
    <div className="tone-flight-heading"><strong>{route.name}</strong><span>{route.cue}</span></div>
    <div className="tone-flight-track" style={flightStyle}>
      <ToneLine tone={tone} />
      <span className="tone-kite" aria-hidden="true" onAnimationEnd={onDone}><Send /></span>
    </div>
  </div>
}

function ToneTraceGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [phase, setPhase] = useState('route')
  const [hasListened, setHasListened] = useState(false)
  const routeTones = target.tone === 0 ? [0, 1, 4] : [1, 2, 3, 4]
  const [feedback, setFeedback] = useState(`先点「听目标词语」，再从${routeTones.length === 3 ? '三' : '四'}条路线里选一条。`)
  const [success, setSuccess] = useState(false)
  const base = stripTone(target.numbered)
  const markedOptions = useMemo(() => seededShuffle((target.tone === 0 ? [0, 1, 2] : [1, 2, 3, 4]).map((tone) => markPinyin(`${base}${tone}`)), challenge.seed + 17), [base, challenge.seed, target.tone])

  function listen() {
    setHasListened(true)
    if (mistakes > 0) return
    if (phase === 'route') setFeedback('听好了？现在选一条和声音高低一样的路线。')
    if (phase === 'mark') setFeedback(`再听一遍，然后选择「${target.hanzi}」的带调音节。`)
  }

  function chooseRoute(tone) {
    if (tone === target.tone) {
      setPhase('flight')
      setFeedback(`路线找对了！纸鸢正沿${TONE_ROUTE_COPY[tone].name}飞过去。`)
    } else {
      setMistakes((value) => value + 1)
      setAttempts((value) => value + 1)
      setFeedback(assistHint(challenge, target, '这条路线和声音的高低不一样。再听一次，换一条。'))
    }
  }

  function chooseMark(marked) {
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (marked === target.marked) {
      setSuccess(true)
      setFeedback(`${target.marked} 的高低和符号都回来了。`)
    } else {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '符号的位置或方向还不对。'))
    }
  }

  return <GameFrame challenge={challenge} prompt="听声调，领纸鸢飞过屋檐" detail={`${formatToneTraceDetail(phase, target)} 目标：${formatTargetInWord(target)}`} narrationCue={phase === 'mark' ? 'game-tone-mark' : 'game-tone-route'} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts: Math.max(attempts, 1), itemResults: [itemResult(target, mistakes, Math.max(attempts, 1))] })}>
    <PronounceButton item={target} label="听目标词语" onPlay={listen} />
    {phase === 'route' && <div className="tone-routes">{routeTones.map((tone) => <button className="tone-route-option" key={tone} onClick={() => chooseRoute(tone)} disabled={!hasListened} aria-label={`选择${TONE_ROUTE_COPY[tone].name}：${TONE_ROUTE_COPY[tone].cue}`}>
      <span className="tone-route-copy"><strong>{TONE_ROUTE_COPY[tone].name}</strong><small>{TONE_ROUTE_COPY[tone].cue}</small></span>
      <span className="tone-route-line"><ToneLine tone={tone} /></span>
    </button>)}</div>}
    {phase === 'flight' && <ToneFlight tone={target.tone} onDone={() => { setPhase('mark'); setFeedback(`纸鸢飞过屋檐！现在选择「${target.hanzi}」的带调音节。`) }} />}
    {phase === 'mark' && <div className="marked-options">{markedOptions.map((marked) => <button key={marked} onClick={() => chooseMark(marked)} disabled={success}>{marked}</button>)}</div>}
  </GameFrame>
}

function SyllableBuildGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [selected, setSelected] = useState({ initial: null, final: null, tone: null })
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)
  const sourceItems = challenge.optionIds.map((id) => PINYIN_BY_ID[id]).filter(Boolean)
  const partItems = sourceItems.filter(canAssemblePinyinParts)
  const completeOptions = completeSyllableOptions(target, challenge.optionIds, challenge.seed + 3)
  const initials = seededShuffle(unique([target.initial, ...partItems.map((item) => item.initial), 'b', 'm']).slice(0, 4), challenge.seed)
  const finals = seededShuffle(unique([target.final, ...partItems.map((item) => item.final), 'a', 'i']).slice(0, 4), challenge.seed + 1)
  const tones = seededShuffle([1, 2, 3, 4], challenge.seed + 2)

  function testMachine() {
    if (Object.values(selected).some((value) => value === null)) {
      setFeedback('三个槽都装好，机关才会转。')
      return
    }
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    const correct = selected.initial === target.initial && selected.final === target.final && selected.tone === target.tone
    if (correct) {
      setSuccess(true)
      setFeedback(formatSyllableBuildSuccess(selected, target.marked))
    } else {
      setMistakes((value) => value + 1)
      if (COMPANION_BY_ID[challenge.companionId]?.abilityId === 'remove-part') {
        const wrongKey = ['initial', 'final', 'tone'].find((key) => selected[key] !== target[key])
        if (wrongKey) setSelected((current) => ({ ...current, [wrongKey]: null }))
        const labels = { initial: '声母', final: '韵母', tone: '声调' }
        setFeedback(assistHint(challenge, target, '有一个零件不合适，换一换。', `已经取下不合适的${labels[wrongKey] || '零件'}。`))
      } else setFeedback(assistHint(challenge, target, '有一个零件不合适，换一换。'))
    }
  }

  function chooseComplete(id) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (id === target.id) {
      setSuccess(true)
      setFeedback(target.whole ? `找到了！${formatTargetInWord(target)}读作 ${target.marked}，是整体认读音节。` : `找到了！${formatTargetInWord(target)}读作 ${target.marked}。`)
    } else {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '这个完整音节还不一样，再听一次。'))
    }
  }

  if (!canAssemblePinyinParts(target)) {
    return <GameFrame challenge={challenge} prompt={target.whole ? '找到整体认读音节' : '找到完整音节'} detail={`听词语「${target.word}」，选择「${target.hanzi}」的完整拼音。`} narrationCue="game-complete-syllable" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)], assistedItemIds: challenge.assist && mistakes ? [target.id] : [] })}>
      <div className="workshop-layout">
        <div className="prompt-object"><img src={target.image} alt={target.word} /><PronounceButton item={target} /></div>
        <div className="marked-options">{completeOptions.map((item) => <button className={success && item.id === target.id ? 'is-correct' : ''} onClick={() => chooseComplete(item.id)} key={item.id} disabled={success}>{item.marked}</button>)}</div>
      </div>
    </GameFrame>
  }

  return <GameFrame challenge={challenge} prompt="把三个音节零件装回机关" detail={`目标：${formatTargetInWord(target)}`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)], assistedItemIds: challenge.assist && mistakes ? [target.id] : [] })}>
    <div className="workshop-layout">
      <div className="prompt-object"><img src={target.image} alt={target.word} /><PronounceButton item={target} /></div>
      <div className="syllable-slots"><span>{selected.initial || '声母'}</span><b>+</b><span>{selected.final || '韵母'}</span><b>+</b><span>{selected.tone ? `${selected.tone}声` : '声调'}</span></div>
      <div className="parts-rack"><div>{initials.map((value) => <button className={selected.initial === value ? 'is-selected' : ''} onClick={() => setSelected((current) => ({ ...current, initial: value }))} key={value}>{value}</button>)}</div><div>{finals.map((value) => <button className={selected.final === value ? 'is-selected' : ''} onClick={() => setSelected((current) => ({ ...current, final: value }))} key={value}>{value}</button>)}</div><div>{tones.map((value) => <button className={selected.tone === value ? 'is-selected' : ''} onClick={() => setSelected((current) => ({ ...current, tone: value }))} key={value}>{value}声</button>)}</div></div>
      <button className="machine-button" onClick={testMachine} disabled={success}><Sparkles />启动合音机关</button>
    </div>
  </GameFrame>
}

function ListenStonesGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const allOptions = useMemo(() => {
    const others = challenge.optionIds.filter((id) => id !== target.id)
    const first = seededShuffle([target.id, ...others.slice(0, 2)], challenge.seed + 3)
    return [...first, ...others.slice(2, 3)]
  }, [challenge, target.id])
  const [options, setOptions] = useState(allOptions.slice(0, 3))
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('先点扬声器，石阶才会告诉你方向。')
  const [success, setSuccess] = useState(false)
  const [cracked, setCracked] = useState([])
  const [confusionId, setConfusionId] = useState(null)

  function choose(id) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (id === target.id) {
      setSuccess(true)
      setFeedback(`踏对了！${target.marked} 把河面点亮了。`)
    } else {
      setMistakes((value) => value + 1)
      setCracked((current) => [...new Set([...current, id])])
      setConfusionId(id)
      setOptions(seededShuffle(allOptions, challenge.seed + nextAttempts * 19))
      setFeedback(assistHint(challenge, target, '近音石阶混进来了，再听一次。'))
    }
  }

  return <GameFrame challenge={challenge} prompt="听声音，踏过正确的石阶" detail={`听词语「${target.word}」，找到「${target.hanzi}」的音节。`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts, confusionId)], assistedItemIds: challenge.assist && mistakes ? [target.id] : [] })}>
    <PronounceButton item={target} label="播放渡河口令" />
    <div className="river-board"><div className="river-current" /><div className="stepping-stones">{options.map((id) => { const item = PINYIN_BY_ID[id]; return <button key={id} className={`${cracked.includes(id) ? 'is-cracked' : ''} ${success && id === target.id ? 'is-correct' : ''}`} onClick={() => choose(id)}>{item.marked}</button> })}{options.length < 4 && <span className="empty-stone" aria-hidden="true" />}</div></div>
  </GameFrame>
}

function PictureSearchGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)
  const [confusionId, setConfusionId] = useState(null)
  const positions = [[12, 16], [62, 10], [18, 58], [65, 56]]

  function choose(id) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (id === target.id) {
      setSuccess(true)
      setFeedback(`找到了！${formatTargetInWord(target)}读作 ${target.marked}。`)
    } else {
      setMistakes((value) => value + 1)
      setConfusionId(id)
      setFeedback(assistHint(challenge, target, '这幅图读成别的音，再找找。'))
    }
  }

  return <GameFrame challenge={challenge} prompt={`在画里找到 ${target.marked}`} detail="只看拼音线索，不会提前亮出目标。" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts, confusionId)] })}>
    <div className="picture-clue"><strong>{target.marked}</strong><PronounceButton item={target} /></div>
    <div className="picture-scene">{challenge.optionIds.slice(0, 4).map((id, index) => { const item = PINYIN_BY_ID[id]; return <button key={id} style={{ left: `${positions[index][0]}%`, top: `${positions[index][1]}%` }} onClick={() => choose(id)} aria-label={`选择${item.word}`}><img src={item.image} alt={item.word} /></button> })}</div>
  </GameFrame>
}

function SpellingRepairGame({ challenge, onComplete }) {
  const spelling = SPELLING_BY_ID[challenge.spellingCaseId]
  const target = PINYIN_BY_ID[spelling.itemId]
  const finish = useCompleteOnce(challenge, onComplete)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)

  function choose(value) {
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (value === spelling.correct) {
      setSuccess(true)
      setFeedback(spelling.rule)
    } else {
      setMistakes((current) => current + 1)
      setFeedback(assistHint(challenge, target, '这处还没有修好，看看两点和声调站在哪里。'))
    }
  }

  return <GameFrame challenge={challenge} prompt="找出错误拼写，把声纹修好" detail={`修好${formatTargetInWord(target)}的拼音。`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)] })}>
    <div className="repair-board"><small>待修声纹</small><div className="broken-spelling">{spelling.wrong}</div><Move aria-hidden="true" /><div className="repair-options">{spelling.options.map((option) => <button key={option} className={success && option === spelling.correct ? 'is-correct' : ''} onClick={() => choose(option)} disabled={success}>{option}</button>)}</div></div>
  </GameFrame>
}

function WordTeamGame({ challenge, onComplete }) {
  const word = WORD_BY_ID[challenge.wordId]
  const correctItems = word.syllables.map((syllable) => PINYIN_BY_ID[syllable.itemId])
  const finish = useCompleteOnce(challenge, onComplete)
  const distractor = challenge.optionIds.map((id) => PINYIN_BY_ID[id]).find((item) => item && !correctItems.some((correct) => correct.id === item.id)) || PINYIN_ITEMS[0]
  const tiles = useMemo(() => seededShuffle([
    ...correctItems.map((item, index) => ({ key: `${item.id}-${index}`, item })),
    { key: `extra-${distractor.id}`, item: distractor },
  ], challenge.seed + 9), [challenge.seed, correctItems, distractor])
  const [selected, setSelected] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)

  function choose(tile) {
    if (success || selected.includes(tile.key)) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    const expected = correctItems[selected.length]
    if (tile.item.id !== expected.id) {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, expected, '这个音节还没有排到这里，换一块。'))
      return
    }
    const next = [...selected, tile.key]
    setSelected(next)
    if (next.length === correctItems.length) {
      setSuccess(true)
      setFeedback(`${correctItems.map((item) => item.marked).join(' ')}，合成词语「${word.word}」。`)
    } else setFeedback('第一块归队了，继续排。')
  }

  return <GameFrame challenge={challenge} prompt="让音节和汉字排成词语" detail="按读音顺序送它们归队。" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, correct: correctItems.length, itemResults: correctItems.map((item) => itemResult(item, mistakes, attempts)) })}>
    <div className="word-team-layout"><img src={word.image} alt={word.word} /><strong>{word.word}</strong><div className="word-slots">{word.syllables.map((syllable, index) => <span key={syllable.itemId}>{selected[index] ? correctItems[index].marked : '？'}</span>)}</div><div className="word-tiles">{tiles.map((tile) => <button key={tile.key} disabled={selected.includes(tile.key) || success} onClick={() => choose(tile)}>{tile.item.marked}<small>{tile.item.hanzi}</small></button>)}</div></div>
  </GameFrame>
}

function MouthShapeMatchGame({ challenge, onComplete }) {
  const target = PINYIN_BY_ID[challenge.targetId]
  const correctShape = MOUTH_SHAPE_BY_ID[challenge.mouthShapeId]
  const finish = useCompleteOnce(challenge, onComplete)
  const options = useMemo(() => seededShuffle([correctShape, ...seededShuffle(MOUTH_SHAPES.filter((shape) => shape.id !== correctShape.id), challenge.seed).slice(0, 2)], challenge.seed + 17), [challenge.seed, correctShape])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const [success, setSuccess] = useState(false)

  function choose(shape) {
    if (success) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (shape.id === correctShape.id) {
      setSuccess(true)
      setFeedback(`看对了！${target.final} 要用${correctShape.name}，${correctShape.cue}。`)
    } else {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '这个口型还不一样，再听一次。', correctShape.cue))
    }
  }

  return <GameFrame challenge={challenge} prompt="听声音，找到一样的口型" detail={`听${formatTargetInWord(target)}，观察韵母 ${target.final}。`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, itemResults: [itemResult(target, mistakes, attempts)] })}>
    <div className="mouth-match-layout"><div className="prompt-object"><img src={target.image} alt={target.word} /><PronounceButton item={target} label="听目标声音" /></div><div className="mouth-shape-grid">{options.map((shape) => <button key={shape.id} className={success && shape.id === correctShape.id ? 'is-correct' : ''} onClick={() => choose(shape)} disabled={success}><span className={`mouth-glyph ${shape.id}`} aria-hidden="true"><i /></span><strong>{shape.name}</strong><small>{shape.cue}</small></button>)}</div></div>
  </GameFrame>
}

function SoundSortGame({ challenge, onComplete }) {
  const sortCase = SORT_CASE_BY_ID[challenge.sortCaseId]
  const finish = useCompleteOnce(challenge, onComplete)
  const allItems = useMemo(() => seededShuffle(sortCase.categories.flatMap((category) => category.itemIds.map((itemId) => ({ itemId, categoryId: category.id }))), challenge.seed + 23), [challenge.seed, sortCase])
  const [itemIndex, setItemIndex] = useState(0)
  const [sorted, setSorted] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const success = itemIndex >= allItems.length
  const current = success ? null : allItems[itemIndex]
  const target = PINYIN_BY_ID[current?.itemId || allItems[0].itemId]

  function place(categoryId) {
    if (!current) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (categoryId !== current.categoryId) {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, target, '这块声音还没有回到自己的小屋。'))
      return
    }
    const nextSorted = [...sorted, current.itemId]
    setSorted(nextSorted)
    setItemIndex((value) => value + 1)
    setFeedback(nextSorted.length === allItems.length ? '所有声音都回到了正确的小屋。' : '放对了，下一块声音来了。')
  }

  return <GameFrame challenge={challenge} prompt="把声音送回自己的小屋" detail={sortCase.prompt} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, correct: allItems.length, itemResults: allItems.map(({ itemId }) => itemResult(PINYIN_BY_ID[itemId], mistakes, attempts)) })}>
    <div className="sound-sort-layout"><div className="sort-progress" aria-label={`已分类 ${sorted.length}/${allItems.length}`}>{allItems.map((entry, index) => <i key={`${entry.itemId}-${index}`} className={index < sorted.length ? 'is-done' : index === sorted.length ? 'is-current' : ''} />)}</div>{current && <div className="sort-card"><strong>{target.marked}</strong><small>{target.word}</small><PronounceButton item={target} label="听这块声音" /></div>}<div className="sort-homes">{sortCase.categories.map((category) => <button key={category.id} onClick={() => place(category.id)} disabled={success}><span>{category.label}</span><small>{sorted.filter((id) => category.itemIds.includes(id)).length} 块</small></button>)}</div></div>
  </GameFrame>
}

function SyllableBeatsGame({ challenge, onComplete }) {
  const word = WORD_BY_ID[challenge.wordId]
  const correctItems = word.syllables.map((syllable) => PINYIN_BY_ID[syllable.itemId])
  const finish = useCompleteOnce(challenge, onComplete)
  const countOptions = useMemo(() => seededShuffle(unique([correctItems.length, Math.max(1, correctItems.length - 1), Math.min(4, correctItems.length + 1)]), challenge.seed + 31), [challenge.seed, correctItems.length])
  const tiles = useMemo(() => seededShuffle(correctItems.map((item, index) => ({ key: `${item.id}-${index}`, item })), challenge.seed + 37), [challenge.seed, correctItems])
  const [phase, setPhase] = useState('count')
  const [selected, setSelected] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('')
  const success = phase === 'done'

  function chooseCount(count) {
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (count !== correctItems.length) {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, correctItems[0], '再听一次，每听见一拍就在心里点一下。'))
      return
    }
    setPhase('order')
    setFeedback(`听见了 ${count} 拍，现在把音节放到竹鼓上。`)
  }

  function chooseTile(tile) {
    if (phase !== 'order' || selected.includes(tile.key)) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    const expected = correctItems[selected.length]
    if (tile.item.id !== expected.id) {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, expected, '这一拍的声音还没有轮到，再听词语。'))
      return
    }
    const next = [...selected, tile.key]
    setSelected(next)
    if (next.length === correctItems.length) {
      setPhase('done')
      setFeedback(`${correctItems.map((item) => item.marked).join(' · ')}，${word.word}一共有 ${correctItems.length} 拍。`)
    } else setFeedback('这一拍放对了，继续听下一拍。')
  }

  return <GameFrame challenge={challenge} prompt={phase === 'count' ? '听词语，拍出几个音节' : '把每一拍的音节放回去'} detail={`看图听「${word.word}」，先数拍，再排序。`} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, correct: correctItems.length, itemResults: correctItems.map((item) => itemResult(item, mistakes, attempts)) })}>
    <div className="syllable-beats-layout"><div className="prompt-object"><img src={word.image} alt={word.word} /><strong>{word.word}</strong><PronounceButton item={correctItems[0]} label="听完整词语" /></div>{phase === 'count' ? <div className="beat-count-options">{countOptions.map((count) => <button key={count} onClick={() => chooseCount(count)}><span>{Array.from({ length: count }, (_entry, index) => <i key={index} />)}</span><strong>{count} 拍</strong></button>)}</div> : <><div className="bamboo-drums">{correctItems.map((item, index) => <span key={`${item.id}-${index}`} className={selected[index] ? 'is-filled' : ''}><i>{index + 1}</i><b>{selected[index] ? item.marked : '？'}</b></span>)}</div><div className="beat-tiles">{tiles.map((tile) => <button key={tile.key} onClick={() => chooseTile(tile)} disabled={selected.includes(tile.key) || success}>{tile.item.marked}</button>)}</div></>}</div>
  </GameFrame>
}

function SentenceEchoGame({ challenge, onComplete }) {
  const sentence = SENTENCE_BY_ID[challenge.sentenceId]
  const chunks = sentence.chunks.map((chunk) => ({ ...chunk, word: WORD_BY_ID[chunk.wordId] }))
  const finish = useCompleteOnce(challenge, onComplete)
  const tiles = useMemo(() => seededShuffle(chunks.map((chunk, index) => ({ ...chunk, key: `${chunk.wordId}-${index}` })), challenge.seed + 41), [challenge.seed, chunks])
  const [selected, setSelected] = useState([])
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [feedback, setFeedback] = useState('先逐个听，再选择第一段。')
  const success = selected.length === chunks.length

  function choose(tile) {
    if (success || selected.includes(tile.key)) return
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (tile.wordId !== chunks[selected.length].wordId) {
      setMistakes((value) => value + 1)
      setFeedback(assistHint(challenge, chunks[0].word.syllables[0] ? PINYIN_BY_ID[chunks[0].word.syllables[0].itemId] : null, '这段声音还没有轮到，再逐个听听。'))
      return
    }
    const next = [...selected, tile.key]
    setSelected(next)
    setFeedback(next.length === chunks.length ? `传声完成：${sentence.text}` : '这一段接好了，继续选择下一段。')
  }

  const itemResults = chunks.flatMap((chunk) => chunk.word.syllables.map((syllable) => itemResult(PINYIN_BY_ID[syllable.itemId], mistakes, attempts)))
  return <GameFrame challenge={challenge} prompt="听短句，把声音按顺序传下去" detail="小喇叭只负责试听，旁边的箭头才会选择。" mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts, correct: chunks.length, itemResults })}>
    <div className="sentence-echo-layout"><div className="sentence-slots">{chunks.map((chunk, index) => <span key={`${chunk.wordId}-${index}`} className={selected[index] ? 'is-filled' : ''}>{selected[index] ? chunk.text : index + 1}</span>)}</div><div className="sentence-tiles">{tiles.map((tile) => <div key={tile.key} className={selected.includes(tile.key) ? 'is-used' : ''}><NarrationButton cue={`sentence-chunk-${tile.wordId}`} text={tile.text} label={`播放短句片段：${tile.text}`} /><button onClick={() => choose(tile)} disabled={selected.includes(tile.key) || success}><span>{tile.text}</span><Send /></button></div>)}</div></div>
  </GameFrame>
}

const GAME_COMPONENTS = Object.freeze({
  'initial-search': InitialSearchGame,
  'final-match': FinalMatchGame,
  'tone-trace': ToneTraceGame,
  'syllable-build': SyllableBuildGame,
  'listen-stones': ListenStonesGame,
  'picture-search': PictureSearchGame,
  'spelling-repair': SpellingRepairGame,
  'word-team': WordTeamGame,
  'mouth-shape-match': MouthShapeMatchGame,
  'sound-sort': SoundSortGame,
  'syllable-beats': SyllableBeatsGame,
  'sentence-echo': SentenceEchoGame,
})

export function GameShell({ challenge, onComplete }) {
  const Component = GAME_COMPONENTS[challenge.game]
  return <Component key={challenge.id} challenge={challenge} onComplete={onComplete} />
}

function synthesisAnswer(phase) {
  const target = PINYIN_BY_ID[phase.targetId]
  if (phase.game === 'initial-search') return target.initial || target.marked
  if (phase.game === 'final-match') return target.final
  if (phase.game === 'spelling-repair') return SPELLING_BY_ID[phase.spellingCaseId].correct
  if (phase.game === 'word-team') return WORD_BY_ID[phase.wordId].word
  if (phase.game === 'mouth-shape-match') return MOUTH_SHAPE_BY_ID[phase.mouthShapeId].name
  if (phase.game === 'syllable-beats') return WORD_BY_ID[phase.wordId].word
  if (phase.game === 'sentence-echo') return SENTENCE_BY_ID[phase.sentenceId].text
  return target.marked
}

function synthesisOptions(phase, seed) {
  const target = PINYIN_BY_ID[phase.targetId]
  if (phase.game === 'initial-search' && !target.initial) return seededShuffle(unique([target.marked, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.marked)]).slice(0, 3), seed)
  if (phase.game === 'initial-search') return seededShuffle(unique([target.initial, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.initial).filter(Boolean), 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l']).slice(0, 3), seed)
  if (phase.game === 'final-match') return seededShuffle(unique([target.final, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.final), 'a', 'i', 'u', 'ao', 'eng', 'üe']).slice(0, 3), seed)
  if (phase.game === 'spelling-repair') return seededShuffle([...SPELLING_BY_ID[phase.spellingCaseId].options], seed)
  if (phase.game === 'word-team') return seededShuffle(unique([WORD_BY_ID[phase.wordId].word, ...WORD_ITEMS.map((word) => word.word)]).slice(0, 3), seed)
  if (phase.game === 'mouth-shape-match') return seededShuffle(unique([MOUTH_SHAPE_BY_ID[phase.mouthShapeId].name, ...MOUTH_SHAPES.map((shape) => shape.name)]).slice(0, 3), seed)
  if (phase.game === 'syllable-beats') return seededShuffle(unique([WORD_BY_ID[phase.wordId].word, ...WORD_ITEMS.map((word) => word.word)]).slice(0, 3), seed)
  if (phase.game === 'sentence-echo') return seededShuffle(unique([SENTENCE_BY_ID[phase.sentenceId].text, ...Object.values(SENTENCE_BY_ID).map((sentence) => sentence.text)]).slice(0, 3), seed)
  return seededShuffle(unique([target.marked, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.marked)]).slice(0, 3), seed)
}

export function SynthesisGame({ challenge, onComplete }) {
  const finish = useCompleteOnce(challenge, onComplete)
  const [phaseIndex, setPhaseIndex] = useState(0)
  const [phaseMistakes, setPhaseMistakes] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [results, setResults] = useState([])
  const [feedback, setFeedback] = useState('把刚才学会的声音连成一段。')
  const [success, setSuccess] = useState(false)
  const phase = challenge.phases[phaseIndex]
  const target = PINYIN_BY_ID[phase.targetId]
  const answer = synthesisAnswer(phase)
  const options = synthesisOptions(phase, challenge.seed + phaseIndex * 31)
  const storyFinale = challenge.storyFinale
  const storyBeat = storyFinale?.beats[phaseIndex]

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [phaseIndex])

  function choose(option) {
    const nextAttempts = attempts + 1
    setAttempts(nextAttempts)
    if (option !== answer) {
      setMistakes((value) => value + 1)
      setPhaseMistakes((value) => value + 1)
      setFeedback('这一步和刚才的规则不一样，再想一次。')
      return
    }
    const nextResults = [...results, itemResult(target, phaseMistakes, phaseMistakes + 1)]
    setResults(nextResults)
    if (phaseIndex === challenge.phases.length - 1) {
      setSuccess(true)
      setFeedback(storyFinale?.success || '三道声纹连起来了，山谷听见了完整的声音。')
      return
    }
    setPhaseIndex((value) => value + 1)
    setPhaseMistakes(0)
    setFeedback('这一段接好了，换下一种刚学过的办法。')
  }

  const targetLabel = formatTargetInWord(target)
  const prompt = phase.game === 'initial-search' ? target.initial ? `${targetLabel}从哪里起音？` : `选出${targetLabel}的完整音节` : phase.game === 'final-match' ? `${targetLabel}要接哪块韵母？` : phase.game === 'spelling-repair' ? '把刚才的拼写规则再用一次' : phase.game === 'word-team' ? '哪个词语和这幅图相配？' : `选出${targetLabel}的正确音节`
  const instruction = storyBeat ? `${storyFinale.title}。${storyBeat}。用刚刚学过的办法，选出正确答案。` : `${prompt}。看图或听声音，再选择答案。`
  const narrationCue = storyBeat ? `synthesis-story-${storyFinale.sceneId}-${phaseIndex}` : 'game-synthesis'

  return <section className="synthesis-screen">
    <header>{storyBeat && <div className="story-mission is-finale"><Sparkles aria-hidden="true" /><span><small>故事收束 {phaseIndex + 1}/3</small><strong>{storyFinale.title}</strong><p>{storyBeat}</p></span></div>}<small>综合挑战 · 第 {phaseIndex + 1}/{challenge.phases.length} 段</small><div className="synthesis-title-row"><h1>{prompt}</h1><div className="pre-reader-tools"><NarrationButton cue={narrationCue} text={instruction} auto autoKey={`${phase.id}:${narrationCue}`} label="播放综合挑战语音提示" /><ActionPictograms /></div></div><p>{GAME_FAMILIES[phase.game].name}</p></header>
    <FeedbackBar feedback={feedback} mistakes={mistakes} success={success} />
    <div className="synthesis-object"><img src={phase.game === 'word-team' ? WORD_BY_ID[phase.wordId].image : target.image} alt={phase.game === 'word-team' ? WORD_BY_ID[phase.wordId].word : target.word} />{['listen-stones', 'tone-trace'].includes(phase.game) && <PronounceButton item={target} />}</div>
    <div className="synthesis-options">{options.map((option) => <button onClick={() => choose(option)} key={option} disabled={success}>{option}</button>)}</div>
    {success && <button className="primary-action" onClick={() => finish({ mistakes, attempts, correct: challenge.phases.length, itemResults: results })}><Sparkles />唤醒这一站<ArrowRight /></button>}
  </section>
}

export function ResetGameButton({ onReset }) {
  return <button className="quiet-button" onClick={onReset}><RotateCcw />重新开始这一题</button>
}
