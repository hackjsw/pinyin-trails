import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BookOpen, ChartColumn, Check, ChevronRight, Compass, Heart, LockKeyhole, Map, Mic2, Music2, Play, RotateCcw, Settings, SlidersHorizontal, Sparkles, Volume2, X } from 'lucide-react'
import { AMBIENT_TRACKS } from './audio/ambientAudio.js'
import { COMPANION, COMPANION_MEMORIES, REPLAY_EVENTS, STORY_BY_SCENE } from './content/storyContent.js'
import { MAP_ASSET, MAP_REVEAL_MASKS, SCENES, SCENE_BY_ID } from './content/sceneContent.js'
import { PINYIN_BY_ID } from './content/pinyinContent.js'
import { dueItemIds, sevenDayActivity, confusedSounds } from './domain/mastery.js'
import { canAssemblePinyinParts } from './domain/pinyinRules.js'
import { GAME_FAMILIES } from './domain/training.js'
import { GameShell, SynthesisGame } from './Games.jsx'
import { NarrationButton } from './NarrationButton.jsx'

function ProductMark() {
  return <div className="product-mark"><span aria-hidden="true">韵</span><div><strong>声韵山海</strong><small>Pinyin Trails</small></div></div>
}

function TopBar({ onCollection, onRecords, onSettings, onBack }) {
  return <header className="top-bar">
    {onBack ? <button className="icon-button back-home" onClick={onBack} aria-label="返回风铃谷" title="返回风铃谷"><ArrowLeft /></button> : <ProductMark />}
    {onBack && <ProductMark />}
    <nav aria-label="行旅工具">
      {onCollection && <button className="icon-button" onClick={onCollection} aria-label="打开声韵图鉴" title="声韵图鉴"><BookOpen /></button>}
      {onRecords && <button className="icon-button" onClick={onRecords} aria-label="打开家长记录" title="家长记录"><ChartColumn /></button>}
      {onSettings && <button className="icon-button" onClick={onSettings} aria-label="打开设置" title="设置"><Settings /></button>}
    </nav>
  </header>
}

function revealStyle(mask) {
  return {
    backgroundImage: `url(${MAP_ASSET})`,
    WebkitMaskImage: `url(${mask})`,
    maskImage: `url(${mask})`,
  }
}

function positionStyle(scene) {
  return {
    '--x-desktop': `${scene.point.desktop[0]}%`,
    '--y-desktop': `${scene.point.desktop[1]}%`,
    '--x-portrait': `${scene.point.portrait[0]}%`,
    '--y-portrait': `${scene.point.portrait[1]}%`,
    '--x-landscape': `${scene.point.landscape[0]}%`,
    '--y-landscape': `${scene.point.landscape[1]}%`,
  }
}

