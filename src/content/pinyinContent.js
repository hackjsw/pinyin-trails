const GENERIC_IMAGE = '/assets/words/sound-stones.webp'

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

export const PINYIN_ITEMS = Object.freeze([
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

export const PINYIN_BY_ID = Object.freeze(Object.fromEntries(PINYIN_ITEMS.map((entry) => [entry.id, entry])))

export const SPELLING_CASES = Object.freeze([
  { id: 'j-umlaut', itemId: 'ju3', wrong: 'jǚ', correct: 'jǔ', options: ['jǔ', 'jǚ', 'jū'], rule: 'j、q、x 遇到 ü，写的时候两点要藏起来。' },
  { id: 'iu-mark', itemId: 'liu2', wrong: 'líu', correct: 'liú', options: ['liú', 'líu', 'liù'], rule: 'i 和 u 在一起，声调标在后一个字母上。' },
  { id: 'ui-mark', itemId: 'gui4', wrong: 'gùi', correct: 'guì', options: ['guì', 'gùi', 'guī'], rule: 'u 和 i 在一起，声调标在后一个字母上。' },
  { id: 'x-umlaut', itemId: 'xue2', wrong: 'xüé', correct: 'xué', options: ['xué', 'xüé', 'xuě'], rule: 'x 后面的 ü 也要把两点藏起来。' },
  { id: 'y-umlaut', itemId: 'yue4', wrong: 'yüè', correct: 'yuè', options: ['yuè', 'yüè', 'yúe'], rule: 'ü 自己开头时请 y 来带路，两点也藏起来。' },
])

export const WORD_ITEMS = Object.freeze([
  { id: 'wind-bell', word: '风铃', image: '/assets/words/bell.webp', syllables: [{ hanzi: '风', itemId: 'feng1' }, { hanzi: '铃', itemId: 'ling2' }] },
  { id: 'little-bridge', word: '小桥', image: '/assets/words/bridge.webp', syllables: [{ hanzi: '小', itemId: 'xiao3' }, { hanzi: '桥', itemId: 'qiao2' }] },
  { id: 'little-bird', word: '小鸟', image: '/assets/words/bird.webp', syllables: [{ hanzi: '小', itemId: 'xiao3' }, { hanzi: '鸟', itemId: 'niao3' }] },
  { id: 'white-cloud', word: '白云', image: '/assets/words/cloud.webp', syllables: [{ hanzi: '白', itemId: 'bai2' }, { hanzi: '云', itemId: 'yun2' }] },
  { id: 'moon-light', word: '月亮', image: '/assets/words/moon.webp', syllables: [{ hanzi: '月', itemId: 'yue4' }, { hanzi: '亮', itemId: 'liang4' }] },
])

export const WORD_BY_ID = Object.freeze(Object.fromEntries(WORD_ITEMS.map((entry) => [entry.id, entry])))
