export type TypingMode = 'keys' | 'words' | 'sentences';

export type TypingTarget = {
  id: string;
  /** Target Hanzi to type */
  hanzi: string;
  /** Exact keystroke sequence (lowercase letters, using 'v' for n/l + ü) */
  pinyin: string;
  /** Pretty display with spaces / tone marks */
  displayPinyin: string;
  glossZh: string;
  glossEn: string;
  /** Optional hint callout e.g. ü -> v */
  tipZh?: string;
  tipEn?: string;
};

/**
 * Simulated IME candidate dictionary covering all practice items + common adult words
 * so users experience a real Chinese IME flow (type letters -> pick candidate with Space or 1-5)
 * without fighting their OS input method.
 */
export const IME_DICT: Record<string, string[]> = {
  // Single characters & ü -> v keys
  a: ['啊', '阿', '吖'],
  ma: ['妈', '吗', '马', '麻', '骂'],
  ba: ['吧', '八', '把', '爸'],
  ni: ['你', '呢', '拟', '泥'],
  hao: ['好', '号', '毫', '耗'],
  wo: ['我', '握', '卧', '窝'],
  ta: ['他', '她', '它', '踏'],
  de: ['的', '得', '地', '德'],
  shi: ['是', '十', '时', '事', '市'],
  si: ['四', '思', '司', '私'],
  zi: ['字', '自', '子', '资'],
  zhi: ['知', '只', '直', '指', '职'],
  lv: ['绿', '旅', '律', '率', '履'],
  nv: ['女', '暖'],
  qu: ['去', '区', '取', '趣'],
  ju: ['句', '局', '举', '具'],
  xu: ['需', '许', '续', '序'],
  yu: ['鱼', '与', '语', '遇', '雨'],
  xue: ['学', '雪', '血', '穴'],
  yue: ['月', '约', '越', '阅'],
  kai: ['开', '凯', '楷'],
  hui: ['会', '回', '汇', '惠'],
  gui: ['贵', '规', '归', '柜'],
  liu: ['留', '流', '六', '刘'],
  jin: ['今', '进', '近', '金'],
  jing: ['京', '经', '精', '静'],
  xin: ['新', '心', '信', '辛'],
  xing: ['星', '行', '兴', '性'],
  fen: ['分', '份', '粉', '纷'],
  feng: ['风', '封', '丰', '峰'],
  nan: ['南', '难', '男', '暖'],
  lan: ['蓝', '栏', '懒', '篮'],
  zhao: ['找', '照', '招', '早'],
  zao: ['早', '造', '澡', '枣'],
  chi: ['吃', '持', '池', '迟'],
  fan: ['饭', '翻', '返', '范'],
  fang: ['放', '方', '房', '防'],
  bang: ['帮', '棒', '榜'],
  ban: ['班', '办', '半', '版'],
  shui: ['水', '谁', '睡', '税'],
  cha: ['茶', '查', '差', '插'],
  ka: ['卡', '咖'],
  fei: ['啡', '飞', '费', '非'],
  pin: ['拼', '品', '频', '贫'],
  yin: ['音', '因', '银', '引'],
  da: ['打', '大', '达', '答'],
  xie: ['写', '谢', '些', '协'],
  du: ['读', '度', '都', '独'],
  ting: ['听', '停', '厅', '挺'],
  shuo: ['说', '硕', '烁'],
  kan: ['看', '刊', '勘'],
  jian: ['见', '件', '建', '简'],
  tian: ['天', '田', '填', '甜'],
  ming: ['明', '名', '命', '鸣'],
  gong: ['工', '公', '共', '功'],
  zuo: ['作', '做', '坐', '左'],
  xi: ['习', '西', '系', '细'],
  lian: ['练', '连', '联', '脸'],
  mei: ['每', '美', '没', '媒'],
  dou: ['都', '豆', '斗'],
  hen: ['很', '狠', '恨'],
  kuai: ['快', '块', '筷'],
  man: ['慢', '满', '漫'],
  dui: ['对', '队', '堆'],
  xie2: ['谢'],

  // High-frequency adult words
  nihao: ['你好', '拟好'],
  xiexie: ['谢谢', '写写'],
  zaoan: ['早安', '早案'],
  wanan: ['晚安'],
  pinyin: ['拼音', '品音'],
  dazi: ['打字', '大字'],
  xuexi: ['学习', '雪溪'],
  lianxi: ['练习', '联系'],
  lvyou: ['旅游', '绿油'],
  lvcha: ['绿茶', '滤茶'],
  nvsheng: ['女生', '女声'],
  lvshi: ['律师', '旅事'],
  jintian: ['今天', '津贴'],
  mingtian: ['明天', '铭天'],
  beijing: ['北京', '背景'],
  xingqi: ['星期', '兴起'],
  xinwen: ['新闻', '心文'],
  kaihui: ['开会', '开回'],
  gongzuo: ['工作', '公座'],
  shangban: ['上班', '商办'],
  xiaban: ['下班', '夏班'],
  chifan: ['吃饭', '赤饭'],
  heshui: ['喝水', '河水'],
  kafei: ['咖啡', '卡费'],
  shouji: ['手机', '收集'],
  diannao: ['电脑', '电闹'],
  wangluo: ['网络', '网落'],
  pengyou: ['朋友', '朋优'],
  tongshi: ['同事', '同时'],
  fangjia: ['放假', '房价'],
  fenzhong: ['分钟', '分中'],
  fengjing: ['风景', '封境'],
  zhidao: ['知道', '指导'],
  bangmang: ['帮忙', '帮盲'],
  xuyao: ['需要', '续约'],
  keyi: ['可以', '刻意'],
  meiwenti: ['没问题'],
  shijian: ['时间', '事件', '实践'],
  jihua: ['计划', '激化'],
  mubiao: ['目标', '木标'],
  chenggong: ['成功', '城攻'],
  jinbu: ['进步', '近步'],

  // Practical adult sentences (compact full pinyin)
  wozaixuepinyin: ['我在学拼音'],
  jintiantianqihenhao: ['今天天气很好'],
  qingbangwokanxia: ['请帮我看下'],
  womenshidiankaihui: ['我们十点开会'],
  xiabanquhebeilvcha: ['下班去喝杯绿茶'],
  zhoumoqubeijinglvyou: ['周末去北京旅游'],
  meitianlianxishifenzhong: ['每天练习十分钟'],
  woxianzaikeyidazile: ['我现在可以打字了'],
  xiexienidebangmang: ['谢谢你的帮忙'],
  mingtianzaoshangjian: ['明天早上见'],
  zhegejihuameiwenti: ['这个计划没问题'],
  tingyinxiepinyinzhenyouqu: ['听音写拼音真有趣'],
};

