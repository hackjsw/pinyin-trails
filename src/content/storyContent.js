import { REGIONS } from './sceneContent.js'

export const COMPANIONS = Object.freeze([
  Object.freeze({ id: 'yinya', regionId: 'wind-chime-valley', name: '音芽', title: '小音灵', guideImage: '/assets/characters/yinya-guide.webp', listenImage: '/assets/characters/yinya-listen.webp', abilityId: 'ordered-cue', skillName: '清风涤雾', skillDesc: '拨散干扰项并高亮正确方向，还送出一次连击护盾。', effect: '答错后，用听、看、点的顺序再提示一次。' }),
  Object.freeze({ id: 'lianlian', regionId: 'flow-rhyme-marsh', name: '涟涟', title: '水纹灵', guideImage: '/assets/characters/lianlian-guide.webp', listenImage: '/assets/characters/lianlian-listen.webp', abilityId: 'final-shape', skillName: '水纹显影', skillDesc: '震开混淆水纹并标出韵母口型线索，保护当前连击。', effect: '答错后，用水纹口型提示韵母的变化。' }),
  Object.freeze({ id: 'lingdou', regionId: 'four-tone-city', name: '铃豆', title: '钟光灵', guideImage: '/assets/characters/lingdou-guide.webp', listenImage: '/assets/characters/lingdou-listen.webp', abilityId: 'tone-contour', skillName: '金铃引风', skillDesc: '点亮正确声调风道或标调位置，送出一次连击护盾。', effect: '答错后，用钟光手势画出声调高低。' }),
  Object.freeze({ id: 'qiaoqiao', regionId: 'pinyin-workshop', name: '巧巧', title: '机关灵', guideImage: '/assets/characters/qiaoqiao-guide.webp', listenImage: '/assets/characters/qiaoqiao-listen.webp', abilityId: 'remove-part', skillName: '巧械锁槽', skillDesc: '自动校准一处机关零件或移除错误项，保护连击不断。', effect: '拼合答错后，帮忙取下一枚不合适的零件。' }),
  Object.freeze({ id: 'xingdian', regionId: 'star-language-terrace', name: '星点', title: '星光灵', guideImage: '/assets/characters/xingdian-guide.webp', listenImage: '/assets/characters/xingdian-listen.webp', abilityId: 'chunk-replay', skillName: '星芒护拍', skillDesc: '标出准确节拍并减半干扰词块，替你守住当前连击。', effect: '答错后，把词语或短句放慢并分段重播。' }),
])

export const COMPANION_BY_ID = Object.freeze(Object.fromEntries(COMPANIONS.map((entry) => [entry.id, entry])))
export const COMPANION = COMPANIONS[0]

function memory(id, companionId, unlockAt, title, text) {
  return Object.freeze({ id, companionId, regionId: COMPANION_BY_ID[companionId].regionId, unlockAt, title, text })
}

export const COMPANION_MEMORIES = Object.freeze([
  memory('first-ring', 'yinya', 2, '主铃最后的一声', '音芽想起，自己不是从风里来的。它是主铃失声前，努力送出的最后一声“叮”。'),
  memory('leaf-ear', 'yinya', 4, '会接住声音的叶子', '音芽耳边的绿叶，原来是主铃送给胆小声音的礼物。没说清也没关系，叶子会把声音轻轻接住。'),
  memory('home-wind', 'yinya', 6, '风要回家', '音芽终于记起主铃的歌：清清的风，越过山和水，听见自己的名字，就能回家。'),
  memory('first-ripple', 'lianlian', 2, '第一圈会说话的水纹', '涟涟记起自己醒在一滴韵脚里。每当有人把声音说完整，水面就会替那句话多画一圈光。'),
  memory('shell-promise', 'lianlian', 4, '贝壳里的约定', '小时候的涟涟曾把一个没说完的韵母藏进贝壳，并答应等它准备好，再陪它慢慢游回心湖。'),
  memory('lake-name', 'lianlian', 6, '心湖叫出的名字', '七条水路重新相遇时，心湖第一次叫出涟涟的名字。原来它一直是替散乱声音寻找归路的水纹。'),
  memory('small-bell-step', 'lingdou', 2, '钟路上的第一步', '铃豆曾害怕高处的钟路，只敢走平平的一声。后来它发现每一种高低，都有属于自己的勇敢姿势。'),
  memory('turning-light', 'lingdou', 4, '会转弯的钟光', '铃豆记起第三声不是跌倒，而是先弯下身再跳起来。那道转弯的光，曾把迷路的小钟全托回屋檐。'),
  memory('five-tone-song', 'lingdou', 6, '轻声也在合唱里', '四声城最后的合唱里，铃豆听见一声很轻的回应。它终于明白，声音不必都很响，轻轻唱也不会被忘记。'),
  memory('backward-gear', 'qiaoqiao', 2, '倒着转的小齿轮', '巧巧刚醒来时总把齿轮装反。老师傅没有催它，只留下一把小钳子，让它学会先听清再动手。'),
  memory('two-dots', 'qiaoqiao', 4, '小ü藏起的两点', '巧巧曾以为小ü丢了两颗螺丝，找遍整座工坊。后来才知道，两点只是遇见伙伴时悄悄藏好了。'),
  memory('master-key', 'qiaoqiao', 6, '不追求最快的钥匙', '合音总机送给巧巧一把慢钥匙。它只有在每个零件都站对位置时才会转动，却能打开最牢靠的声音门。'),
  memory('fallen-star-word', 'xingdian', 2, '掉下来的第一个词', '星点原本只是月光里的一枚停顿。它接住两个相邻音节时，第一次看见零散声音长成了一个完整词语。'),
  memory('sentence-path', 'xingdian', 4, '星星排成的小路', '星点曾把一句话的前后顺序弄乱。朋友们逐段重播给它听，散开的星星终于排成一条能走回家的路。'),
  memory('moon-answer', 'xingdian', 6, '月亮听见了回答', '当五段声谱靠近听月台，星点听见月亮轻轻回应。它一直守着的不是终点，而是让所有词句抵达天空的最后一盏灯。'),
])