export function AdventureMap({ progress, onStart, onResume, onCollection, onRecords, onSettings }) {
  const nextIndex = Math.min(SCENES.length - 1, progress.adventure.completedNodes)
  const [selectedIndex, setSelectedIndex] = useState(progress.adventure.activeRun?.nodeIndex ?? nextIndex)
  const scroller = useRef(null)
  const selected = SCENES[selectedIndex]
  const activeRun = progress.adventure.activeRun
  const fullyRestored = progress.adventure.completedNodes >= SCENES.length

  useEffect(() => {
    const container = scroller.current
    if (!container) return
    const x = selected.point.portrait[0] / 100 * container.scrollWidth - container.clientWidth / 2
    container.scrollTo({ left: Math.max(0, x), behavior: progress.settings.reducedMotion ? 'auto' : 'smooth' })
  }, [progress.settings.reducedMotion, selected])

  function launchSelected() {
    if (activeRun) return onResume()
    onStart(selectedIndex, selectedIndex < progress.adventure.completedNodes)
  }

  return <main className="map-screen">
    <TopBar onCollection={onCollection} onRecords={onRecords} onSettings={onSettings} />
    <div className="map-scroll" ref={scroller}>
      <section className={`panorama-stage ${fullyRestored ? 'is-complete' : ''}`} aria-label="风铃谷冒险地图">
        <img className="map-base" src={MAP_ASSET} alt="水墨色的风铃谷，山路连接七处声韵地标" />
        {MAP_REVEAL_MASKS.slice(0, progress.adventure.completedNodes).map((mask, index) => <div key={mask} className="map-color-reveal" style={revealStyle(mask)} aria-hidden="true" data-reveal={index + 1} />)}
        {fullyRestored && <div className="map-final-color" style={{ backgroundImage: `url(${MAP_ASSET})`, WebkitMaskImage: 'url(/assets/maps/reveal-final.webp)', maskImage: 'url(/assets/maps/reveal-final.webp)' }} aria-hidden="true" />}
        <div className="map-paper-wash" aria-hidden="true" />
        {SCENES.map((scene, index) => {
          const completed = index < progress.adventure.completedNodes
          const available = index <= progress.adventure.completedNodes
          const current = index === progress.adventure.completedNodes && !fullyRestored
          return <button key={scene.id} className={`map-node ${completed ? 'is-complete' : ''} ${current ? 'is-current' : ''} ${selectedIndex === index ? 'is-selected' : ''}`} style={positionStyle(scene)} disabled={!available} onClick={() => setSelectedIndex(index)} aria-label={`${scene.title}，${completed ? '已复原，可重玩' : available ? '可以开始' : '尚未解锁'}`}>
            <span>{completed ? <Check /> : available ? index + 1 : <LockKeyhole />}</span><b>{scene.title}</b>
          </button>
        })}
        <img className="map-companion" src="/assets/characters/yinya-guide.webp" alt="音芽迎风振铃引路" style={positionStyle(SCENES[activeRun?.nodeIndex ?? nextIndex])} />
        <div className="map-copy">
          <small>第一卷 · 风铃谷</small>
          <h1>{selected.title}</h1>
          <p>{selected.subtitle}</p>
          <NarrationButton className="map-narration" cue={`map-${selected.id}`} text={`第 ${selectedIndex + 1} 站，${selected.title}。${selected.subtitle}。点三角形出发。`} label={`播放第 ${selectedIndex + 1} 站语音提示`} />
          <div className="map-status"><span>{progress.adventure.completedNodes}/7 已复原</span><i><b style={{ width: `${progress.adventure.completedNodes / 7 * 100}%` }} /></i></div>
          <button className="primary-action map-start" onClick={launchSelected} disabled={selectedIndex > progress.adventure.completedNodes}>
            {activeRun ? <><Play />继续未完的旅程</> : selectedIndex < progress.adventure.completedNodes ? <><RotateCcw />接受新的回游委托</> : fullyRestored ? <><Compass />再访心铃顶</> : <><Play />前往第 {selectedIndex + 1} 站</>}
          </button>
        </div>
        <aside className="companion-strip"><img src="/assets/characters/yinya-listen.webp" alt="音芽侧耳倾听" /><span><small>{COMPANION.title} · {COMPANION.name} Lv.{progress.adventure.companion.level}</small><strong>{progress.adventure.companion.level >= 2 ? '叶耳提示已经生效' : '再复原一站，音芽会记住更多声音'}</strong></span></aside>
      </section>
    </div>
    <div className="map-dots" aria-label="七站进度">{SCENES.map((scene, index) => <button key={scene.id} className={index === selectedIndex ? 'is-active' : ''} onClick={() => index <= progress.adventure.completedNodes && setSelectedIndex(index)} disabled={index > progress.adventure.completedNodes} aria-label={`查看${scene.title}`} />)}</div>
  </main>
}

function JourneyHeader({ run, onExit }) {
  const stageIndex = run.stage === 'story' || run.stage === 'choice' ? 0 : run.stage === 'synthesis' ? 4 : run.challengeIndex + 1
  return <header className="journey-header"><button className="icon-button" onClick={onExit} aria-label="暂时离开并保存旅程" title="保存并离开"><ArrowLeft /></button><div><small>{SCENE_BY_ID[run.sceneId].title}</small><div className="journey-steps">{[0, 1, 2, 3, 4].map((index) => <i key={index} className={index < stageIndex ? 'is-done' : index === stageIndex ? 'is-current' : ''}>{index === 0 ? <BookOpen /> : index === 4 ? <Sparkles /> : index}</i>)}</div></div><span>{run.replay ? '回游委托' : `第 ${run.nodeIndex + 1}/7 站`}</span></header>
}

