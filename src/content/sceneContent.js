const MAP_ASSETS = Object.freeze({
  'wind-chime-valley': '/assets/maps/wind-chime-valley.webp',
  'flow-rhyme-marsh': '/assets/maps/flow-rhyme-marsh.webp',
  'four-tone-city': '/assets/maps/four-tone-city.webp',
  'pinyin-workshop': '/assets/maps/pinyin-workshop.webp',
  'star-language-terrace': '/assets/maps/star-language-terrace.webp',
})

function revealMasks(regionId) {
  return Object.freeze(Array.from({ length: 7 }, (_, index) => `/assets/maps/${regionId}/reveal-${index + 1}.webp`))
}

const WIND_FOCUS = Object.freeze([
  ['ba1', 'pa1', 'ba2', 'pa2', 'ma1', 'fa1', 'bao1', 'mao1'],
  ['da4', 'ta4', 'ni3', 'li3', 'deng1', 'ling2', 'niao3', 'liu2'],
  ['ge1', 'ke1', 'he2', 'gou3', 'qiao2', 'gui4', 'feng1', 'men2'],
  ['ji1', 'qi1', 'xi1', 'ju3', 'qu4', 'xu1', 'xue2', 'yu2'],
  ['zhi1', 'chi1', 'shi1', 'ri4', 'zi4', 'ci2', 'si1', 'shui3'],
  ['zi4', 'ci2', 'si1', 'zao3', 'cao3', 'sen1', 'zou3', 'song1'],
  ['feng1', 'ling2', 'xiao3', 'qiao2', 'niao3', 'yue4', 'bao1', 'bai2'],
])

const FLOW_FOCUS = Object.freeze([
  ['ba1', 'bo0', 'ge1', 'mi3', 'wu1', 'yu2', 'ju3', 'qu4'],
  ['bai2', 'hei1', 'shui3', 'mao1', 'gou3', 'liu2', 'gui4', 'qiu2'],
  ['ye2', 'xue2', 'er2', 'hua1', 'guo3', 'xiao3', 'qiao2', 'yue4'],
  ['ban3', 'men2', 'lin2', 'chun1', 'yun2', 'qian1', 'wen1', 'jin1'],
  ['fang2', 'feng1', 'ling2', 'tong2', 'chang2', 'sheng1', 'qing1', 'nong2'],
  ['er2', 'ye2', 'yue4', 'yuan2', 'yin1', 'yun2', 'ying3', 'wu1'],
  ['bai2', 'liu2', 'xue2', 'ban3', 'feng1', 'ling2', 'tong2', 'er2'],
])

const TONE_FOCUS = Object.freeze([
  ['ba1', 'ma1', 'feng1', 'tian1', 'qing1', 'yin1', 'gong1', 'xing1'],
  ['ba2', 'he2', 'yu2', 'liu2', 'qiao2', 'ling2', 'men2', 'xue2'],
  ['mi3', 'ni3', 'li3', 'ju3', 'shui3', 'gou3', 'xiao3', 'hao3'],
  ['da4', 'ta4', 'qu4', 'ri4', 'zi4', 'gui4', 'yue4', 'liang4'],
  ['ba0', 'ma0', 'ye0', 'nai0', 'ge0', 'jie0', 'di0', 'mei0'],
  ['liu2', 'gui4', 'shui3', 'hao3', 'xiao3', 'niao3', 'bao1', 'bai2'],
  ['ma0', 'feng1', 'ling2', 'xiao3', 'yue4', 'ba2', 'shui3', 'liang4'],
])

const WORKSHOP_FOCUS = Object.freeze([
  ['ba1', 'pa1', 'da4', 'ta4', 'ge1', 'ke1', 'zhi1', 'ci2'],
  ['ba1', 'bo0', 'bai2', 'liu2', 'xue2', 'ban3', 'feng1', 'ling2'],
  ['ba1', 'liu2', 'gui4', 'qiao2', 'feng1', 'ling2', 'xiao3', 'deng1'],
  ['ju3', 'qu4', 'xu1', 'yu2', 'xue2', 'yue4', 'yuan2', 'yun2'],
  ['an1', 'e2', 'er2', 'yi1', 'wu1', 'yu2', 'ye2', 'yuan2'],
  ['liu2', 'gui4', 'shui3', 'hao3', 'xiao3', 'niao3', 'bao1', 'bai2'],
  ['zhi1', 'chi1', 'shi1', 'ri4', 'yi1', 'wu1', 'yu2', 'yue4'],
])