const WIND_STORY_NODES = Object.freeze([
  {
    sceneId: 'echo-gate',
    eyebrow: '第一章 · 失声的清晨',
    lines: [
      { speaker: '阿岚', text: '今天傍晚，风铃谷要举行七铃节。可太阳刚照进山口，一阵灰白的静风就卷走了铃声和颜色。' },
      { speaker: '音芽', text: '叮……我从主铃里掉下来，却想不起自己的名字。你看，我胸口的七点光全暗了。' },
      { speaker: '阿岚', text: '主铃不响，晚归的风就找不到家。我们要在太阳落山前，找回七枚声光。' },
      { speaker: '音芽', text: '回声门里藏着第一枚。你愿意和我一起，把真正的声音找出来吗？' },
    ],
    choice: {
      prompt: '回声门被灰雾挡住了，先用什么办法叫醒它？',
      options: [
        {
          id: 'listen',
          label: '贴近门缝听一听',
          echo: '你听见灰雾里藏着一轻一重的两股气流。',
          payoff: '因为你先安静听，回声门送给音芽一片会替伙伴听路的铜叶。',
        },
        {
          id: 'call',
          label: '向山谷喊一声',
          echo: '你的声音撞开灰雾，门上亮起第一道金色声纹。',
          payoff: '因为你先勇敢呼喊，回声门把你的声音记成了山谷的第一声号角。',
        },
      ],
    },
    missions: [
      { title: '真假回声', text: '门缝里跳出三团假回声。先听词语，抓住最先响起的声音。' },
      { title: '接回风尾', text: '门锁只剩半截声音。找到后面的韵母，把它送回门环。' },
      { title: '领飞纸鸢', text: '第一枚声光挂在高低不同的风路上。听清声调，替纸鸢选路。' },
    ],
    interludes: [
      { title: '门缝亮了', text: '第一道真声落进音芽胸前，最小的光点轻轻闪了一下。' },
      { title: '门里传来半句歌', text: '金色门环响起“清清的风，回到铃中”。这像是主铃忘掉的歌。' },
    ],
    synthesis: {
      title: '叫醒第一枚声光',
      beats: [
        '把找到的起音送进左边门环，点亮第一道金纹。',
        '让韵母顺着水纹接上后半段，门锁就会转动。',
        '听清声音的高低，把完整回声送到门心。',
      ],
      success: '回声门清脆一响，第一枚声光跳进了音芽胸口。',
    },
    outro: '第一枚声光照亮了山路。芦苇水岸却传来慌张的呼救声，第二枚声光正顺水漂走。',
  },
  {
    sceneId: 'reed-bank',
    eyebrow: '第二章 · 漂走的芦哨',
    lines: [
      { speaker: '阿岚', text: '芦苇水岸的灯船全在打转。芦哨一会儿喊“这边”，一会儿又像在喊“那边”。' },
      { speaker: '音芽', text: '第二枚声光被水草缠住了。它每挣一下，水里的声音就混在一起。' },
      { speaker: '阿岚', text: '再往前就是落水湾。我们得先让芦哨说清方向，再把灯船送回岸边。' },
      { speaker: '音芽', text: '我听见声光在唱歌的下一句。很轻很轻，可它一定在等我们。' },
    ],
    choice: {
      prompt: '水岸分成两条路，从哪里追上第二枚声光？',
      options: [
        {
          id: 'reeds',
          label: '顺着芦叶的声音',
          echo: '芦叶一片片抬起，替你指出舌尖要去的方向。',
          payoff: '你走过的芦叶排成一支小哨队，后来一直替迷路的灯船报方向。',
        },
        {
          id: 'water',
          label: '顺着水纹的声音',
          echo: '水纹把轻重不同的声音分开，露出一条发亮的浅滩。',
          payoff: '你找到的浅滩变成一条银色水路，夜里也能把小灯船送回家。',
        },
      ],
    },
    missions: [
      { title: '拼好芦叶小舟', text: '小舟散成了声母、韵母和声调。把三块声音装回正确位置。' },
      { title: '听见水下石', text: '水底的石头会发出不同声音。听清楚，踩对石头追上声光。' },
      { title: '找到发光灯船', text: '芦苇间藏着许多小物件。看清拼音，找到它真正指向的画面。' },
    ],
    interludes: [
      { title: '第一艘灯船靠岸', text: '灯船上的孩子向你挥手，音芽胸前的光点也亮得更稳了。' },
      { title: '水面接上第二句歌', text: '芦哨唱出“轻轻的浪，托住回家的风”。歌声正指向轻语桥。' },
    ],
    synthesis: {
      title: '捞起第二枚声光',
      beats: [
        '先把散开的声音装成一只结实的小舟。',
        '再听水下石，让小舟沿正确的声音前进。',
        '最后从芦苇画面里找到声光藏身的灯船。',
      ],
      success: '水草松开了，第二枚声光跃出水面，照亮整片芦苇。',
    },
    outro: '两枚声光合在一起，投出一座摇晃的桥影。桥底有三股风在争吵，也藏着主铃失声的第一条线索。',
  },
  {
    sceneId: 'whisper-bridge',
    eyebrow: '第三章 · 桥下的风争吵',
    lines: [
      { speaker: '音芽', text: '轻语桥一直在发抖。三股风都说自己找到了正确的路，谁也不肯先停下来听。' },
      { speaker: '阿岚', text: '桥板上的词语被震乱了，桥下还结着一团灰云。第三枚声光就在云结中心。' },
      { speaker: '音芽', text: '奇怪，灰云里没有陌生人的脚印，只有一段从心铃顶一路落下来的银线。' },
      { speaker: '阿岚', text: '也许声音不是被谁偷走的。先修好桥，我们就能顺着银线继续查下去。' },
    ],
    choice: {
      prompt: '三股风把桥堵住了，先从哪里解开？',
      options: [
        {
          id: 'near',
          label: '先安静近处的风',
          echo: '近处的风慢下来，露出一块写错拼音的金色桥板。',
          payoff: '你教会近风先听伙伴说完，它后来成了桥边最耐心的守路风。',
        },
        {
          id: 'under',
          label: '先听桥底的风',
          echo: '桥底回声送来一片完整声纹，正好补上断开的桥板。',
          payoff: '你从桥底救出的回声留在桥洞里，遇到迷路的人就会轻轻回答。',
        },
      ],
    },
    missions: [
      { title: '修正歪掉的桥牌', text: '桥牌上的拼音被风吹错了。找到正确写法，让桥板重新扣紧。' },
      { title: '排好过桥口令', text: '通行口令被拆成几段。看图，按读音顺序把词语排完整。' },
      { title: '分开三股起音', text: '三股风的开头很像。先听词语，再找出真正带路的声母。' },
    ],
    interludes: [
      { title: '桥不再发抖', text: '第一排桥板稳稳落下，三股风终于听见了彼此。' },
      { title: '银线露出方向', text: '桥底云结松开，银线一路伸向云铃关。线的另一头，竟然连着主铃。' },
    ],
    synthesis: {
      title: '解开桥底云结',
      beats: [
        '修正云结外圈歪掉的声音记号，让银线继续发亮。',
        '把散开的口令排成能过桥的完整词语。',
        '认出最后一股起音，让三股风各回自己的路。',
      ],
      success: '云结散成细雨，第三枚声光沿着银线飞进音芽胸口。',
    },
    outro: '第三枚声光带来一个意外答案：静风不是从山外来的，它是从主铃心里漏出来的。云铃关正在替主铃藏住什么。',
  },
  {
    sceneId: 'cloud-bell-pass',
    eyebrow: '第四章 · 藏起两点的云',
    lines: [
      { speaker: '阿岚', text: '云铃关的云全打成了结。路过的小云铃被困在里面，连自己的名字都叫不清。' },
      { speaker: '音芽', text: '我听见小ü在云里。它见到 j、q、x 会藏起两点，可它并没有消失。' },
      { speaker: '阿岚', text: '银线穿过每一个云结。主铃像是把容易弄错的声音全藏了起来。' },
      { speaker: '音芽', text: '我还听见一句很小的“别催我”。主铃也许不是生气，它是在害怕。' },
    ],
    choice: {
      prompt: '最大的云结挡住了路，让音芽怎样提醒小ü？',
      options: [
        {
          id: 'mouth',
          label: '做一个圆圆的口型',
          echo: '音芽照着你做圆口型，云里的小ü马上回应了一声。',
          payoff: '音芽把圆口型记进绿叶耳朵，以后遇见紧张的小声音，它都会先慢慢示范。',
        },
        {
          id: 'ribbon',
          label: '用蓝丝带画出小ü',
          echo: '蓝丝带绕过云结，留下一个清楚又完整的小ü形状。',
          payoff: '蓝丝带留在云铃关，变成一条不会迷路的声音路标。',
        },
      ],
    },
    missions: [
      { title: '接住云铃的韵尾', text: '云铃只叫出了前半段。找到后面的韵母，把名字完整送回去。' },
      { title: '沿声调穿过云层', text: '四条云路高低不同。听清声音，让纸鸢带着银线飞过去。' },
      { title: '拼回藏点的音节', text: '小ü把两点藏起来了。选对声母、韵母和声调，解开最后的云结。' },
    ],
    interludes: [
      { title: '一串小云铃获救', text: '它们围着音芽转了一圈，第四个光点映出温柔的蓝色。' },
      { title: '云里掉下一页旧谱', text: '旧谱上写着“说慢一点，也能唱成歌”。这是主铃留给自己的话。' },
    ],
    synthesis: {
      title: '放出第四枚声光',
      beats: [
        '先替被困的小云铃接回名字后半段，让它敢于回应。',
        '再沿正确的高低路线，把旧谱送进云心。',
        '最后拼好藏起两点的音节，让云结放心松开。',
      ],
      success: '所有云结一起松开，第四枚声光化成蓝雨落进音芽胸前。',
    },
    outro: '第四枚声光让音芽想起一件事：主铃总怕自己唱错，越着急越听不清。要找回它的勇气，必须先修好四声台。',
  },
  {
    sceneId: 'tone-terrace',
    eyebrow: '第五章 · 走平的四条风路',
    lines: [
      { speaker: '阿岚', text: '太阳已经越过半山。四声台的四条风路却全挤成了平线，七铃节的灯一盏也点不亮。' },
      { speaker: '音芽', text: '有的声音平平走，有的向上爬，有的先低后高，还有的从高处落下。它们不该被挤在一起。' },
      { speaker: '阿岚', text: '第五枚声光化成一只纸鸢，在错乱的风路上来回寻找自己的曲线。' },
      { speaker: '音芽', text: '让我跟它一起飞。你来听，我们把每一种高低都送回自己的天空。' },
    ],
    choice: {
      prompt: '纸鸢被两条风路同时拉住，先稳住哪一条？',
      options: [
        {
          id: 'steady',
          label: '平平的第一声',
          echo: '第一条风路像长长的桥，稳稳托住纸鸢的一边。',
          payoff: '你修好的平风路化成一束长光，七铃节第一盏灯终于亮了。',
        },
        {
          id: 'turn',
          label: '会转弯的第三声',
          echo: '第三条风路先低后高，把快要落下的纸鸢重新托起。',
          payoff: '你修好的转弯风路教会小纸鸢：掉低一点，也能重新飞起来。',
        },
      ],
    },
    missions: [
      { title: '听回四条风路', text: '闭眼听一听，再点中和声音一样高低的拼音石。' },
      { title: '找回散落的风标', text: '声调风标藏进了画面。看清拼音，找到它对应的物件。' },
      { title: '修好旧声调谱', text: '旧谱上的声调记号站错了地方。选出正确写法，让旋律继续。' },
    ],
    interludes: [
      { title: '纸鸢飞过第一座屋檐', text: '一排节灯跟着亮起，山谷里的人抬头看见了回家的方向。' },
      { title: '音芽听见自己的来处', text: '四条风路合成清脆一响。音芽想起，自己正是主铃失声前送出的最后一声。' },
    ],
    synthesis: {
      title: '把四声谱送回天空',
      beats: [
        '先听出纸鸢脚下真正的声音路线，稳稳托住它。',
        '再从画面中找到承接这段旋律的风标。',
        '最后修好声调记号，让四条风路一起唱响。',
      ],
      success: '纸鸢展开金色长尾，第五枚声光沿着四条风路同时亮起。',
    },
    outro: '第五枚声光告诉音芽，它不是残缺的碎片，而是主铃留给山谷的一点勇气。合音坊能把这份勇气做成打开铃心的钥匙。',
  },
  {
    sceneId: 'wind-workshop',
    eyebrow: '第六章 · 只差名字的钥匙',
    lines: [
      { speaker: '音芽', text: '合音坊的齿轮还在转，可所有声音零件都装反了。它们拼得越快，发出的声音越奇怪。' },
      { speaker: '阿岚', text: '前五枚声光可以熔成回声钥匙。只有把词语、起音和高低按顺序装好，钥匙才认得心铃顶。' },
      { speaker: '音芽', text: '可是钥匙中央还空着一个名字。我怕那正是我一直想不起来的部分。' },
      { speaker: '阿岚', text: '名字不是别人替你猜出来的。我们把路走完，答案会从你自己的声音里出现。' },
    ],
    choice: {
      prompt: '合音坊同时亮起两张修理图，先检查哪一张？',
      options: [
        {
          id: 'parts',
          label: '检查声韵零件图',
          echo: '你找到一枚倒着转的韵母齿轮，第一组零件终于咬合。',
          payoff: '你整理的零件图挂在合音坊门口，后来每个学徒都知道要先听清再动手。',
        },
        {
          id: 'marks',
          label: '检查声调记号图',
          echo: '你发现声调记号站错了位置，旋转的钥匙慢慢稳下来。',
          payoff: '你修好的记号图被印在金钥匙上，提醒大家声音的高低也有自己的位置。',
        },
      ],
    },
    missions: [
      { title: '排好钥匙口令', text: '把散开的音节按读音顺序排好，叫醒合音坊的第一排齿轮。' },
      { title: '找到启动起音', text: '齿轮会模仿许多开头。先听词语，选出真正能启动机关的声母。' },
      { title: '让金钥匙转对方向', text: '钥匙要沿正确的高低路线旋转。听清声调，再替它选路。' },
    ],
    interludes: [
      { title: '半把金钥匙成形', text: '五枚声光围成钥匙齿，音芽胸前只剩最后两个暗点。' },
      { title: '钥匙唱出完整的歌', text: '“清清的风，越过山和水，听见自己的名字，就能回家。”音芽终于全想起来了。' },
    ],
    synthesis: {
      title: '锻成回声钥匙',
      beats: [
        '先把钥匙口令排成完整的词语，叫醒沉睡的齿轮。',
        '再找出启动机关的第一个声音，让炉火重新亮起。',
        '最后沿正确声调转动钥匙，把勇气封进钥匙心。',
      ],
      success: '合音坊响起六声清脆回音，第六枚声光凝成了完整的回声钥匙。',
    },
    outro: '第六枚声光点亮通往心铃顶的石阶。音芽已经知道自己的来处，却还要亲口告诉主铃：说错并不可怕，愿意再听一次就能继续。',
  },
  {
    sceneId: 'heart-bell-peak',
    eyebrow: '终章 · 让风听见自己的名字',
    lines: [
      { speaker: '阿岚', text: '心铃顶没有怪物，只有一口紧紧闭着的主铃。静风正从它的缝隙里一圈圈落向山谷。' },
      { speaker: '音芽', text: '我想起来了。七铃节前，大家都催主铃唱得快一点。它越怕唱错，越听不见自己的声音。' },
      { speaker: '阿岚', text: '它把拿不准的声音藏进七个地方，也把最后一点勇气送成了你。' },
      { speaker: '音芽', text: '我不是来替它唱得完美。我想告诉它，我们会慢慢听，也会陪它再试一次。' },
    ],
    choice: {
      prompt: '主铃躲在静风里，把哪句话先送进铃心？',
      options: [
        {
          id: 'together',
          label: '每个声音都有伙伴',
          echo: '六枚声光彼此牵起手，主铃第一次从缝隙里望向大家。',
          payoff: '主铃记住了你的话。以后谁的声音发抖，山谷里都会有另一声温柔回应。',
        },
        {
          id: 'clear',
          label: '慢慢听，就会清楚',
          echo: '静风慢下来，主铃终于听见自己心里那声很小的“叮”。',
          payoff: '主铃记住了你的节奏。以后七铃节不会催任何声音，大家都会等它慢慢说完。',
        },
      ],
    },
    missions: [
      { title: '拼出开铃音节', text: '把声母、韵母和声调装进钥匙，打开主铃外面的第一层锁。' },
      { title: '接回主铃的后半声', text: '主铃只敢发出一半声音。找到韵母，陪它把后半段说完整。' },
      { title: '唱出回家的词语', text: '最后一句歌散成了几段。按读音顺序排好，让回家的风听见。' },
    ],
    interludes: [
      { title: '主铃打开第一道缝', text: '静风里透出一线金光，音芽飞到铃前，没有催它，只安静等着。' },
      { title: '七枚声光重新相认', text: '一路找回的声音围成完整声纹，主铃终于认出音芽就是自己送出的勇气。' },
    ],
    synthesis: {
      title: '让风铃谷重新鸣响',
      beats: [
        '把开铃音节稳稳装进回声钥匙，打开主铃外锁。',
        '替主铃接回那一半不敢说完的声音。',
        '排好最后一句回家歌，和音芽一起叫出完整名字。',
      ],
      success: '音芽和主铃同时响起，七枚声光从铃心飞向整座山谷。',
    },
    outro: '静风化成彩色清风，七铃节的灯一盏盏亮起。主铃第一次不怕停顿，慢慢唱完了回家的歌；音芽也在歌声里听见了自己的完整名字。',
  },
])