function StoryStage({ run, onDispatch }) {
  const story = STORY_BY_SCENE[run.sceneId]
  const replay = REPLAY_EVENTS.find((event) => event.id === run.story.replayEventId)
  const line = replay ? { speaker: '山谷委托', text: replay.text } : story.lines[run.lineIndex]
  const narrationCue = replay ? `replay-${replay.id}` : `story-${run.sceneId}-${run.lineIndex}`
  return <section className="story-stage">
    <div className="story-scene" style={{ backgroundImage: `url(${MAP_ASSET})` }}><div className="story-ink" /><img src={line.speaker === '音芽' ? '/assets/characters/yinya-listen.webp' : '/assets/characters/yinya-guide.webp'} alt="音芽在风铃谷中回应" /></div>
    <div className="dialogue-scroll"><div className="dialogue-heading"><span><small>{replay ? replay.title : story.eyebrow}</small><h1>{line.speaker}</h1></span><NarrationButton className="is-prominent" cue={narrationCue} text={`${line.speaker}说：${line.text}`} auto autoKey={narrationCue} label="播放故事语音" /></div>{!replay && <div className="story-progress" aria-label={`故事第 ${run.lineIndex + 1}/${run.story.lineCount} 段`}>{story.lines.map((entry, index) => <i key={`${entry.speaker}-${index}`} className={index <= run.lineIndex ? 'is-heard' : ''} />)}</div>}<p>{line.text}</p><button className="primary-action" onClick={() => onDispatch({ type: 'advance-story' })}>{run.lineIndex < run.story.lineCount - 1 ? '继续听' : '来到岔路'}<ChevronRight /></button></div>
  </section>
}

function ChoiceStage({ run, onDispatch }) {
  const story = STORY_BY_SCENE[run.sceneId]
  return <section className="choice-stage"><img src="/assets/characters/yinya-listen.webp" alt="音芽等待你的选择" /><div><small>这一次，由你决定</small><div className="choice-heading"><h1>{story.choice.prompt}</h1><NarrationButton className="is-prominent" cue={`choice-${run.sceneId}-prompt`} text={`${story.choice.prompt}。先点小喇叭听一听，再选择。`} auto label="播放选择提示" /></div><div className="choice-options">{story.choice.options.map((option) => <div className="choice-option" key={option.id}><NarrationButton cue={`choice-${run.sceneId}-${option.id}`} text={option.label} label={`播放选项：${option.label}`} /><button className="choice-select" onClick={() => onDispatch({ type: 'choose-story', optionId: option.id })}><span>{option.label}</span><ChevronRight /></button></div>)}</div></div></section>
}

function InterludeStage({ run, onDispatch }) {
  const story = STORY_BY_SCENE[run.sceneId]
  const choice = story.choice.options.find((option) => option.id === run.choice) || story.choice.options[0]
  const beat = story.interludes[run.challengeIndex]
  const echo = run.challengeIndex === 0 ? `${beat.text} ${choice.echo}` : beat.text
  const narrationCue = run.challengeIndex === 0 ? `interlude-${run.sceneId}-0-${choice.id}` : `interlude-${run.sceneId}-1`
  return <section className="interlude-stage"><div className="ink-rings" aria-hidden="true" /><img src="/assets/characters/yinya-guide.webp" alt="音芽带着新声音继续前进" /><small>故事继续</small><h1>{beat.title}</h1><p>{echo}</p><NarrationButton className="is-prominent interlude-narration" cue={narrationCue} text={`${beat.title}。${echo}。继续向前。`} auto autoKey={narrationCue} label="播放过场语音" /><button className="primary-action" onClick={() => onDispatch({ type: 'continue-interlude' })}>沿山路继续<ChevronRight /></button></section>
}

export function AdventureExperience({ run, onDispatch, onExit }) {
  const story = STORY_BY_SCENE[run.sceneId]
  const challenge = run.challenges[run.challengeIndex]
  const mission = story.missions[run.challengeIndex]
  const storyChallenge = { ...challenge, storyMission: { ...mission, step: run.challengeIndex + 1, cue: `mission-${run.sceneId}-${run.challengeIndex}` } }
  const storySynthesis = { ...run.synthesis, storyFinale: { ...story.synthesis, sceneId: run.sceneId } }
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [run.stage, run.challengeIndex])
  return <main className="journey-screen"><JourneyHeader run={run} onExit={onExit} />
    {run.stage === 'story' && <StoryStage run={run} onDispatch={onDispatch} />}
    {run.stage === 'choice' && <ChoiceStage run={run} onDispatch={onDispatch} />}
    {run.stage === 'challenge' && <GameShell challenge={storyChallenge} onComplete={(result, assistedItemIds) => onDispatch({ type: 'complete-challenge', result, assistedItemIds })} />}
    {run.stage === 'interlude' && <InterludeStage run={run} onDispatch={onDispatch} />}
    {run.stage === 'synthesis' && <SynthesisGame challenge={storySynthesis} onComplete={(result) => onDispatch({ type: 'complete-synthesis', result })} />}
  </main>
}