const STAR_FOCUS = Object.freeze([
  ['ba4', 'ma1', 'lao3', 'tong2', 'xue2', 'shu1', 'bao1', 'bi3'],
  ['mao1', 'gou3', 'niao3', 'yu2', 'hua1', 'cao3', 'shu4', 'yue4'],
  ['xiao3', 'qiao2', 'bai2', 'yun2', 'feng1', 'ling2', 'tai4', 'yang2'],
  ['chun1', 'feng1', 'xiao3', 'he2', 'lan2', 'tian1', 'gong1', 'yuan2'],
  ['lao3', 'shi1', 'jiao4', 'shi4', 'xue2', 'xiao4', 'ke4', 'zi4'],
  ['wo3', 'ni3', 'hao3', 'kan4', 'ting1', 'sheng1', 'du2', 'ju4'],
  ['yue4', 'liang4', 'xing1', 'ming2', 'sheng1', 'yin1', 'ju4', 'zi0'],
])

const NODE_POINTS = Object.freeze([
  { desktop: [11, 66], portrait: [13, 65], landscape: [11, 62] },
  { desktop: [25, 47], portrait: [27, 50], landscape: [25, 45] },
  { desktop: [39, 61], portrait: [40, 62], landscape: [39, 57] },
  { desktop: [53, 36], portrait: [54, 40], landscape: [53, 34] },
  { desktop: [66, 57], portrait: [66, 58], landscape: [66, 53] },
  { desktop: [79, 34], portrait: [78, 39], landscape: [79, 32] },
  { desktop: [91, 48], portrait: [90, 51], landscape: [91, 45] },
])

const REVEAL_POINTS = Object.freeze([
  { desktop: [12, 62], portrait: [14, 61], landscape: [12, 59] },
  { desktop: [25, 49], portrait: [27, 52], landscape: [25, 47] },
  { desktop: [39, 58], portrait: [40, 59], landscape: [39, 55] },
  { desktop: [53, 39], portrait: [54, 43], landscape: [53, 37] },
  { desktop: [66, 54], portrait: [66, 56], landscape: [66, 51] },
  { desktop: [79, 38], portrait: [78, 43], landscape: [79, 36] },
  { desktop: [89, 48], portrait: [88, 51], landscape: [89, 45] },
])

const REGION_GAME_POOLS = Object.freeze({
  'wind-chime-valley': Object.freeze(['lotus-crossing', 'mist-seeker', 'type-forge', 'sky-kite', 'bamboo-beat', 'script-restorer']),
  'flow-rhyme-marsh': Object.freeze(['mist-seeker', 'lotus-crossing', 'type-forge', 'bamboo-beat', 'sky-kite', 'script-restorer']),
  'four-tone-city': Object.freeze(['sky-kite', 'script-restorer', 'lotus-crossing', 'type-forge', 'bamboo-beat', 'mist-seeker']),
  'pinyin-workshop': Object.freeze(['type-forge', 'script-restorer', 'bamboo-beat', 'lotus-crossing', 'sky-kite', 'mist-seeker']),
  'star-language-terrace': Object.freeze(['bamboo-beat', 'mist-seeker', 'type-forge', 'script-restorer', 'sky-kite', 'lotus-crossing']),
})

const BOSS_INSTRUMENTS = Object.freeze({
  'wind-chime-valley': Object.freeze({ name: '七音主铃', title: '唤醒风铃谷主铃', sealLabel: '静风封印' }),
  'flow-rhyme-marsh': Object.freeze({ name: '心湖韵盘', title: '让心湖韵盘重新转动', sealLabel: '乱流封印' }),
  'four-tone-city': Object.freeze({ name: '云檐钟楼', title: '敲响四声城主钟', sealLabel: '哑钟封印' }),
  'pinyin-workshop': Object.freeze({ name: '万象合音机', title: '启动工坊合音总机', sealLabel: '错齿封印' }),
  'star-language-terrace': Object.freeze({ name: '听月浑天仪', title: '让月亮听见完整回响', sealLabel: '沉星封印' }),
})

function node(id, title, subtitle, order, discovery) {
  return Object.freeze({
    id,
    title,
    subtitle,
    order,
    point: NODE_POINTS[order],
    reveal: REVEAL_POINTS[order],
    discovery: Object.freeze(discovery),
  })
}

const WIND_NODES = [
  node('echo-gate', '回声门', '找回清楚的起音', 0, { id: 'first-seed', name: '第一枚起音籽', mark: '启' }),
  node('reed-bank', '芦音岸', '听清舌尖的方向', 1, { id: 'reed-whistle', name: '会答话的芦哨', mark: '听' }),
  node('whisper-bridge', '轻语桥', '分清喉间的风', 2, { id: 'bridge-rubbing', name: '桥下的声纹拓片', mark: '纹' }),
  node('cloud-bell-pass', '云铃关', '让小ü找到伙伴', 3, { id: 'cloud-knot', name: '解开的云音结', mark: '合' }),
  node('tone-terrace', '四声台', '顺着高低唱准声调', 4, { id: 'tone-ribbon', name: '四道风声带', mark: '调' }),
  node('wind-workshop', '合音坊', '把声韵零件装回去', 5, { id: 'sound-key', name: '会转动的合音钥', mark: '拼' }),
  node('heart-bell-peak', '心铃顶', '唤醒山谷的主铃', 6, { id: 'valley-song', name: '完整的山谷声谱', mark: '鸣' }),
]