const REGION_STORY_META = Object.freeze({
  'flow-rhyme-marsh': {
    companion: '涟涟',
    mystery: '流韵泽的水路把韵脚冲散了，月光声谱的第二段沉在心湖下面。',
    signal: '一串会转弯的水纹',
    action: '把散开的韵脚送回水路',
    finale: '让流韵心湖重新汇流',
    scorePart: '会流动的韵脚谱',
    finalReveal: '心湖托起第二段月光声谱，谱边却刻着四条高低不同的钟路。涟涟说，下一段答案正在四声城等我们。',
  },
  'four-tone-city': {
    companion: '铃豆',
    mystery: '四声城的钟路全挤成一条平线，月光声谱听不出声音的高低。',
    signal: '四道忽高忽低的钟光',
    action: '把声音的高低送回钟路',
    finale: '让四声城重新唱响',
    scorePart: '能看见高低的声调谱',
    finalReveal: '王庭大钟唱回四声和轻声，第三段月光声谱落进音芽手中。谱轴里滚出一枚倒转齿轮，指向停摆的拼音工坊。',
  },
  'pinyin-workshop': {
    companion: '巧巧',
    mystery: '拼音工坊的机关把声韵零件装错了，月光声谱的连接处不断松开。',
    signal: '一枚转反方向的金色齿轮',
    action: '把合法的声音零件装回机关',
    finale: '启动拼音工坊的合音总机',
    scorePart: '把声韵接牢的拼合谱',
    finalReveal: '合音总机稳稳转动，第四段声谱从齿轮中心展开。最后一页只有零散星点，必须到星语台把它们连成词语和短句。',
  },
  'star-language-terrace': {
    companion: '星点',
    mystery: '星语台只剩零散词语，月亮听不见一整句话，也无法读完最后一段声谱。',
    signal: '一束被切成许多小段的月光',
    action: '让音节重新长成词语和短句',
    finale: '在听月台合成完整月光声谱',
    scorePart: '让词句抵达月亮的星语谱',
    finalReveal: '五段声谱在听月台合成一条完整月光。月亮终于听见孩子、伙伴和整片声韵山海说出的每一句话。',
  },
})