export function RewardScreen({ run, reward, onMap, onReplay }) {
  const scene = SCENE_BY_ID[run.sceneId]
  const story = STORY_BY_SCENE[scene.id]
  const choice = story.choice.options.find((option) => option.id === run.choice)
  const memory = COMPANION_MEMORIES.find((entry) => reward.unlockedMemories?.includes(entry.id))
  const full = reward.completedNodes >= SCENES.length
  const title = full ? '风铃谷，重新鸣响' : reward.earned ? `${scene.title}恢复了颜色` : '旧声音有了新回声'
  const description = reward.earned ? story.outro : '这次练习已经写进掌握记录，主线进度没有重复增加。'
  const rewardCue = reward.earned ? `reward-${scene.id}` : 'reward-replay'
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [run.id])
  return <main className="reward-screen"><div className={`reward-map ${full ? 'is-final' : ''}`}><img src={MAP_ASSET} alt={`${scene.title}恢复了色彩`} />{!full && <div className="reward-mask" style={revealStyle(MAP_REVEAL_MASKS[scene.order])} />}<img className="reward-companion" src="/assets/characters/yinya-guide.webp" alt="音芽高兴地振铃" /></div><section className="reward-copy"><small>{reward.earned ? `第 ${reward.completedNodes}/7 站复原` : '回游委托完成'}</small><div className="reward-heading"><h1>{title}</h1><NarrationButton className="is-prominent" cue={rewardCue} text={`${title}。${description}`} auto label="播放奖励语音" /></div><p>{description}</p>{reward.earned && choice && <div className="story-choice-payoff"><Sparkles /><span><small>你的选择改变了这里</small><strong>{choice.payoff}</strong></span><NarrationButton cue={`reward-${scene.id}-${choice.id}`} text={`你的选择改变了这里。${choice.payoff}`} label="播放选择结果" /></div>}{reward.discovery && <div className="reward-find"><b>{reward.discovery.mark}</b><span><small>收入声韵图鉴</small><strong>{reward.discovery.name}</strong></span></div>}{memory && <div className="memory-note"><Heart /><span><small>音芽想起一件事</small><strong>{memory.title}</strong><p>{memory.text}</p></span><NarrationButton cue={`memory-${memory.id}`} text={`${memory.title}。${memory.text}`} label="播放音芽的记忆" /></div>}<div className="reward-actions"><button className="primary-action" onClick={onMap}><Map />收好声音，回到地图</button><button className="quiet-button" onClick={onReplay}><RotateCcw />再走一程</button></div></section></main>
}

export function CollectionScreen({ progress, onBack }) {
  const [tab, setTab] = useState('sounds')
  const learned = Object.keys(progress.mastery).map((id) => PINYIN_BY_ID[id]).filter(Boolean)
  const discoveries = progress.adventure.discoveries.map((id) => SCENES.find((scene) => scene.discovery.id === id)?.discovery).filter(Boolean)
  const memories = progress.adventure.companion.memories.map((id) => COMPANION_MEMORIES.find((memory) => memory.id === id)).filter(Boolean)
  return <main className="book-screen"><TopBar onBack={onBack} /><header className="page-heading"><small>本次真正学会的声音</small><h1>声韵图鉴</h1><div className="segmented-control" role="tablist"><button className={tab === 'sounds' ? 'is-active' : ''} onClick={() => setTab('sounds')}>声音 {learned.length}</button><button className={tab === 'finds' ? 'is-active' : ''} onClick={() => setTab('finds')}>发现 {discoveries.length}</button><button className={tab === 'memories' ? 'is-active' : ''} onClick={() => setTab('memories')}>记忆 {memories.length}</button></div></header>
    {tab === 'sounds' && <div className="collection-grid">{learned.length ? learned.map((item) => <article key={item.id}><img src={item.image} alt={item.word} /><span><small>{canAssemblePinyinParts(item) ? `${item.initial} · ${item.final}` : item.whole ? '整体认读' : '完整音节'} · {item.tone || '轻'}声</small><strong>{item.marked}</strong><p>{item.word}</p></span></article>) : <EmptyBook text="完成第一站后，学会的声音会来到这里。" />}</div>}
    {tab === 'finds' && <div className="find-list">{discoveries.length ? discoveries.map((item) => <article key={item.id}><b>{item.mark}</b><span><small>风铃谷发现</small><strong>{item.name}</strong></span></article>) : <EmptyBook text="沿着山路前进，就会发现声音留下的物件。" />}</div>}
    {tab === 'memories' && <div className="memory-list">{memories.length ? memories.map((memory) => <article key={memory.id}><Heart /><span><strong>{memory.title}</strong><p>{memory.text}</p></span></article>) : <EmptyBook text="音芽成长后，会慢慢想起自己的故事。" />}</div>}
  </main>
}

function EmptyBook({ text }) {
  return <div className="empty-book"><Compass /><p>{text}</p></div>
}

