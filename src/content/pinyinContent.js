import { EXPANDED_PINYIN_ITEMS, EXPANDED_SENTENCE_ITEMS, EXPANDED_WORD_ITEMS } from './generatedCurriculum.js'

const GENERIC_IMAGE = '/assets/words/sound-stones.webp'

const CONTEXT_IMAGE_RULES = Object.freeze([
  [/书包/, 'bag'], [/猫/, 'cat'], [/(风铃|铃|钟)/, 'bell'], [/灯/, 'lamp'], [/鸟/, 'bird'], [/狗/, 'dog'], [/桥/, 'bridge'], [/(小河|河水|河流|水流)/, 'river'], [/鱼/, 'fish'], [/(皮球|足球|篮球|举球)/, 'ball'], [/云/, 'cloud'], [/门/, 'door'], [/牛奶/, 'milk'], [/牛/, 'cow'], [/(小脚|脚步|踏步)/, 'foot'], [/(大米|米饭|吃饭)/, 'rice'],
  [/(图书|课本|看书|读书|书$)/, 'book'], [/(铅笔|写字|画笔|毛笔)/, 'pencil'], [/橡皮/, 'eraser'], [/(课桌|书桌)/, 'desk'], [/椅/, 'chair'], [/(水杯|杯子)/, 'cup'], [/伞/, 'umbrella'], [/黑板/, 'blackboard'], [/(学校|校园)/, 'school'], [/自行车/, 'bicycle'], [/(公交|公共汽车)/, 'bus'], [/(衣服|衬衫|上衣)/, 'shirt'], [/鞋/, 'shoes'], [/(放大镜|镜子)/, 'magnifier'],
  [/(太阳|日出)/, 'sun-new'], [/月亮/, 'moon-new'], [/(星星|星光)/, 'star'], [/(下雨|雨水|雨伞)/, 'rain-cloud'], [/雪/, 'snow'], [/(花朵|花园|鲜花|花$)/, 'flower'], [/(小草|草地|草$)/, 'grass'], [/(大树|树木|树叶|树$)/, 'tree'], [/森林/, 'forest'], [/(高山|山坡|山$)/, 'mountain'], [/(湖水|湖面|湖$)/, 'lake'], [/瀑布/, 'waterfall'], [/(兔子|小兔)/, 'rabbit'], [/蝴蝶/, 'butterfly'], [/青蛙/, 'frog'], [/熊猫/, 'panda'],
  [/苹果/, 'apple'], [/梨/, 'pear'], [/桃/, 'peach'], [/香蕉/, 'banana'], [/西瓜/, 'watermelon'], [/包子/, 'bun'], [/面条/, 'noodles'], [/牛奶/, 'milk'], [/面包/, 'bread'], [/(西红柿|番茄)/, 'tomato'], [/黄瓜/, 'cucumber'], [/胡萝卜/, 'carrot'], [/(房子|房间|木屋)/, 'house'], [/桌子/, 'table'], [/(饭碗|小碗|碗$)/, 'bowl'], [/(汽车|小车|轿车)/, 'car'],
])

function contextualImage(entry) {
  if (entry.image && entry.image !== GENERIC_IMAGE) return entry.image
  const text = `${entry.word || ''}${entry.hanzi || ''}`
  const match = CONTEXT_IMAGE_RULES.find(([pattern]) => pattern.test(text))
  return match ? `/assets/words/${match[1]}.webp` : GENERIC_IMAGE
}

function withContextImage(entry) {
  const image = contextualImage(entry)
  return image === entry.image ? entry : Object.freeze({ ...entry, image })
}

function item(id, hanzi, word, marked, initial, final, tone, options = {}) {
  return Object.freeze({
    id,
    hanzi,
    word,
    numbered: id,
    marked,
    initial,
    final,
    tone,
    grade: options.grade || 'bridge',
    whole: options.whole === true,
    confusions: options.confusions || [],
    image: options.image || GENERIC_IMAGE,
    audio: `/assets/pronunciation/${id}.mp3`,
  })
}

