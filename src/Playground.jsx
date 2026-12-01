import { useMemo, useState } from 'react'
import { ArrowLeft, Music2, Sparkles, Volume2 } from 'lucide-react'
import { PINYIN_ITEMS } from './content/pinyinContent.js'
import {
  assembleDialSyllable,
  DIAL_FINAL_GROUPS,
  DIAL_INITIAL_GROUPS,
  legalFinalsForInitial,
  stripTone,
} from './domain/pinyinRules.js'
import { speakDialedSyllable, speakPinyinItem } from './audio/pronunciationAudio.js'
import { playSfx } from './audio/soundEffects.js'
import { NarrationButton } from './NarrationButton.jsx'

const TONE_LABELS = Object.freeze([
  { tone: 1, name: '一声', mark: 'ˉ' },
  { tone: 2, name: '二声', mark: 'ˊ' },
  { tone: 3, name: '三声', mark: 'ˇ' },
  { tone: 4, name: '四声', mark: 'ˋ' },
  { tone: 0, name: '轻声', mark: '·' },
])

export function PlaygroundScreen({ onBack }) {
  const [initial, setInitial] = useState('b')
  const [final, setFinal] = useState('a')
  const [tone, setTone] = useState(1)

  const assembled = useMemo(() => assembleDialSyllable(initial, final, tone), [initial, final, tone])

  const matchingWords = useMemo(() => {
    if (!assembled.legal) return []
    const exact = PINYIN_ITEMS.filter((item) => item.id === assembled.numbered)
    const sameBase = PINYIN_ITEMS.filter((item) => item.id !== assembled.numbered && stripTone(item.numbered) === assembled.base)
    return [...exact, ...sameBase].slice(0, 6)
  }, [assembled])

  const suggestions = useMemo(() => {
    if (assembled.legal) return []
    return legalFinalsForInitial(initial).slice(0, 4)
  }, [assembled.legal, initial])

  function playSyllable(targetTone = tone) {
    const sample = assembleDialSyllable(initial, final, targetTone)
    if (!sample.legal) return
    playSfx('kite-note', { tone: targetTone })
    speakDialedSyllable(sample)
  }

  return <main className="playground-screen">
    <header className="top-bar">
      <button type="button" className="icon-button back-home" onClick={onBack} aria-label="返回声韵山海图" title="返回声韵山海图">
        <ArrowLeft />
      </button>
      <div className="product-mark">
        <span aria-hidden="true">琴</span>
        <div>
          <strong>拼读琴台</strong>
          <small>自由拼读沙盒</small>
        </div>
      </div>
      <NarrationButton
        cue="playground-intro"
        text="点选声母、韵母和声调，就能听见拼读的声音，还能看看拼音小规则。"
        label="播放琴台语音提示"
      />
    </header>

    <section className="playground-layout">
      <div className="dial-panel">
        <div className="dial-section">
          <h2>选起音</h2>
          <div className="dial-groups">
            {DIAL_INITIAL_GROUPS.map((group) => (
              <div key={group.id} className="dial-group">
                <small>{group.label}</small>
                <div className="dial-chips">
                  {group.items.map((entry) => (
                    <button
                      type="button"
                      key={entry.label}
                      className={initial === entry.id ? 'is-selected' : ''}
                      onClick={() => { playSfx('gear-click'); setInitial(entry.id) }}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dial-section">
          <h2>选韵尾</h2>
          <div className="dial-groups">
            {DIAL_FINAL_GROUPS.map((group) => (
              <div key={group.id} className="dial-group">
                <small>{group.label}</small>
                <div className="dial-chips">
                  {group.items.map((value) => (
                    <button
                      type="button"
                      key={value}
                      className={final === value ? 'is-selected' : ''}
                      onClick={() => { playSfx('gear-click'); setFinal(value) }}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="dial-section">
          <h2>选声调</h2>
          <div className="dial-chips dial-tone-chips">
            {TONE_LABELS.map((entry) => (
              <button
                type="button"
                key={entry.tone}
                className={tone === entry.tone ? 'is-selected' : ''}
                onClick={() => {
                  setTone(entry.tone)
                  playSyllable(entry.tone)
                }}
              >
                {entry.mark} {entry.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <aside className="resonance-mirror">
        <div className={`mirror-display ${assembled.legal ? 'is-legal' : 'is-illegal'}`}>
          <small>{initial ? `${initial} + ${final}` : `独韵 · ${final}`}</small>
          <strong>{assembled.legal ? assembled.marked : '不可相拼'}</strong>
          {assembled.legal ? (
            <button type="button" className="primary-action" onClick={() => playSyllable(tone)}>
              <Volume2 />听这个读音
            </button>
          ) : (
            <p>这对声母和韵母平时不手拉手，试试下面的韵母：</p>
          )}
        </div>

        {assembled.ruleNote && (
          <div className="mirror-rule">
            <Sparkles aria-hidden="true" />
            <span>{assembled.ruleNote}</span>
          </div>
        )}

        {!assembled.legal && suggestions.length > 0 && (
          <div className="mirror-suggestions">
            {suggestions.map((candidate) => (
              <button
                type="button"
                key={candidate}
                className="quiet-button"
                onClick={() => { playSfx('gear-click'); setFinal(candidate) }}
              >
                试试 {initial ? `${initial}+${candidate}` : candidate}
              </button>
            ))}
          </div>
        )}

        <div className="tone-strings" role="group" aria-label="四声古琴弦">
          <small><Music2 aria-hidden="true" />点按琴弦对比声调</small>
          <div className="tone-string-buttons">
            {TONE_LABELS.map((entry) => {
              const sample = assembleDialSyllable(initial, final, entry.tone)
              return <button
                type="button"
                key={entry.tone}
                className={tone === entry.tone ? 'is-selected' : ''}
                onClick={() => {
                  setTone(entry.tone)
                  playSyllable(entry.tone)
                }}
                disabled={!sample.legal}
              >
                <b>{sample.legal ? sample.marked : entry.mark}</b>
                <small>{entry.name}</small>
              </button>
            })}
          </div>
        </div>

        {matchingWords.length > 0 && (
          <div className="mirror-words">
            <small>词库里的相近汉字（点卡片听词音）</small>
            <div className="mirror-word-grid">
              {matchingWords.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="mirror-word-card"
                  onClick={() => speakPinyinItem(item)}
                >
                  <img src={item.image} alt={item.word} />
                  <span>
                    <strong>{item.marked}</strong>
                    <small>{item.word}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>
    </section>
  </main>
}