const REGION_CHAPTER_BEATS = Object.freeze({
  'flow-rhyme-marsh': Object.freeze([
    Object.freeze({ arrival: '清音泉像一面忘记呼吸的镜子，泉边六朵口型花全合着花瓣。', conflict: '泉眼把 a、o、e 的水珠吞回石缝，任何声音到了这里都只剩模糊的开头。', clue: '音芽把风铃谷的第一段声谱贴近水面，谱角立刻浮出六个会开合的小圆圈。', signal: '滴答水声', guide: '口型花', turn: '第一朵口型花张开后，泉底出现一条通往双韵湾的银色水路。' }),
    Object.freeze({ arrival: '双韵湾的两股潮水迎面相撞，装着复韵母的贝壳被抛得到处都是。', conflict: '一股潮只肯唱前面的元音，另一股只肯唱后面的元音，谁也听不见完整滑音。', clue: '涟涟发现每只双声贝壳都有两道颜色，只有让口型顺着颜色滑动，贝壳才会合拢。', signal: '双层潮声', guide: '彩边贝壳', turn: '两股潮水第一次并肩转弯，露出了被沙洲挡住的滑音渠入口。' }),
    Object.freeze({ arrival: '滑音渠里的小船忽快忽慢，船桨每划一下，声音就从一个元音滑到另一个元音。', conflict: '灰色水草把滑动过程剪成两截，小船只听见起点，看不见声音最后停在哪里。', clue: '音芽在旧船桨上找到一行浅字：复韵母不是两声，它是一口气走完的一条路。', signal: '船桨滑音', guide: '蓝色水痕', turn: '完整滑音推动短桨，前方浅滩升起一座写着前鼻渡的小码头。' }),
    Object.freeze({ arrival: '前鼻渡挤满等船的小音节，可渡船总在靠岸前被一阵轻风推回水心。', conflict: '船夫听不清声音最后落在 n 还是别处，载着 an、en、in、un 的船票全混在一起。', clue: '涟涟让一片芦叶停在舌尖前方，声音碰到叶尖时，正确船票就亮起细细金边。', signal: '叶尖鼻音', guide: '发光船票', turn: '最后一张前鼻船票归位，渡船把大家送到水更深、回声更长的后鼻洲。' }),
    Object.freeze({ arrival: '后鼻洲上飘着一层低雾，每次深处传来鼻音，岸边的水鼓就跟着震动。', conflict: '灰雾把前鼻与后鼻的回声叠在一起，ang、eng、ing、ong 找不到各自的水鼓。', clue: '音芽把耳朵贴近鼓面，发现后鼻音会把更深的一圈水纹送到芦苇根后面。', signal: '深水鼓声', guide: '远处水纹', turn: '四面后鼻水鼓依次亮起，雾中露出一枚会卷浪的小海螺。' }),
    Object.freeze({ arrival: '儿韵汀只有一小片沙岸，卷浪海螺却把所有经过的声音都绕成圆圈。', conflict: '特别的 er 找不到同伴，担心自己不属于任何韵母水路，躲进海螺最深处。', clue: '涟涟听见海螺反复说：特别不等于孤单，独自一条水路也能抵达心湖。', signal: '卷浪回声', guide: '海螺银光', turn: 'er 勇敢回应后，卷浪化成一支箭头，直指七条水路汇合的流韵心湖。' }),
    Object.freeze({ arrival: '流韵心湖中央有七座空泉眼，前六站找回的水光围着湖心转，却始终不能汇合。', conflict: '沉在湖底的第二段声谱被水结缠住，只要一个韵脚走错，整座湖就重新分成七条支流。', clue: '音芽与涟涟发现水结并不是锁，而是一段等待所有口型、滑音和鼻音共同唱完的旋律。', signal: '七路合声', guide: '湖心月影', turn: '最后一个韵脚归流时，整座流韵泽像一枚巨大的水铃，向月亮送出清亮长音。' }),
  ]),
  'four-tone-city': Object.freeze([
    Object.freeze({ arrival: '平声街的石板全向一边倾斜，运送钟光的小车怎么也走不出一条平路。', conflict: '第一声被挤成忽高忽低的波浪，沿街的长铃一开口就互相碰撞。', clue: '铃豆从屋檐取下一根水平金线，说第一声要像稳稳铺开的桥，不急着上升或落下。', signal: '长铃平音', guide: '水平金线', turn: '金线铺过整条街，小车载着第一束钟光爬向扬声塔。' }),
    Object.freeze({ arrival: '扬声塔的纸鸢全挂在半空，塔顶的第二声灯却一盏也没有升起来。', conflict: '风把上扬路线画成下落斜坡，每只纸鸢都朝错误的屋檐越飞越低。', clue: '音芽听见塔底的钟声从低处向上追来，像一句正在提问、还没有说完的话。', signal: '上扬钟声', guide: '登塔纸鸢', turn: '第二声沿塔身一层层升高，最高的纸鸢把转声巷入口照成金色。' }),
    Object.freeze({ arrival: '转声巷的灯笼都停在最低处，居民以为第三声只会往下走，再也升不回来。', conflict: '灰影抹掉了转弯后的上扬半段，小灯笼每次降下就失去继续前进的勇气。', clue: '铃豆蹲低又站起，告诉大家第三声会先弯下身，再稳稳回到更高的地方。', signal: '转弯铃响', guide: '起落灯笼', turn: '最后一盏灯完成转弯，巷口的落声门发出一记干净有力的回应。' }),
    Object.freeze({ arrival: '落声门高高悬着一排铜印，第四声每次落下都被软雾托住，盖不出清楚印记。', conflict: '没有果断下落的钟光，城门无法确认来客，回家的队伍在门外越排越长。', clue: '音芽看见门轴上的刻线从高处直落到底，像一颗雨点干脆地落进石槽。', signal: '落地铜音', guide: '高低刻线', turn: '第四声准确落下，铜印盖出通行星纹，门后传来轻声市细小的叫卖。' }),
    Object.freeze({ arrival: '轻声市里挂满厚重声调帽，轻轻说话的小摊主被帽子压得抬不起头。', conflict: '大家误以为每个音节都要响亮完整，短短的轻声反而没有自己的位置。', clue: '铃豆发现月光声谱在这里留了一格空白：不戴声调帽，也是一种真实的声音。', signal: '短短轻音', guide: '无帽羽灯', turn: '轻声卸下重帽后，整座集市像羽毛一样亮起，钟楼送来寻找标调位置的急信。' }),
    Object.freeze({ arrival: '标调钟楼的指针全指向错误元音，钟面上的声调帽一会儿跑左，一会儿跑右。', conflict: 'a、o、e 和 iu、ui 争着戴帽，错误标记让刚修好的高低路线再次打结。', clue: '音芽在钟盘背面读到旧口诀留下的图形：先找 a，再找 o、e，i、u 并列看后面。', signal: '钟盘口诀', guide: '旋转指针', turn: '最后一顶声调帽站稳，钟楼敲出通往四声王庭的五道不同光纹。' }),
    Object.freeze({ arrival: '四声王庭的中央大钟只剩一条平线，前六站找回的钟光在钟腹里互相追赶。', conflict: '第三段月光声谱卷在钟锤上，四声和轻声若不能依次归位，钟锤就永远无法摆动。', clue: '铃豆听见每道钟光都在唱自己的路；它们不需要变得一样，只需要在同一首歌里轮流出现。', signal: '五路钟歌', guide: '王庭钟锤', turn: '平、扬、转、落与轻声依次唱响，大钟把五道光送上城市最高的屋檐。' }),
  ]),
  'pinyin-workshop': Object.freeze([
    Object.freeze({ arrival: '声材料场堆满没有标签的起音齿轮，学徒们拿着零件却不知道该放进哪台机关。', conflict: '相近声母被涂成同一种灰色，b 和 p、d 和 t 一转动就撞在一起。', clue: '巧巧吹过每枚齿轮的小孔，发现气流轻重会让齿边留下不同方向的金粉。', signal: '齿孔气流', guide: '金粉齿印', turn: '第一排声母齿轮归架，地下传动带把我们送向轰鸣的韵母机房。' }),
    Object.freeze({ arrival: '韵母机房的透明管道装反了，水一样的韵尾从接缝里不断漏出来。', conflict: '单韵母、复韵母和鼻韵母混进同一只料箱，机器无法判断零件该怎样开合。', clue: '音芽发现管壁画着口型变化，韵母不是普通螺丝，而是决定整段声音形状的核心零件。', signal: '管道韵响', guide: '口型刻度', turn: '最后一段韵母管接牢，机房中央升起一张通往拼合台的蓝图。' }),
    Object.freeze({ arrival: '拼合台上的机械手抓着声母、韵母和声调，却总把不相配的零件硬按在一起。', conflict: '非法音节让传动轴发热，装配台每失败一次，第四段声谱的裂缝就扩大一点。', clue: '巧巧找到老师傅留下的试音铃：零件先在铃边轻碰，能顺利发声才可以送进主轴。', signal: '试音铃声', guide: '装配蓝图', turn: '第一批合法音节顺利出厂，小ü校准室却响起“少了两点”的警报。' }),
    Object.freeze({ arrival: '小ü校准室的放大镜全在寻找两颗圆点，见到 j、q、x 的零件就判定损坏。', conflict: '合格音节被误送进废料箱，小ü急得躲到校准表背后，不敢再和伙伴拼合。', clue: '音芽拿来云铃关的旧谱，证明小ü遇见 j、q、x 时只是把两点藏起，声音从未改变。', signal: '小圆口音', guide: '校准放大镜', turn: '校准表改正后，废料箱变成通行箱，一枚隔音钉滚向前方的隔音桥。' }),
    Object.freeze({ arrival: '隔音桥两边同时送来音节，挨得太近后，机器把它们误听成另一串声音。', conflict: '没有隔音符号的长词挤在桥心，运输带分不清前一个音节在哪里结束。', clue: '巧巧举起一枚小小隔音钉：它不发声，却能在 a、o、e 开头的音节前留出清楚边界。', signal: '桥缝停顿', guide: '金色隔音钉', turn: '隔音钉落进桥缝，两边音节有序通过，标调炉的火光也重新变亮。' }),
    Object.freeze({ arrival: '标调炉里飞着许多声调帽，炉钳每夹一次，帽子就跳到另一个字母头上。', conflict: '错误标调让成品读音忽高忽低，整批声音钥匙都无法通过最后检验。', clue: '音芽把四声城钟盘接上炉门，标调次序和 iu、ui 的特殊位置立刻投在火焰上。', signal: '炉火四声', guide: '标调铜钳', turn: '所有声调帽冷却定型，六条传动带同时把成品送往合音总机。' }),
    Object.freeze({ arrival: '合音总机占满整座大厅，声母轮、韵母轴和声调钟都已到位，主开关却纹丝不动。', conflict: '第四段月光声谱夹在总机深处，任何一个非法拼合都会让全部齿轮倒转。', clue: '巧巧终于明白老师傅留下慢钥匙的原因：听清、检查、再启动，整座工坊才会长久运转。', signal: '总机合音', guide: '月光主轴', turn: '最后一枚合法音节通过主轴，万千齿轮同时朝正确方向转动，工坊屋顶打开一扇星门。' }),
  ]),
  'star-language-terrace': Object.freeze([
    Object.freeze({ arrival: '词语花圃里长着一片只有单个音节的幼苗，它们互相呼唤，却不知道怎样结成词语。', conflict: '灰夜把相邻音节吹散，每株幼苗只能说出半个名字，花瓣始终无法打开。', clue: '星点把两个音节放进同一束月光，孩子们熟悉的“书包”“月亮”便从光里慢慢长出来。', signal: '双音花语', guide: '词语星种', turn: '第一朵词语花开放，花粉飞向灯火闪烁的图音集市。' }),
    Object.freeze({ arrival: '图音集市的摊位挂错招牌，苹果摊响起小桥的读音，灯笼摊却传来白云的声音。', conflict: '画面与声音分开后，小客人听见名字也找不到真正物件，集市越来越安静。', clue: '音芽发现每幅图边缘都藏着一粒同色星点，只要听准词语，星点就会飞回对应画面。', signal: '摊位叫卖', guide: '图边星点', turn: '最后一块图音牌归位，两座摊位之间升起一座由音节铺成的双音桥。' }),
    Object.freeze({ arrival: '双音桥的桥板会轮流发声，可第二块总抢到第一块前面，过桥词语全倒着走。', conflict: '音节顺序一乱，桥面就变成问号，载着第五段声谱线索的星车停在桥中央。', clue: '星点把每次试听化成一盏小灯，先亮的灯应该站在前面，后亮的灯紧跟其后。', signal: '桥板双拍', guide: '顺序灯', turn: '双拍按顺序落稳，星车穿过桥洞，把一片会说短句的叶子送到林边。' }),
    Object.freeze({ arrival: '短句林的叶子各自会说一小段话，风一吹，开头、经过和结果便混成一团。', conflict: '月亮只能听见零散词语，无法知道谁做了什么，第五段声谱也就不能继续书写。', clue: '音芽让每片叶子逐段重播，星点则把先后发生的画面排成三盏连续月灯。', signal: '叶片短句', guide: '三盏月灯', turn: '第一句完整短句穿过树林，远处听读塔的镜片反射出一行清楚星光。' }),
    Object.freeze({ arrival: '听读塔收藏着许多熟悉词语，可塔窗只亮声音，镜片上始终没有对应画面。', conflict: '听与看被分在不同楼层，孩子听懂一个词，却无法把它迁移到眼前的拼音和物件。', clue: '星点用月光把声音、拼音和画面叠在同一面镜片上，三种线索终于指向同一个意思。', signal: '塔中读音', guide: '听读镜片', turn: '镜片一层层点亮，塔顶放出通往星语回廊的长句光带。' }),
    Object.freeze({ arrival: '星语回廊里漂着许多漂亮词语，却没有连接前后的路，走几步就会回到原点。', conflict: '缺少顺序和意义的词语无法成为一句话，第五段声谱在回廊尽头只剩断续微光。', clue: '音芽与星点轮流试听每一段，发现完整句子会像接力一样，把意思从第一块星砖送到最后一块。', signal: '回廊接力', guide: '长句光带', turn: '词语沿回廊连成完整意思，最后一块星砖升起，露出通往听月台的天梯。' }),
    Object.freeze({ arrival: '听月台上悬着前四段声谱，最后一段却碎成词、图、双音和短句四圈星轨。', conflict: '五段声谱若不能同时被听懂，月光就会继续断裂，月亮仍收不到山海里的完整话语。', clue: '星点发现每一段旅程都留下同样的顺序：先愿意听，再看清线索，最后把声音勇敢送出去。', signal: '五谱合声', guide: '月台星轨', turn: '伙伴们站上五个声纹位置，所有学过的声音从地图各处赶来，在月台中央汇成一轮清澈满月。' }),
  ]),
})