const BASE_PINYIN_ITEMS = Object.freeze([
  item('ba1', '八', '八个', 'bā', 'b', 'a', 1, { confusions: ['pa1'], image: '/assets/words/bag.webp', grade: 'start' }),
  item('pa1', '趴', '趴下', 'pā', 'p', 'a', 1, { confusions: ['ba1'], image: '/assets/words/foot.webp', grade: 'start' }),
  item('ba2', '拔', '拔河', 'bá', 'b', 'a', 2, { confusions: ['pa2'], image: '/assets/words/river.webp' }),
  item('pa2', '爬', '爬山', 'pá', 'p', 'a', 2, { confusions: ['ba2'], image: '/assets/words/foot.webp' }),
  item('ma1', '妈', '妈妈', 'mā', 'm', 'a', 1, { confusions: ['ba1'], grade: 'start' }),
  item('mi3', '米', '大米', 'mǐ', 'm', 'i', 3, { image: '/assets/words/rice.webp', grade: 'start' }),
  item('fa1', '发', '发声', 'fā', 'f', 'a', 1, { confusions: ['ba1'], image: '/assets/words/bell.webp' }),
  item('da4', '大', '大米', 'dà', 'd', 'a', 4, { confusions: ['ta4'], image: '/assets/words/rice.webp', grade: 'start' }),
  item('ta4', '踏', '踏步', 'tà', 't', 'a', 4, { confusions: ['da4'], image: '/assets/words/foot.webp' }),
  item('ni3', '你', '你好', 'nǐ', 'n', 'i', 3, { confusions: ['li3'], grade: 'start' }),
  item('li3', '李', '李子', 'lǐ', 'l', 'i', 3, { confusions: ['ni3'], grade: 'start' }),
  item('ge1', '哥', '哥哥', 'gē', 'g', 'e', 1, { confusions: ['ke1'] }),
  item('ke1', '棵', '一棵树', 'kē', 'k', 'e', 1, { confusions: ['ge1'], image: '/assets/words/sprout.webp' }),
  item('he2', '河', '小河', 'hé', 'h', 'e', 2, { confusions: ['ge1'], image: '/assets/words/river.webp' }),
  item('ji1', '鸡', '公鸡', 'jī', 'j', 'i', 1, { confusions: ['qi1', 'xi1'], image: '/assets/words/bird.webp' }),
  item('qi1', '七', '七个', 'qī', 'q', 'i', 1, { confusions: ['ji1', 'xi1'], image: '/assets/words/ball.webp' }),
  item('xi1', '西', '西瓜', 'xī', 'x', 'i', 1, { confusions: ['ji1', 'qi1'], grade: 'start' }),
  item('ju3', '举', '举球', 'jǔ', 'j', 'ü', 3, { confusions: ['qu4', 'xu1'], image: '/assets/words/ball.webp' }),
  item('qu4', '去', '回去', 'qù', 'q', 'ü', 4, { confusions: ['ju3', 'xu1'] }),
  item('xu1', '须', '胡须', 'xū', 'x', 'ü', 1, { confusions: ['ju3', 'qu4'] }),
  item('yu2', '鱼', '小鱼', 'yú', '', 'ü', 2, { whole: true, image: '/assets/words/fish.webp', grade: 'start' }),
  item('wu1', '屋', '木屋', 'wū', '', 'u', 1, { whole: true, image: '/assets/words/door.webp', grade: 'start' }),
  item('yi1', '衣', '衣服', 'yī', '', 'i', 1, { whole: true, grade: 'start' }),
  item('zhi1', '枝', '树枝', 'zhī', 'zh', 'i', 1, { whole: true, confusions: ['chi1', 'shi1'], image: '/assets/words/sprout.webp' }),
  item('chi1', '吃', '吃饭', 'chī', 'ch', 'i', 1, { whole: true, confusions: ['zhi1', 'shi1'], image: '/assets/words/rice.webp' }),
  item('shi1', '狮', '狮子', 'shī', 'sh', 'i', 1, { whole: true, confusions: ['zhi1', 'chi1'] }),
  item('ri4', '日', '日出', 'rì', 'r', 'i', 4, { whole: true, confusions: ['shi1'], image: '/assets/words/sun.webp' }),
  item('zi4', '字', '汉字', 'zì', 'z', 'i', 4, { whole: true, confusions: ['ci2', 'si1'] }),
  item('ci2', '词', '词语', 'cí', 'c', 'i', 2, { whole: true, confusions: ['zi4', 'si1'] }),
  item('si1', '丝', '丝线', 'sī', 's', 'i', 1, { whole: true, confusions: ['zi4', 'ci2'] }),
  item('liu2', '流', '水流', 'liú', 'l', 'iu', 2, { confusions: ['niu2'], image: '/assets/words/river.webp' }),
  item('niu2', '牛', '水牛', 'niú', 'n', 'iu', 2, { confusions: ['liu2'], image: '/assets/words/cow.webp' }),
  item('gui4', '柜', '衣柜', 'guì', 'g', 'ui', 4, { image: '/assets/words/door.webp' }),
  item('shui3', '水', '河水', 'shuǐ', 'sh', 'ui', 3, { image: '/assets/words/river.webp', grade: 'start' }),
  item('xue2', '学', '学习', 'xué', 'x', 'üe', 2, { image: '/assets/words/bag.webp' }),
  item('yue4', '月', '月亮', 'yuè', '', 'üe', 4, { whole: true, image: '/assets/words/moon.webp' }),
  item('qiao2', '桥', '小桥', 'qiáo', 'q', 'iao', 2, { confusions: ['jiao3', 'qiu2'], image: '/assets/words/bridge.webp' }),
  item('jiao3', '脚', '小脚', 'jiǎo', 'j', 'iao', 3, { confusions: ['qiao2'], image: '/assets/words/foot.webp' }),
  item('qiu2', '球', '皮球', 'qiú', 'q', 'iu', 2, { confusions: ['qiao2'], image: '/assets/words/ball.webp' }),
  item('niao3', '鸟', '小鸟', 'niǎo', 'n', 'iao', 3, { confusions: ['mao1'], image: '/assets/words/bird.webp' }),
  item('mao1', '猫', '小猫', 'māo', 'm', 'ao', 1, { confusions: ['bao1', 'niao3'], image: '/assets/words/cat.webp', grade: 'start' }),
  item('gou3', '狗', '小狗', 'gǒu', 'g', 'ou', 3, { image: '/assets/words/dog.webp', grade: 'start' }),
  item('deng1', '灯', '风灯', 'dēng', 'd', 'eng', 1, { confusions: ['feng1'], image: '/assets/words/lamp.webp' }),
  item('feng1', '风', '风铃', 'fēng', 'f', 'eng', 1, { confusions: ['deng1'], image: '/assets/words/bell.webp', grade: 'start' }),
  item('ling2', '铃', '风铃', 'líng', 'l', 'ing', 2, { confusions: ['deng1'], image: '/assets/words/bell.webp' }),
  item('men2', '门', '木门', 'mén', 'm', 'en', 2, { image: '/assets/words/door.webp', grade: 'start' }),
  item('yun2', '云', '白云', 'yún', '', 'ün', 2, { whole: true, image: '/assets/words/cloud.webp' }),
  item('wan1', '弯', '弯路', 'wān', '', 'uan', 1, { image: '/assets/words/bridge.webp' }),
  item('xiao3', '小', '小桥', 'xiǎo', 'x', 'iao', 3, { image: '/assets/words/bridge.webp', grade: 'start' }),
  item('bai2', '白', '白云', 'bái', 'b', 'ai', 2, { image: '/assets/words/cloud.webp' }),
  item('liang4', '亮', '月亮', 'liàng', 'l', 'iang', 4, { image: '/assets/words/moon.webp' }),
  item('bao1', '包', '书包', 'bāo', 'b', 'ao', 1, { confusions: ['mao1'], image: '/assets/words/bag.webp', grade: 'start' }),
])