export function RecordsScreen({ progress, onBack }) {
  const now = new Date().toISOString()
  const days = sevenDayActivity(progress.sessions, now)
  const due = dueItemIds(progress.mastery, now)
  const confusions = confusedSounds(progress.mastery)
  const practiced = Object.values(progress.mastery)
  const accuracy = practiced.length ? Math.round(practiced.reduce((sum, item) => sum + (item.attempts ? item.correct / item.attempts : 0), 0) / practiced.length * 100) : 0
  return <main className="records-screen"><TopBar onBack={onBack} /><header className="page-heading"><small>家长记录 · 近 7 天</small><h1>练习回声</h1><p>只呈现已发生的练习，不做同龄比较。</p></header><div className="record-summary"><div><small>完成旅程</small><strong>{Math.floor(progress.sessions.length / 4)}<i>程</i></strong></div><div><small>近期掌握</small><strong>{accuracy}<i>%</i></strong></div><div><small>到期复习</small><strong>{due.length}<i>项</i></strong></div></div><section className="record-layout"><article className="week-panel"><h2>近 7 天练习</h2><div className="week-plot">{days.map((day) => <div key={day.key}><span><i style={{ height: `${day.height}%` }} /></span><b>{day.label}</b><small>{day.count}</small></div>)}</div></article><article className="review-panel"><h2>下一次可以先听</h2>{confusions.length ? confusions.map(({ id, count }) => { const item = PINYIN_BY_ID[id]; return <div className="review-row" key={id}><b>{item.marked}</b><span><strong>{item.word}</strong><small>近期混淆 {count} 次</small></span></div> }) : <p className="record-empty">还没有稳定出现的易混音。继续按主线前进即可。</p>}<div className="calm-advice"><Heart /><p>{due.length ? `有 ${due.length} 项到了复习时间。下一程会自然穿插，不需要额外加量。` : '当前没有到期内容。保持每次一小程就足够。'}</p></div></article><article className="skill-panel"><h2>八类玩法</h2>{Object.entries(GAME_FAMILIES).map(([id, game]) => { const sessions = progress.sessions.filter((session) => session.game === id); const localAccuracy = sessions.length ? Math.round(sessions.reduce((sum, session) => sum + session.accuracy, 0) / sessions.length * 100) : null; return <div key={id}><b style={{ background: game.color }}>{game.mark}</b><span><strong>{game.name}</strong><small>{localAccuracy === null ? '尚未出现' : `完成 ${sessions.length} 次 · 正确率 ${localAccuracy}%`}</small></span></div> })}</article></section></main>
}

function ToggleRow({ icon, label, checked, onChange }) {
  return <label className="toggle-row">{icon}<span>{label}</span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i aria-hidden="true" /></label>
}

export function SettingsDialog({ progress, onSettings, onDifficulty, onNextTrack, onClose }) {
  const settings = progress.settings
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title"><header><span><small>行旅偏好</small><h1 id="settings-title">设置</h1></span><button className="icon-button" onClick={onClose} aria-label="关闭设置"><X /></button></header><div className="settings-section"><small>学习档位</small><div className="segmented-control difficulty-control">{[['start', '启蒙'], ['bridge', '幼小衔接'], ['solidify', '巩固']].map(([id, label]) => <button key={id} className={progress.profile.difficulty === id ? 'is-active' : ''} onClick={() => onDifficulty(id)}>{label}</button>)}</div></div><div className="settings-section"><ToggleRow icon={<Music2 />} label="背景音乐" checked={settings.bgmEnabled} onChange={(value) => onSettings({ bgmEnabled: value })} /><label className="range-row"><Volume2 /><span>音乐音量</span><input type="range" min="0" max="1" step="0.01" value={settings.bgmVolume} onChange={(event) => onSettings({ bgmVolume: Number(event.target.value) })} /></label><button className="track-button" onClick={onNextTrack}><Music2 />换一首风铃谷音乐<small>{AMBIENT_TRACKS.length} 首轮换</small></button></div><div className="settings-section"><ToggleRow icon={<Mic2 />} label="学习语音" checked={settings.pronunciationEnabled} onChange={(value) => onSettings({ pronunciationEnabled: value })} /><small>词语、故事和玩法提示</small><label className="range-row"><Volume2 /><span>学习语音音量</span><input type="range" min="0" max="1" step="0.01" value={settings.pronunciationVolume} onChange={(event) => onSettings({ pronunciationVolume: Number(event.target.value) })} /></label></div><div className="settings-section"><ToggleRow icon={<SlidersHorizontal />} label="减少动态效果" checked={settings.reducedMotion} onChange={(value) => onSettings({ reducedMotion: value })} /></div></section></div>
}