export const TYPING_SETS: Record<TypingMode, TypingTarget[]> = {
  keys: [
    { id: 'k-lv', hanzi: '绿', pinyin: 'lv', displayPinyin: 'lǜ (打 lv)', glossZh: '绿色', glossEn: 'green', tipZh: '关键键位：ü 用键盘 v 输入', tipEn: 'Key tip: type v for ü' },
    { id: 'k-nv', hanzi: '女', pinyin: 'nv', displayPinyin: 'nǚ (打 nv)', glossZh: '女性', glossEn: 'female', tipZh: 'n 后面的 ü 保留两点，按 v 键', tipEn: 'After n, type v for ü' },
    { id: 'k-qu', hanzi: '去', pinyin: 'qu', displayPinyin: 'qù (打 qu)', glossZh: '出发', glossEn: 'go', tipZh: 'q 与 ü 相拼去两点，直接打 u', tipEn: 'q drops dots on ü -> type u' },
    { id: 'k-xue', hanzi: '学', pinyin: 'xue', displayPinyin: 'xué (打 xue)', glossZh: '学习', glossEn: 'learn', tipZh: 'x 后面直接打 u', tipEn: 'x uses plain u' },
    { id: 'k-shi', hanzi: '十', pinyin: 'shi', displayPinyin: 'shí', glossZh: '翘舌音', glossEn: 'ten' },
    { id: 'k-si', hanzi: '四', pinyin: 'si', displayPinyin: 'sì', glossZh: '平舌音', glossEn: 'four' },
    { id: 'k-jin', hanzi: '今', pinyin: 'jin', displayPinyin: 'jīn', glossZh: '前鼻音 -n', glossEn: 'today' },
    { id: 'k-jing', hanzi: '京', pinyin: 'jing', displayPinyin: 'jīng', glossZh: '后鼻音 -ng', glossEn: 'capital' },
    { id: 'k-nan', hanzi: '南', pinyin: 'nan', displayPinyin: 'nán', glossZh: '鼻音 n', glossEn: 'south' },
    { id: 'k-lan', hanzi: '蓝', pinyin: 'lan', displayPinyin: 'lán', glossZh: '边音 l', glossEn: 'blue' },
    { id: 'k-gui', hanzi: '贵', pinyin: 'gui', displayPinyin: 'guì', glossZh: '复韵母 ui', glossEn: 'expensive' },
    { id: 'k-liu', hanzi: '留', pinyin: 'liu', displayPinyin: 'liú', glossZh: '复韵母 iu', glossEn: 'stay' },
  ],
  words: [
    { id: 'w-nihao', hanzi: '你好', pinyin: 'nihao', displayPinyin: 'nǐ hǎo', glossZh: '打招呼', glossEn: 'hello' },
    { id: 'w-pinyin', hanzi: '拼音', pinyin: 'pinyin', displayPinyin: 'pīn yīn', glossZh: '汉语拼音', glossEn: 'Pinyin' },
    { id: 'w-dazi', hanzi: '打字', pinyin: 'dazi', displayPinyin: 'dǎ zì', glossZh: '键盘输入', glossEn: 'typing' },
    { id: 'w-lvyou', hanzi: '旅游', pinyin: 'lvyou', displayPinyin: 'lǚ yóu', glossZh: '记住用 v 键', glossEn: 'travel', tipZh: 'lǚ 敲 lv，再连敲 you', tipEn: 'Type lv for lǚ, then you' },
    { id: 'w-lvcha', hanzi: '绿茶', pinyin: 'lvcha', displayPinyin: 'lǜ chá', glossZh: 'ü + 翘舌 ch', glossEn: 'green tea', tipZh: '绿 = lv，茶 = cha', tipEn: 'lv + cha' },
    { id: 'w-nvsheng', hanzi: '女生', pinyin: 'nvsheng', displayPinyin: 'nǚ shēng', glossZh: 'ü + 后鼻音', glossEn: 'woman / girl' },
    { id: 'w-lvshi', hanzi: '律师', pinyin: 'lvshi', displayPinyin: 'lǜ shī', glossZh: '职业词汇', glossEn: 'lawyer' },
    { id: 'w-beijing', hanzi: '北京', pinyin: 'beijing', displayPinyin: 'běi jīng', glossZh: '后鼻音 -ing', glossEn: 'Beijing' },
    { id: 'w-xinwen', hanzi: '新闻', pinyin: 'xinwen', displayPinyin: 'xīn wén', glossZh: '前鼻音 -in', glossEn: 'news' },
    { id: 'w-kaihui', hanzi: '开会', pinyin: 'kaihui', displayPinyin: 'kāi huì', glossZh: '职场高频', glossEn: 'meeting' },
    { id: 'w-gongzuo', hanzi: '工作', pinyin: 'gongzuo', displayPinyin: 'gōng zuò', glossZh: '日常办公', glossEn: 'work' },
    { id: 'w-fenzhong', hanzi: '分钟', pinyin: 'fenzhong', displayPinyin: 'fēn zhōng', glossZh: '前鼻 + 翘舌后鼻', glossEn: 'minute' },
    { id: 'w-fengjing', hanzi: '风景', pinyin: 'fengjing', displayPinyin: 'fēng jǐng', glossZh: '双后鼻音', glossEn: 'scenery' },
    { id: 'w-bangmang', hanzi: '帮忙', pinyin: 'bangmang', displayPinyin: 'bāng máng', glossZh: '请求协助', glossEn: 'help' },
    { id: 'w-shijian', hanzi: '时间', pinyin: 'shijian', displayPinyin: 'shí jiān', glossZh: '翘舌 + 前鼻', glossEn: 'time' },
    { id: 'w-jinbu', hanzi: '进步', pinyin: 'jinbu', displayPinyin: 'jìn bù', glossZh: '持续成长', glossEn: 'progress' },
  ],
  sentences: [
    { id: 's-1', hanzi: '我在学拼音', pinyin: 'wozaixuepinyin', displayPinyin: 'wǒ zài xué pīn yīn', glossZh: '日常表达', glossEn: 'I am learning Pinyin' },
    { id: 's-2', hanzi: '今天天气很好', pinyin: 'jintiantianqihenhao', displayPinyin: 'jīn tiān tiān qì hěn hǎo', glossZh: '寒暄聊天气', glossEn: 'The weather is great today' },
    { id: 's-3', hanzi: '我们十点开会', pinyin: 'womenshidiankaihui', displayPinyin: 'wǒ men shí diǎn kāi huì', glossZh: '职场沟通', glossEn: 'We have a meeting at 10' },
    { id: 's-4', hanzi: '下班去喝杯绿茶', pinyin: 'xiabanquhebeilvcha', displayPinyin: 'xià bān qù hē bēi lǜ chá', glossZh: '注意绿茶的 lv', glossEn: 'Grab a green tea after work', tipZh: '绿 = lv，去 = qu', tipEn: 'qu + lv' },
    { id: 's-5', hanzi: '周末去北京旅游', pinyin: 'zhoumoqubeijinglvyou', displayPinyin: 'zhōu mò qù běi jīng lǚ yóu', glossZh: '翘舌 + 后鼻 + ü', glossEn: 'Trip to Beijing this weekend' },
    { id: 's-6', hanzi: '每天练习十分钟', pinyin: 'meitianlianxishifenzhong', displayPinyin: 'měi tiān liàn xí shí fēn zhōng', glossZh: '学习打卡', glossEn: 'Practice 10 minutes daily' },
    { id: 's-7', hanzi: '谢谢你的帮忙', pinyin: 'xiexienidebangmang', displayPinyin: 'xiè xie nǐ de bāng máng', glossZh: '礼貌致谢', glossEn: 'Thanks for your help' },
    { id: 's-8', hanzi: '我现在可以打字了', pinyin: 'woxianzaikeyidazile', displayPinyin: 'wǒ xiàn zài kě yǐ dǎ zì le', glossZh: '成就宣言', glossEn: 'I can type in Chinese now' },
  ],
};