const BASE_PINYIN_IDS = new Set(BASE_PINYIN_ITEMS.map((entry) => entry.id))
export const PINYIN_ITEMS = Object.freeze([...BASE_PINYIN_ITEMS, ...EXPANDED_PINYIN_ITEMS.filter((entry) => !BASE_PINYIN_IDS.has(entry.id))].map(withContextImage))

export const PINYIN_BY_ID = Object.freeze(Object.fromEntries(PINYIN_ITEMS.map((entry) => [entry.id, entry])))

export const SPELLING_CASES = Object.freeze([
  { id: 'j-umlaut', itemId: 'ju3', wrong: 'jǚ', correct: 'jǔ', options: ['jǔ', 'jǚ', 'jū'], rule: 'j、q、x 遇到 ü，写的时候两点要藏起来。' },
  { id: 'iu-mark', itemId: 'liu2', wrong: 'líu', correct: 'liú', options: ['liú', 'líu', 'liù'], rule: 'i 和 u 在一起，声调标在后一个字母上。' },
  { id: 'ui-mark', itemId: 'gui4', wrong: 'gùi', correct: 'guì', options: ['guì', 'gùi', 'guī'], rule: 'u 和 i 在一起，声调标在后一个字母上。' },
  { id: 'x-umlaut', itemId: 'xue2', wrong: 'xüé', correct: 'xué', options: ['xué', 'xüé', 'xuě'], rule: 'x 后面的 ü 也要把两点藏起来。' },
  { id: 'y-umlaut', itemId: 'yue4', wrong: 'yüè', correct: 'yuè', options: ['yuè', 'yüè', 'yúe'], rule: 'ü 自己开头时请 y 来带路，两点也藏起来。' },
  { id: 'q-umlaut', itemId: 'qu4', wrong: 'qǜ', correct: 'qù', options: ['qù', 'qǜ', 'qǔ'], rule: 'q 遇到 ü，也要把两点藏起来。' },
  { id: 'yu-leading', itemId: 'yu2', wrong: 'ǘ', correct: 'yú', options: ['yú', 'ǘ', 'yǔ'], rule: 'ü 自己开头时，请 y 站在前面。' },
  { id: 'yi-leading', itemId: 'yi1', wrong: 'ī', correct: 'yī', options: ['yī', 'ī', 'yí'], rule: 'i 自己开头时，请 y 站在前面。' },
  { id: 'wu-leading', itemId: 'wu1', wrong: 'ū', correct: 'wū', options: ['wū', 'ū', 'wú'], rule: 'u 自己开头时，请 w 站在前面。' },
  { id: 'yun-umlaut', itemId: 'yun2', wrong: 'yǘn', correct: 'yún', options: ['yún', 'yǘn', 'yǔn'], rule: 'ün 前面有 y 时，两点要藏起来。' },
  { id: 'hao-mark', itemId: 'hao3', wrong: 'háo', correct: 'hǎo', options: ['hǎo', 'háo', 'haǒ'], rule: '有 a 先找 a，三声帽戴在 a 上。' },
  { id: 'xiao-mark', itemId: 'xiao3', wrong: 'xiáo', correct: 'xiǎo', options: ['xiǎo', 'xiáo', 'xiaǒ'], rule: '有 a 先找 a，声调标在 a 上。' },
  { id: 'niao-mark', itemId: 'niao3', wrong: 'níao', correct: 'niǎo', options: ['niǎo', 'níao', 'niaǒ'], rule: 'iao 里有 a，声调标在 a 上。' },
  { id: 'shui-mark', itemId: 'shui3', wrong: 'shúi', correct: 'shuǐ', options: ['shuǐ', 'shúi', 'shūi'], rule: 'ui 在一起，声调标在后面的 i 上。' },
  { id: 'qiao-mark', itemId: 'qiao2', wrong: 'qiǎo', correct: 'qiáo', options: ['qiáo', 'qiǎo', 'qiaó'], rule: 'iao 里有 a，声调标在 a 上。' },
  { id: 'bao-mark', itemId: 'bao1', wrong: 'baō', correct: 'bāo', options: ['bāo', 'baō', 'báo'], rule: 'ao 里有 a，声调标在 a 上。' },
  { id: 'bai-mark', itemId: 'bai2', wrong: 'baǐ', correct: 'bái', options: ['bái', 'baǐ', 'bāi'], rule: 'ai 里有 a，声调标在 a 上。' },
  { id: 'feng-mark', itemId: 'feng1', wrong: 'féng', correct: 'fēng', options: ['fēng', 'féng', 'fěng'], rule: '一声平平，横线标在 e 上。' },
  { id: 'neutral-ma', itemId: 'ma0', wrong: 'mā', correct: 'ma', options: ['ma', 'mā', 'má'], rule: '轻声不戴声调帽，读得又轻又短。' },
  { id: 'er-mark', itemId: 'er2', wrong: 'ěr', correct: 'ér', options: ['ér', 'ěr', 'ēr'], rule: '二声向上扬，声调标在 e 上。' },
])

