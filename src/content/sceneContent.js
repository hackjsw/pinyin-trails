export const MAP_ASSET = '/assets/maps/wind-chime-valley.webp'

export const MAP_REVEAL_MASKS = Object.freeze(
  Array.from({ length: 7 }, (_, index) => `/assets/maps/reveal-${index + 1}.webp`),
)

export const SCENES = Object.freeze([
  {
    id: 'echo-gate',
    title: '回声门',
    subtitle: '找回清楚的起音',
    order: 0,
    point: { desktop: [11, 66], portrait: [13, 65], landscape: [11, 62] },
    reveal: { desktop: [12, 62], portrait: [14, 61], landscape: [12, 59] },
    focusIds: ['ba1', 'pa1', 'ba2', 'pa2', 'ma1', 'fa1', 'bao1', 'mao1'],
    discovery: { id: 'first-seed', name: '第一枚起音籽', mark: '启' },
  },
  {
    id: 'reed-bank',
    title: '芦音岸',
    subtitle: '听清舌尖的方向',
    order: 1,
    point: { desktop: [25, 47], portrait: [27, 50], landscape: [25, 45] },
    reveal: { desktop: [25, 49], portrait: [27, 52], landscape: [25, 47] },
    focusIds: ['da4', 'ta4', 'ni3', 'li3', 'deng1', 'ling2', 'niao3', 'liu2'],
    discovery: { id: 'reed-whistle', name: '会答话的芦哨', mark: '听' },
  },
  {
    id: 'whisper-bridge',
    title: '轻语桥',
    subtitle: '分清喉间的风',
    order: 2,
    point: { desktop: [39, 61], portrait: [40, 62], landscape: [39, 57] },
    reveal: { desktop: [39, 58], portrait: [40, 59], landscape: [39, 55] },
    focusIds: ['ge1', 'ke1', 'he2', 'gou3', 'qiao2', 'gui4', 'feng1', 'men2'],
    discovery: { id: 'bridge-rubbing', name: '桥下的声纹拓片', mark: '纹' },
  },
  {
    id: 'cloud-bell-pass',
    title: '云铃关',
    subtitle: '让小ü找到伙伴',
    order: 3,
    point: { desktop: [53, 36], portrait: [54, 40], landscape: [53, 34] },
    reveal: { desktop: [53, 39], portrait: [54, 43], landscape: [53, 37] },
    focusIds: ['ji1', 'qi1', 'xi1', 'ju3', 'qu4', 'xu1', 'xue2', 'yu2'],
    discovery: { id: 'cloud-knot', name: '解开的云音结', mark: '合' },
  },
  {
    id: 'tone-terrace',
    title: '四声台',
    subtitle: '顺着高低唱准声调',
    order: 4,
    point: { desktop: [66, 57], portrait: [66, 58], landscape: [66, 53] },
    reveal: { desktop: [66, 54], portrait: [66, 56], landscape: [66, 51] },
    focusIds: ['zhi1', 'chi1', 'shi1', 'ri4', 'zi4', 'ci2', 'si1', 'shui3'],
    discovery: { id: 'tone-ribbon', name: '四道风声带', mark: '调' },
  },
  {
    id: 'wind-workshop',
    title: '合音坊',
    subtitle: '把声韵零件装回去',
    order: 5,
    point: { desktop: [79, 34], portrait: [78, 39], landscape: [79, 32] },
    reveal: { desktop: [79, 38], portrait: [78, 43], landscape: [79, 36] },
    focusIds: ['liu2', 'niu2', 'gui4', 'shui3', 'qiao2', 'qiu2', 'yun2', 'wan1'],
    discovery: { id: 'sound-key', name: '会转动的合音钥', mark: '拼' },
  },
  {
    id: 'heart-bell-peak',
    title: '心铃顶',
    subtitle: '唤醒山谷的主铃',
    order: 6,
    point: { desktop: [91, 48], portrait: [90, 51], landscape: [91, 45] },
    reveal: { desktop: [89, 48], portrait: [88, 51], landscape: [89, 45] },
    focusIds: ['feng1', 'ling2', 'xiao3', 'qiao2', 'niao3', 'yue4', 'bao1', 'bai2'],
    discovery: { id: 'valley-song', name: '完整的山谷声谱', mark: '鸣' },
  },
])

export const SCENE_BY_ID = Object.freeze(Object.fromEntries(SCENES.map((scene) => [scene.id, scene])))
