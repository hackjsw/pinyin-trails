import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Ear, Eye, GripVertical, MousePointer2, Move, RotateCcw, Send, Sparkles, Volume2, Waves } from 'lucide-react'
import { PINYIN_BY_ID, PINYIN_ITEMS, SPELLING_CASES, WORD_BY_ID, WORD_ITEMS } from './content/pinyinContent.js'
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
})

function unique(values) {
  return [...new Set(values.filter((value) => value !== undefined && value !== null))]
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
  const instruction = storyMission ? `${storyMission.title}。${storyMission.text}。先听提示，再看画面，最后点答案。` : `${prompt}。${detail || ''}`
  const cue = storyMission?.cue || narrationCue || GAME_NARRATION_CUES[challenge.game]
  return <section className={`game-card game-${challenge.game}`} style={{ '--game-accent': info.color }}>
    <header className="game-heading">
      <span className="game-mark" aria-hidden="true">{info.mark}</span>
      <div className="game-heading-copy">{storyMission && <div className="story-mission"><Sparkles aria-hidden="true" /><span><small>山谷任务 {storyMission.step}/3</small><strong>{storyMission.title}</strong><p>{storyMission.text}</p></span></div>}<small>{info.name}</small><div className="game-prompt-row"><h1>{prompt}</h1><div className="pre-reader-tools"><NarrationButton cue={cue} text={instruction} auto autoKey={`${cue}:${instruction}`} label="播放玩法语音提示" /><ActionPictograms /></div></div>{detail && <p>{detail}</p>}</div>
      <span className="mistake-counter">试了 {mistakes + 1} 次</span>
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
    setFeedback(challenge.assist ? `音芽提示：先看口型，再感受气流。${target.initial === 'b' ? 'b 的气流轻一些。' : ''}` : '这个起音很像，再听一次。')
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
      setFeedback(challenge.assist ? `音芽提示：先听词语「${target.word}」，再找「${target.hanzi}」的完整读音。` : '这个完整音节还不一样，再听一次。')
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
      setFeedback(challenge.assist ? `音芽做出口型：${target.final.includes('a') ? '嘴巴张开一些。' : '嘴形慢慢收拢。'}` : '泉水没有亮，再换一块韵母。')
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
  1: [[8, 35], [29, 35], [50, 35], [71, 35], [92, 35]],
  2: [[8, 72], [29, 61], [50, 49], [71, 35], [92, 18]],
  3: [[8, 30], [29, 52], [50, 70], [71, 48], [92, 24]],
  4: [[8, 18], [29, 30], [50, 45], [71, 61], [92, 76]],
})

const TONE_ROUTE_COPY = Object.freeze({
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
  const [feedback, setFeedback] = useState('先点「听目标词语」，再从四条路线里选一条。')
  const [success, setSuccess] = useState(false)
  const base = stripTone(target.numbered)
  const markedOptions = useMemo(() => seededShuffle([1, 2, 3, 4].map((tone) => markPinyin(`${base}${tone}`)), challenge.seed + 17), [base, challenge.seed])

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
      setFeedback('这条路线和声音的高低不一样。再听一次，换一条。')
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
      setFeedback('符号的位置或方向还不对。')
    }
  }

  return <GameFrame challenge={challenge} prompt="听声调，领纸鸢飞过屋檐" detail={`${formatToneTraceDetail(phase, target)} 目标：${formatTargetInWord(target)}`} narrationCue={phase === 'mark' ? 'game-tone-mark' : 'game-tone-route'} mistakes={mistakes} feedback={feedback} success={success} onContinue={() => finish({ mistakes, attempts: Math.max(attempts, 1), itemResults: [itemResult(target, mistakes, Math.max(attempts, 1))] })}>
    <PronounceButton item={target} label="听目标词语" onPlay={listen} />
    {phase === 'route' && <div className="tone-routes">{[1, 2, 3, 4].map((tone) => <button className="tone-route-option" key={tone} onClick={() => chooseRoute(tone)} disabled={!hasListened} aria-label={`选择${TONE_ROUTE_COPY[tone].name}：${TONE_ROUTE_COPY[tone].cue}`}>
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
      setFeedback(challenge.assist ? `音芽提示：先听词语「${target.word}」，再找「${target.hanzi}」的开头和结尾。` : '有一个零件不合适，换一换。')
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
      setFeedback(challenge.assist ? `音芽提示：先听词语「${target.word}」，再找「${target.hanzi}」的完整读音。` : '这个完整音节还不一样，再听一次。')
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
      setFeedback(challenge.assist ? '音芽把叶耳凑近了：注意开头和声调一起听。' : '近音石阶混进来了，再听一次。')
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
      setFeedback('这幅图读成别的音，再找找。')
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
      setFeedback('这处还没有修好，看看两点和声调站在哪里。')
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
      setFeedback('这个音节还没有排到这里，换一块。')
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

const GAME_COMPONENTS = Object.freeze({
  'initial-search': InitialSearchGame,
  'final-match': FinalMatchGame,
  'tone-trace': ToneTraceGame,
  'syllable-build': SyllableBuildGame,
  'listen-stones': ListenStonesGame,
  'picture-search': PictureSearchGame,
  'spelling-repair': SpellingRepairGame,
  'word-team': WordTeamGame,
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
  return target.marked
}

function synthesisOptions(phase, seed) {
  const target = PINYIN_BY_ID[phase.targetId]
  if (phase.game === 'initial-search' && !target.initial) return seededShuffle(unique([target.marked, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.marked)]).slice(0, 3), seed)
  if (phase.game === 'initial-search') return seededShuffle(unique([target.initial, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.initial).filter(Boolean), 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l']).slice(0, 3), seed)
  if (phase.game === 'final-match') return seededShuffle(unique([target.final, ...phase.optionIds.map((id) => PINYIN_BY_ID[id]?.final), 'a', 'i', 'u', 'ao', 'eng', 'üe']).slice(0, 3), seed)
  if (phase.game === 'spelling-repair') return seededShuffle([...SPELLING_BY_ID[phase.spellingCaseId].options], seed)
  if (phase.game === 'word-team') return seededShuffle(unique([WORD_BY_ID[phase.wordId].word, ...WORD_ITEMS.map((word) => word.word)]).slice(0, 3), seed)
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