const BASE_WORD_ITEMS = Object.freeze([
  { id: 'wind-bell', word: '风铃', image: '/assets/words/bell.webp', syllables: [{ hanzi: '风', itemId: 'feng1' }, { hanzi: '铃', itemId: 'ling2' }] },
  { id: 'little-bridge', word: '小桥', image: '/assets/words/bridge.webp', syllables: [{ hanzi: '小', itemId: 'xiao3' }, { hanzi: '桥', itemId: 'qiao2' }] },
  { id: 'little-bird', word: '小鸟', image: '/assets/words/bird.webp', syllables: [{ hanzi: '小', itemId: 'xiao3' }, { hanzi: '鸟', itemId: 'niao3' }] },
  { id: 'white-cloud', word: '白云', image: '/assets/words/cloud.webp', syllables: [{ hanzi: '白', itemId: 'bai2' }, { hanzi: '云', itemId: 'yun2' }] },
  { id: 'moon-light', word: '月亮', image: '/assets/words/moon.webp', syllables: [{ hanzi: '月', itemId: 'yue4' }, { hanzi: '亮', itemId: 'liang4' }] },
])

export const WORD_ITEMS = Object.freeze([...BASE_WORD_ITEMS, ...EXPANDED_WORD_ITEMS].map(withContextImage))

