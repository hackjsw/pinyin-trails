import { SENTENCE_ITEMS } from './pinyinContent.js'
import { REGIONS, SCENES } from './sceneContent.js'
import { COMPANION_MEMORIES, COMPANIONS, REPLAY_EVENTS, STORY_NODES } from './storyContent.js'

function cue(id, text) {
  return Object.freeze({ id, text, audio: `/assets/narration/${id}.mp3` })
}

const SHARED_CUES = [
  cue('game-initial-search', '先听词语。再找声音最开头的声母。点一下你选的答案。'),
  cue('game-complete-syllable', '先听词语。再找这个字的完整拼音。点一下你选的答案。'),
  cue('game-final-match', '先听词语。找到后面的韵母。点一下，把它送进泉眼。'),
  cue('game-tone-route', '先听目标词语。再看四条路线。选择和声音高低一样的路线。'),
  cue('game-tone-mark', '纸鸢飞过去了。现在选择带声调符号的拼音。'),
  cue('game-syllable-build', '先听词语。再选声母、韵母和声调。装好以后，点金色按钮。'),
  cue('game-listen-stones', '先听声音。再点正确的拼音石头。'),
  cue('game-picture-search', '看拼音，再在画面里点对应的图。'),
  cue('game-spelling-repair', '看一看错误的拼音。找到正确写法，点一下修好它。'),
  cue('game-word-team', '看图。按照读音顺序，依次点击拼音，把词语排好。'),
  cue('game-mouth-shape-match', '先听声音，再看三个口型。选择和韵母一样的嘴巴形状。'),
  cue('game-sound-sort', '听当前声音，再选择它应该回到哪一间小屋。全部分完就成功。'),
  cue('game-syllable-beats', '先听完整词语，数一数有几拍。再把每个音节按顺序放回竹鼓。'),
  cue('game-sentence-echo', '先点每块旁边的小喇叭试听，再用箭头按短句顺序选择。'),
  cue('game-synthesis', '最后再试一次。先听提示，看图，再点正确答案。'),
  cue('feedback-listen', '先听蓝色小喇叭，再看画面，点一下你选的答案。'),
  cue('feedback-correct', '答对了！点绿色按钮，继续前进。'),
  cue('feedback-retry', '还差一点。再听一遍，换一个答案试试。'),
  cue('reward-replay', '练习完成了。点地图按钮回到山谷，或者再走一程。'),
]

const WORLD_CUES = REGIONS.map((region) => cue(`world-${region.id}`, `${region.title}。${region.subtitle}。点绿色按钮进入区域地图。`))
const MAP_CUES = SCENES.map((scene) => cue(`map-${scene.id}`, `${REGIONS.find((region) => region.id === scene.regionId).title}第 ${scene.order + 1} 站，${scene.title}。${scene.subtitle}。点三角形，开始旅程。`))
const SENTENCE_CUES = [...new Map(SENTENCE_ITEMS.flatMap((sentence) => sentence.chunks).map((chunk) => [chunk.wordId, cue(`sentence-chunk-${chunk.wordId}`, chunk.text)])).values()]

const STORY_CUES = STORY_NODES.flatMap((story) => {
  const scene = SCENES.find((entry) => entry.id === story.sceneId)
  return [
    ...story.lines.map((line, index) => cue(`story-${story.sceneId}-${index}`, `${line.speaker}说：${line.text}`)),
    ...story.missions.map((mission, index) => cue(`mission-${story.sceneId}-${index}`, `${mission.title}。${mission.text}。先听提示，再看画面，最后点答案。`)),
    cue(`choice-${story.sceneId}-prompt`, `${story.choice.prompt}。先点每个选项旁边的小喇叭，听完再选择。`),
    ...story.choice.options.map((option) => cue(`choice-${story.sceneId}-${option.id}`, option.label)),
    ...story.choice.options.map((option) => cue(`interlude-${story.sceneId}-0-${option.id}`, `${story.interludes[0].title}。${story.interludes[0].text}。${option.echo}。点绿色箭头，继续向前。`)),
    cue(`interlude-${story.sceneId}-1`, `${story.interludes[1].title}。${story.interludes[1].text}。点绿色箭头，继续向前。`),
    ...story.synthesis.beats.map((beat, index) => cue(`synthesis-story-${story.sceneId}-${index}`, `${story.synthesis.title}。${beat}。用刚刚学过的办法，选出正确答案。`)),
    cue(`reward-${story.sceneId}`, `${scene.title}恢复了颜色。${story.outro}。点地图按钮，看看山谷恢复的颜色。`),
    ...story.choice.options.map((option) => cue(`reward-${story.sceneId}-${option.id}`, `你的选择改变了这里。${option.payoff}`)),
  ]
})

const REPLAY_CUES = REPLAY_EVENTS.map((event) => cue(`replay-${event.id}`, `${event.title}。${event.text}`))
const MEMORY_CUES = COMPANION_MEMORIES.map((memory) => cue(`memory-${memory.id}`, `${memory.title}。${memory.text}`))
const COMPANION_CUES = COMPANIONS.map((companion) => cue(`companion-${companion.id}`, `${companion.name}，${companion.title}。${companion.effect}`))

export const NARRATION_CUES = Object.freeze([...SHARED_CUES, ...WORLD_CUES, ...MAP_CUES, ...STORY_CUES, ...SENTENCE_CUES, ...REPLAY_CUES, ...MEMORY_CUES, ...COMPANION_CUES])
export const NARRATION_BY_ID = Object.freeze(Object.fromEntries(NARRATION_CUES.map((entry) => [entry.id, entry])))