const FLOW_NODES = [
  node('clear-vowel-spring', '清音泉', '听见单韵母的口型', 0, { id: 'vowel-pearl', name: '会映口型的水珠', mark: '口' }),
  node('twin-rhyme-cove', '双韵湾', '让两个元音顺流相遇', 1, { id: 'twin-shell', name: '双声贝壳', mark: '双' }),
  node('gliding-sound-channel', '滑音渠', '听清复韵母的滑动', 2, { id: 'glide-oar', name: '会转音的短桨', mark: '滑' }),
  node('front-nasal-ferry', '前鼻渡', '把前鼻韵母送过浅滩', 3, { id: 'front-nasal-reed', name: '前鼻芦管', mark: '前' }),
  node('back-nasal-isle', '后鼻洲', '分辨更深的鼻音回声', 4, { id: 'back-nasal-drum', name: '后鼻水鼓', mark: '后' }),
  node('er-rhyme-shore', '儿韵汀', '找到特别的卷舌韵脚', 5, { id: 'er-shell', name: '卷浪小海螺', mark: '儿' }),
  node('rhyme-heart-lake', '流韵心湖', '让所有韵脚重新汇流', 6, { id: 'rhyme-score', name: '流韵声谱', mark: '韵' }),
]

const TONE_NODES = [
  node('level-tone-street', '平声街', '让第一声平稳前行', 0, { id: 'level-bell', name: '平声长铃', mark: '平' }),
  node('rising-tone-tower', '扬声塔', '把第二声送上高处', 1, { id: 'rising-kite', name: '扬声纸鸢', mark: '扬' }),
  node('turning-tone-lane', '转声巷', '听清第三声的转弯', 2, { id: 'turning-lamp', name: '转声灯', mark: '转' }),
  node('falling-tone-gate', '落声门', '让第四声干净落下', 3, { id: 'falling-seal', name: '落声印', mark: '落' }),
  node('neutral-tone-market', '轻声市', '发现轻轻落下的声音', 4, { id: 'neutral-feather', name: '轻声羽', mark: '轻' }),
  node('tone-mark-belfry', '标调钟楼', '把声调符号放回位置', 5, { id: 'tone-clock', name: '标调钟盘', mark: '标' }),
  node('four-tone-court', '四声王庭', '让五种高低一起歌唱', 6, { id: 'tone-score', name: '四声声谱', mark: '声' }),
]

const WORKSHOP_NODES = [
  node('initial-yard', '声材料场', '挑选真正能开工的声母', 0, { id: 'initial-gear', name: '起音齿轮', mark: '声' }),
  node('final-engine-room', '韵母机房', '让韵母零件准确咬合', 1, { id: 'final-gear', name: '韵尾齿轮', mark: '韵' }),
  node('syllable-assembly-bench', '拼合台', '把声韵调装成合法音节', 2, { id: 'syllable-tool', name: '拼合尺', mark: '合' }),
  node('umlaut-calibration-room', '小ü校准室', '记住藏起两点的规则', 3, { id: 'umlaut-gauge', name: '小ü校准表', mark: 'ü' }),
  node('apostrophe-bridge', '隔音桥', '用隔音符号分开音节', 4, { id: 'apostrophe-pin', name: '隔音钉', mark: '隔' }),
  node('tone-mark-furnace', '标调炉', '把声调炼到正确元音上', 5, { id: 'tone-tongs', name: '标调钳', mark: '调' }),
  node('master-sound-engine', '合音总机', '启动完整拼音机关', 6, { id: 'workshop-score', name: '工坊声谱', mark: '工' }),
]

const STAR_NODES = [
  node('word-garden', '词语花圃', '让音节长成完整词语', 0, { id: 'word-seed', name: '词语星种', mark: '词' }),
  node('picture-sound-market', '图音集市', '把图画和读音连起来', 1, { id: 'picture-token', name: '图音牌', mark: '图' }),
  node('two-syllable-bridge', '双音桥', '按顺序走过两个音节', 2, { id: 'word-bridge', name: '双音桥票', mark: '双' }),
  node('short-sentence-forest', '短句林', '听清短句里的声音次序', 3, { id: 'sentence-leaf', name: '短句叶', mark: '句' }),
  node('listen-read-tower', '听读塔', '把听到的声音迁移到阅读', 4, { id: 'reading-lens', name: '听读镜', mark: '读' }),
  node('star-echo-gallery', '星语回廊', '让词语组成有意义的话', 5, { id: 'echo-star', name: '回声星', mark: '语' }),
  node('moon-listening-terrace', '听月台', '把完整月光声谱送回天空', 6, { id: 'moon-score', name: '月光声谱', mark: '月' }),
]