function expansionStory(region, scene, index) {
  const meta = REGION_STORY_META[region.id]
  const chapter = REGION_CHAPTER_BEATS[region.id][index]
  const previous = index === 0 ? `${region.title}的入口` : region.nodes[index - 1].title
  const next = region.nodes[index + 1]?.title
  const finalChapter = index === region.nodes.length - 1
  return Object.freeze({
    sceneId: scene.id,
    eyebrow: `${region.title} · 第 ${index + 1} 章`,
    lines: Object.freeze([
      Object.freeze({ speaker: '音芽', text: `${chapter.arrival}${index === 0 ? meta.mystery : `从${previous}送来的声光在这里停住了。`}` }),
      Object.freeze({ speaker: meta.companion, text: chapter.conflict }),
      Object.freeze({ speaker: '音芽', text: chapter.clue }),
      Object.freeze({ speaker: meta.companion, text: `只要完成三件声音任务，${scene.discovery.name}就能接住${meta.scorePart}留下的新线索。` }),
    ]),
    choice: Object.freeze({
      prompt: `${scene.title}的线索分成两边，先跟哪一个走？`,
      options: Object.freeze([
        Object.freeze({ id: 'listen', label: `听${chapter.signal}`, echo: `你安静听完${chapter.signal}，被灰色回声盖住的节奏一拍一拍露了出来。`, payoff: `你留下的${chapter.signal}会先替后来的人报出方向，${scene.title}学会了耐心等待。` }),
        Object.freeze({ id: 'follow', label: `追${chapter.guide}`, echo: `你跟着${chapter.guide}向前，散开的声纹依次连到了${scene.discovery.name}。`, payoff: `${chapter.guide}记住了你走过的路，后来每次迷雾升起，它都会点亮第一步。` }),
      ]),
    }),
    missions: Object.freeze([
      Object.freeze({ title: `听见${chapter.signal}`, text: `先听目标词语，从相近声音里找出真正属于${scene.title}的第一道暗号。` }),
      Object.freeze({ title: `接好${scene.discovery.name}`, text: `第二道线索被灰色回声拆开了，用这一站的新办法把正确部分依次接回去。` }),
      Object.freeze({ title: `跟上${chapter.guide}`, text: `最后一组答案藏在移动的声光里，听清、看清，再把它稳稳送到出口。` }),
    ]),
    interludes: Object.freeze([
      Object.freeze({ title: `${scene.title}亮起第一笔`, text: chapter.turn }),
      Object.freeze({ title: '线索继续向前', text: next ? `${scene.discovery.name}指向${next}，那里正传来等待帮助的回声。` : `七处声光终于聚在一起，${meta.finale}只差最后一次合奏。` }),
    ]),
    synthesis: Object.freeze({
      title: finalChapter ? meta.finale : `唤醒${scene.discovery.name}`,
      beats: Object.freeze([
        `先听清${chapter.signal}里的目标声音，让第一道声纹重新发亮。`,
        `再跟着${chapter.guide}分开容易混淆的部分，让声光沿正确方向继续。`,
        `最后把完整答案送进${scene.discovery.name}，接回${meta.scorePart}。`,
      ]),
      success: `${scene.discovery.name}恢复了颜色，${meta.companion}和音芽一起听见了声谱的新一拍。`,
    }),
    outro: finalChapter
      ? meta.finalReveal
      : `${chapter.turn}${scene.discovery.name}把下一枚线索送往${next}，音芽和${meta.companion}继续沿声音前进。`,
  })
}

