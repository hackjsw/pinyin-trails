import { useEffect } from 'react'
import { Volume2 } from 'lucide-react'
import { speakNarration, stopPronunciation } from './audio/pronunciationAudio.js'

export function NarrationButton({ cue, text, auto = false, autoKey, className = '', label = '播放语音提示' }) {
  useEffect(() => {
    if (!auto || (!cue && !text)) return undefined
    speakNarration(cue || text, text)
    return stopPronunciation
  }, [auto, autoKey, cue, text])

  return <button type="button" className={`narration-button ${className}`.trim()} onClick={() => speakNarration(cue || text, text)} aria-label={label} title={label} disabled={!cue && !text}>
    <Volume2 aria-hidden="true" />
  </button>
}