export const WORD_BY_ID = Object.freeze(Object.fromEntries(WORD_ITEMS.map((entry) => [entry.id, entry])))

export const SENTENCE_ITEMS = EXPANDED_SENTENCE_ITEMS
export const SENTENCE_BY_ID = Object.freeze(Object.fromEntries(SENTENCE_ITEMS.map((entry) => [entry.id, entry])))

export const MOUTH_SHAPES = Object.freeze([
  { id: 'mouth-open', name: '大开口', cue: '嘴巴自然张大', finals: ['a', 'ai', 'ao', 'an', 'ang'] },
  { id: 'mouth-round', name: '圆圆口', cue: '嘴唇收成圆形', finals: ['o', 'ou', 'ong', 'u', 'uo'] },
  { id: 'mouth-smile', name: '扁扁口', cue: '嘴角向两边展开', finals: ['e', 'ei', 'en', 'eng', 'i', 'ie'] },
  { id: 'mouth-small-round', name: '小圆口', cue: '嘴唇向前，圆口更小', finals: ['ü', 'üe', 'üan', 'ün'] },
  { id: 'mouth-nose-front', name: '前鼻音', cue: '舌尖靠前，声音从鼻腔出去', finals: ['in', 'ian', 'uan', 'un'] },
  { id: 'mouth-nose-back', name: '后鼻音', cue: '舌根靠后，鼻音更深', finals: ['ing', 'iang', 'uang', 'ong'] },
].map(Object.freeze))

export const MOUTH_SHAPE_BY_ID = Object.freeze(Object.fromEntries(MOUTH_SHAPES.map((entry) => [entry.id, entry])))

export const SORT_CASES = Object.freeze([
  { id: 'sort-bp', prompt: '把 b 和 p 的声音送回两间小屋', categories: [{ id: 'b', label: 'b', itemIds: ['ba1', 'ba2', 'bao1'] }, { id: 'p', label: 'p', itemIds: ['pa1', 'pa2', 'pa4'] }] },
  { id: 'sort-dt', prompt: '分清 d 和 t 的起音', categories: [{ id: 'd', label: 'd', itemIds: ['da4', 'deng1', 'dian4'] }, { id: 't', label: 't', itemIds: ['ta4', 'tian1', 'tu4'] }] },
  { id: 'sort-nl', prompt: '把 n 和 l 放回正确的声门', categories: [{ id: 'n', label: 'n', itemIds: ['ni3', 'niu2', 'nai3'] }, { id: 'l', label: 'l', itemIds: ['li3', 'liu2', 'lan2'] }] },
  { id: 'sort-tone', prompt: '把平声和落声分开', categories: [{ id: 'tone-1', label: '一声', itemIds: ['ba1', 'ma1', 'feng1'] }, { id: 'tone-4', label: '四声', itemIds: ['da4', 'ri4', 'gui4'] }] },
  { id: 'sort-whole', prompt: '把整体认读和可拼音节分开', categories: [{ id: 'whole', label: '整体认读', itemIds: ['yi1', 'wu1', 'yu2'] }, { id: 'parts', label: '声韵拼合', itemIds: ['ba1', 'liu2', 'qiao2'] }] },
].map((entry) => Object.freeze({ ...entry, categories: Object.freeze(entry.categories.map((category) => Object.freeze({ ...category, itemIds: Object.freeze(category.itemIds) }))) })))

export const SORT_CASE_BY_ID = Object.freeze(Object.fromEntries(SORT_CASES.map((entry) => [entry.id, entry])))