function region({ id, title, subtitle, order, worldPoint, companionId, bgmTrackId, nodes }) {
  return Object.freeze({
    id,
    title,
    subtitle,
    order,
    worldPoint: Object.freeze(worldPoint),
    companionId,
    bgmTrackId,
    mapAsset: MAP_ASSETS[id],
    mapAlt: `${title}的水墨全景图`,
    revealMasks: revealMasks(id),
    finalMask: `/assets/maps/${id}/reveal-final.webp`,
    gamePool: REGION_GAME_POOLS[id],
    bossInstrument: BOSS_INSTRUMENTS[id],
    nodes: Object.freeze(nodes.map((entry) => Object.freeze({ ...entry, regionId: id }))),
  })
}

export const REGIONS = Object.freeze([
  region({ id: 'wind-chime-valley', title: '风铃谷', subtitle: '找回清楚的起音', order: 0, worldPoint: [7, 55], companionId: 'yinya', bgmTrackId: 'valley-breeze', nodes: WIND_NODES.map((entry) => ({ ...entry, focusIds: WIND_FOCUS[entry.order] })) }),
  region({ id: 'flow-rhyme-marsh', title: '流韵泽', subtitle: '让散乱的韵脚重新汇流', order: 1, worldPoint: [29, 64], companionId: 'lianlian', bgmTrackId: 'reed-water', nodes: FLOW_NODES.map((entry) => ({ ...entry, focusIds: FLOW_FOCUS[entry.order] })) }),
  region({ id: 'four-tone-city', title: '四声城', subtitle: '唤醒高低分明的钟路', order: 2, worldPoint: [52, 39], companionId: 'lingdou', bgmTrackId: 'summit-bells', nodes: TONE_NODES.map((entry) => ({ ...entry, focusIds: TONE_FOCUS[entry.order] })) }),
  region({ id: 'pinyin-workshop', title: '拼音工坊', subtitle: '修好声韵拼合机关', order: 3, worldPoint: [78, 67], companionId: 'qiaoqiao', bgmTrackId: 'workshop-clockwork', nodes: WORKSHOP_NODES.map((entry) => ({ ...entry, focusIds: WORKSHOP_FOCUS[entry.order] })) }),
  region({ id: 'star-language-terrace', title: '星语台', subtitle: '让词语和短句点亮月光', order: 4, worldPoint: [94, 28], companionId: 'xingdian', bgmTrackId: 'moonlit-terrace', nodes: STAR_NODES.map((entry) => ({ ...entry, focusIds: STAR_FOCUS[entry.order] })) }),
])

export const REGION_BY_ID = Object.freeze(Object.fromEntries(REGIONS.map((entry) => [entry.id, entry])))
export const SCENES = Object.freeze(REGIONS.flatMap((entry) => entry.nodes))
export const SCENE_BY_ID = Object.freeze(Object.fromEntries(SCENES.map((scene) => [scene.id, scene])))

export const WORLD_MAP_ASSET = '/assets/maps/world-atlas.webp'
export const WORLD_REVEAL_MASKS = Object.freeze(REGIONS.map((region) => `/assets/maps/world/reveal-${region.id}.webp`))
export const WORLD_FINAL_MASK = '/assets/maps/world/reveal-final.webp'

// Compatibility exports for code and tests that still target the first region.
export const MAP_ASSET = REGIONS[0].mapAsset
export const MAP_REVEAL_MASKS = REGIONS[0].revealMasks

export function regionForScene(sceneId) {
  const scene = SCENE_BY_ID[sceneId]
  return scene ? REGION_BY_ID[scene.regionId] : null
}

export function regionProgress(adventure, regionId) {
  return adventure?.regions?.[regionId] || { completedNodes: 0 }
}

export function isRegionUnlocked(adventure, regionId) {
  const target = REGION_BY_ID[regionId]
  if (!target) return false
  if (target.order === 0) return true
  return regionProgress(adventure, REGIONS[target.order - 1].id).completedNodes >= 7
}

export function completedRegionCount(adventure) {
  return REGIONS.filter((entry) => regionProgress(adventure, entry.id).completedNodes >= 7).length
}

export function totalCompletedNodes(adventure) {
  return REGIONS.reduce((total, entry) => total + Math.min(7, regionProgress(adventure, entry.id).completedNodes), 0)
}