const EXPANSION_STORY_NODES = REGIONS.slice(1).flatMap((region) => region.nodes.map((scene, index) => expansionStory(region, scene, index)))

export const STORY_NODES = Object.freeze([...WIND_STORY_NODES, ...EXPANSION_STORY_NODES])

export const STORY_BY_SCENE = Object.freeze(Object.fromEntries(STORY_NODES.map((story) => [story.sceneId, story])))

export const REPLAY_EVENTS = Object.freeze([
  { id: 'lost-echo', regionId: 'wind-chime-valley', title: '走失的小回声', text: '回声门送来一声迷路的“b”。它记得你第一次叫醒山谷，正等你把它送回铜叶。' },
  { id: 'reed-letter', regionId: 'wind-chime-valley', title: '芦叶来信', text: '灯船带来一封没有文字的信，只有三段水声。听清它们，芦哨就能找到写信的人。' },
  { id: 'bridge-rain', regionId: 'wind-chime-valley', title: '桥下小雨', text: '细雨把守路风的新口令敲乱了。音芽想和你再排一次，让轻语桥安心入睡。' },
  { id: 'cloud-pocket', regionId: 'wind-chime-valley', title: '云朵口袋', text: '一只小云铃又把两点藏进了口袋。它不是淘气，只是想请你陪它再认一次。' },
  { id: 'night-tone', regionId: 'wind-chime-valley', title: '夜里的四声', text: '月光下，四条风路换上了银色外衣。纸鸢邀请你再听一次夜晚的高低。' },
  { id: 'workshop-note', regionId: 'wind-chime-valley', title: '合音坊委托', text: '学徒们做了一把很小的练习钥匙，却把三段声音装乱了。音芽带着修理图来找你。' },
  { id: 'bell-memory', regionId: 'wind-chime-valley', title: '主铃的新歌', text: '主铃正在学一首不怕停顿的新歌。有几个音还不确定，它想请最耐心的伙伴陪它试试。' },
  { id: 'ripple-postcard', regionId: 'flow-rhyme-marsh', title: '水纹明信片', text: '清音泉寄来一张会张嘴的水纹明信片，可最后一个韵母被浪花冲淡了。涟涟请你再听一次。' },
  { id: 'nasal-ferry', regionId: 'flow-rhyme-marsh', title: '夜航鼻音船', text: '前鼻渡与后鼻洲今晚交换船票，几位小乘客上错了船。听清韵尾，就能送它们回到正确码头。' },
  { id: 'shell-choir', regionId: 'flow-rhyme-marsh', title: '贝壳合唱', text: '双韵湾的贝壳准备月下合唱，却把滑音顺序唱反了。涟涟正守着第一拍，等你接上后面的声音。' },
  { id: 'roof-bell-mail', regionId: 'four-tone-city', title: '屋檐钟信', text: '一封钟光来信从扬声塔滑到了落声门。只有听对高低路线，它才能回到原来的屋檐。' },
  { id: 'neutral-market', regionId: 'four-tone-city', title: '轻声夜市', text: '轻声市收摊时发现一顶多余的声调帽。铃豆想请你辨认是谁不需要戴它。' },
  { id: 'tone-parade', regionId: 'four-tone-city', title: '五声巡游', text: '王庭巡游的平、扬、转、落和轻声队伍站乱了。听清每一声，钟路就会重新排好。' },
  { id: 'spare-part-box', regionId: 'pinyin-workshop', title: '备用零件箱', text: '巧巧打开旧料箱，发现几枚声母和韵母贴错标签。把合法零件装回去，箱子就不会再倒转。' },
  { id: 'umlaut-check', regionId: 'pinyin-workshop', title: '小ü复检单', text: '校准室又把藏起两点的小ü判成损坏。巧巧带来复检单，请你替它证明声音没有消失。' },
  { id: 'slow-key-order', regionId: 'pinyin-workshop', title: '慢钥匙订单', text: '合音总机收到一把特别的慢钥匙订单。它不求最快，只要每个声韵调零件都站在正确位置。' },
  { id: 'word-seed-mail', regionId: 'star-language-terrace', title: '词语星种来信', text: '词语花圃寄来两枚不肯分开的音节种子。听清先后，它们就会开出一朵完整词语花。' },
  { id: 'sentence-lantern', regionId: 'star-language-terrace', title: '短句灯谜', text: '三盏月灯各说一段话，却忘了谁应该先亮。星点会逐段重播，请你把短句传到听月台。' },
  { id: 'moon-reply', regionId: 'star-language-terrace', title: '月亮的回信', text: '月亮送来一封只有声音的回信，里面藏着图、词和短句。星点想和你一起把它完整读出来。' },
].map(Object.freeze))