export function lookupCandidates(buffer: string, target?: TypingTarget): string[] {
  const clean = buffer.trim().toLowerCase();
  if (!clean) return [];
  const exact = IME_DICT[clean] ? [...IME_DICT[clean]] : [];
  if (target && clean === target.pinyin && !exact.includes(target.hanzi)) {
    exact.unshift(target.hanzi);
  }
  if (exact.length > 0) return exact.slice(0, 5);

  // Prefix suggestions so the candidate bar feels alive like a real IME
  const prefixed: string[] = [];
  if (target && target.pinyin.startsWith(clean)) {
    prefixed.push(target.hanzi);
  }
  for (const [k, vals] of Object.entries(IME_DICT)) {
    if (k.startsWith(clean)) {
      for (const v of vals) {
        if (!prefixed.includes(v)) prefixed.push(v);
        if (prefixed.length >= 5) return prefixed;
      }
    }
  }
  return prefixed;
}

export const KEYBOARD_ROWS: string[][] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export const FINGER_HINTS: Record<string, { zh: string; en: string }> = {
  q: { zh: '左手小指', en: 'L pinky' },
  a: { zh: '左手小指', en: 'L pinky' },
  z: { zh: '左手小指', en: 'L pinky' },
  w: { zh: '左手无名指', en: 'L ring' },
  s: { zh: '左手无名指', en: 'L ring' },
  x: { zh: '左手无名指', en: 'L ring' },
  e: { zh: '左手中指', en: 'L middle' },
  d: { zh: '左手中指', en: 'L middle' },
  c: { zh: '左手中指', en: 'L middle' },
  r: { zh: '左手食指', en: 'L index' },
  f: { zh: '左手食指', en: 'L index' },
  v: { zh: '左手食指（ü 专用）', en: 'L index (ü key)' },
  t: { zh: '左手食指', en: 'L index' },
  g: { zh: '左手食指', en: 'L index' },
  b: { zh: '左手食指', en: 'L index' },
  y: { zh: '右手食指', en: 'R index' },
  h: { zh: '右手食指', en: 'R index' },
  n: { zh: '右手食指', en: 'R index' },
  u: { zh: '右手食指', en: 'R index' },
  j: { zh: '右手食指', en: 'R index' },
  m: { zh: '右手食指', en: 'R index' },
  i: { zh: '右手中指', en: 'R middle' },
  k: { zh: '右手中指', en: 'R middle' },
  o: { zh: '右手无名指', en: 'R ring' },
  l: { zh: '右手无名指', en: 'R ring' },
  p: { zh: '右手小指', en: 'R pinky' },
  ' ': { zh: '拇指按空格选词', en: 'Thumb Space to commit' },
};
