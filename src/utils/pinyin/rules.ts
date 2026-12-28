const TONE_MARKS: Record<string, [string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

const MARK_TO_PLAIN: Record<string, { vowel: string; tone: 1 | 2 | 3 | 4 }> = {};
for (const [vowel, forms] of Object.entries(TONE_MARKS)) {
  forms.forEach((ch, idx) => {
    MARK_TO_PLAIN[ch] = { vowel, tone: (idx + 1) as 1 | 2 | 3 | 4 };
  });
}

/**
 * Standard Mandarin tone mark placement:
 * 1. If there is 'a' or 'e', mark it.
 * 2. If there is 'ou', mark 'o'.
 * 3. Otherwise mark the final vowel (so 'iu' -> u, 'ui' -> i).
 */
export function applyTone(rawBase: string, tone: 1 | 2 | 3 | 4 | 5): string {
  const base = rawBase.trim().toLowerCase().replace(/v/g, 'ü');
  if (tone === 5 || !base) return base;

  const idxA = base.indexOf('a');
  if (idxA !== -1) return replaceAt(base, idxA, TONE_MARKS.a[tone - 1]);
  const idxE = base.indexOf('e');
  if (idxE !== -1) return replaceAt(base, idxE, TONE_MARKS.e[tone - 1]);
  const idxOu = base.indexOf('ou');
  if (idxOu !== -1) return replaceAt(base, idxOu, TONE_MARKS.o[tone - 1]);

  for (let i = base.length - 1; i >= 0; i -= 1) {
    const ch = base[i];
    if (ch in TONE_MARKS) {
      return replaceAt(base, i, TONE_MARKS[ch][tone - 1]);
    }
  }
  return base;
}

function replaceAt(str: string, index: number, replacement: string): string {
  return str.slice(0, index) + replacement + str.slice(index + 1);
}

export type ParsedPinyin = {
  /** Plain base using 'v' for 'ü' (e.g. 'lv', 'qu', 'ma') */
  base: string;
  tone: 1 | 2 | 3 | 4 | 5 | null;
  /** Canonical form e.g. 'lv4' or 'ma' */
  canonical: string;
  /** Display form with tone mark e.g. 'lǜ' */
  marked: string;
};

export function parsePinyinInput(raw: string): ParsedPinyin {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, '');
  let base = '';
  let tone: 1 | 2 | 3 | 4 | 5 | null = null;

  for (const ch of cleaned) {
    if (ch in MARK_TO_PLAIN) {
      const info = MARK_TO_PLAIN[ch];
      base += info.vowel === 'ü' ? 'v' : info.vowel;
      tone = info.tone;
    } else if (ch === 'ü') {
      base += 'v';
    } else if (ch >= '1' && ch <= '5') {
      tone = Number(ch) as 1 | 2 | 3 | 4 | 5;
    } else if (ch >= 'a' && ch <= 'z') {
      base += ch;
    }
  }

  const marked = tone ? applyTone(base, tone) : base.replace(/v/g, 'ü');
  const canonical = tone ? `${base}${tone}` : base;
  return { base, tone, canonical, marked };
}

// Legal standard Mandarin syllables (using 'v' for 'ü' on n/l)
const VALID_SYLLABLES = new Set<string>([
  'a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'er',
  'ba', 'bo', 'bi', 'bu', 'bai', 'bei', 'bao', 'ban', 'ben', 'bang', 'beng', 'bie', 'biao', 'bian', 'bin', 'bing',
  'pa', 'po', 'pi', 'pu', 'pai', 'pei', 'pao', 'pou', 'pan', 'pen', 'pang', 'peng', 'pie', 'piao', 'pian', 'pin', 'ping',
  'ma', 'mo', 'me', 'mi', 'mu', 'mai', 'mei', 'mao', 'mou', 'man', 'men', 'mang', 'meng', 'mie', 'miao', 'miu', 'mian', 'min', 'ming',
  'fa', 'fo', 'fu', 'fei', 'fou', 'fan', 'fen', 'fang', 'feng',
  'da', 'de', 'di', 'du', 'dai', 'dei', 'dao', 'dou', 'dan', 'den', 'dang', 'deng', 'dong', 'die', 'diao', 'diu', 'dian', 'ding', 'duo', 'dui', 'duan', 'dun',
  'ta', 'te', 'ti', 'tu', 'tai', 'tei', 'tao', 'tou', 'tan', 'tang', 'teng', 'tong', 'tie', 'tiao', 'tian', 'ting', 'tuo', 'tui', 'tuan', 'tun',
  'na', 'ne', 'ni', 'nu', 'nv', 'nai', 'nei', 'nao', 'nou', 'nan', 'nen', 'nang', 'neng', 'nong', 'nie', 'niao', 'niu', 'nian', 'nin', 'niang', 'ning', 'nuo', 'nuan', 'nve',
  'la', 'lo', 'le', 'li', 'lu', 'lv', 'lai', 'lei', 'lao', 'lou', 'lan', 'lang', 'leng', 'long', 'lia', 'lie', 'liao', 'liu', 'lian', 'lin', 'liang', 'ling', 'luo', 'luan', 'lun', 'lve',
  'ga', 'ge', 'gu', 'gai', 'gei', 'gao', 'gou', 'gan', 'gen', 'gang', 'geng', 'gong', 'gua', 'guo', 'guai', 'gui', 'guan', 'gun', 'guang',
  'ka', 'ke', 'ku', 'kai', 'kei', 'kao', 'kou', 'kan', 'ken', 'kang', 'keng', 'kong', 'kua', 'kuo', 'kuai', 'kui', 'kuan', 'kun', 'kuang',
  'ha', 'he', 'hu', 'hai', 'hei', 'hao', 'hou', 'han', 'hen', 'hang', 'heng', 'hong', 'hua', 'huo', 'huai', 'hui', 'huan', 'hun', 'huang',
  'ji', 'ju', 'jia', 'jie', 'jiao', 'jiu', 'jian', 'jin', 'jiang', 'jing', 'jiong', 'jue', 'juan', 'jun',
  'qi', 'qu', 'qia', 'qie', 'qiao', 'qiu', 'qian', 'qin', 'qiang', 'qing', 'qiong', 'que', 'quan', 'qun',
  'xi', 'xu', 'xia', 'xie', 'xiao', 'xiu', 'xian', 'xin', 'xiang', 'xing', 'xiong', 'xue', 'xuan', 'xun',
  'zha', 'zhe', 'zhi', 'zhu', 'zhai', 'zhei', 'zhao', 'zhou', 'zhan', 'zhen', 'zhang', 'zheng', 'zhong', 'zhua', 'zhuo', 'zhuai', 'zhui', 'zhuan', 'zhun', 'zhuang',
  'cha', 'che', 'chi', 'chu', 'chai', 'chao', 'chou', 'chan', 'chen', 'chang', 'cheng', 'chong', 'chua', 'chuo', 'chuai', 'chui', 'chuan', 'chun', 'chuang',
  'sha', 'she', 'shi', 'shu', 'shai', 'shei', 'shao', 'shou', 'shan', 'shen', 'shang', 'sheng', 'shua', 'shuo', 'shuai', 'shui', 'shuan', 'shun', 'shuang',
  're', 'ri', 'ru', 'rao', 'rou', 'ran', 'ren', 'rang', 'reng', 'rong', 'rua', 'ruo', 'rui', 'ruan', 'run',
  'za', 'ze', 'zi', 'zu', 'zai', 'zei', 'zao', 'zou', 'zan', 'zen', 'zang', 'zeng', 'zong', 'zuo', 'zui', 'zuan', 'zun',
  'ca', 'ce', 'ci', 'cu', 'cai', 'cao', 'cou', 'can', 'cen', 'cang', 'ceng', 'cong', 'cuo', 'cui', 'cuan', 'cun',
  'sa', 'se', 'si', 'su', 'sai', 'sao', 'sou', 'san', 'sen', 'sang', 'seng', 'song', 'suo', 'sui', 'suan', 'sun',
  'yi', 'ya', 'ye', 'yao', 'you', 'yan', 'yin', 'yang', 'ying', 'yong', 'yu', 'yue', 'yuan', 'yun',
  'wu', 'wa', 'wo', 'wai', 'wei', 'wan', 'wen', 'wang', 'weng',
]);

// Common Hanzi sample per syllable so the Combiner Lab speaks & illustrates real words
const SYLLABLE_SAMPLES: Record<string, string> = {
  ba: '爸', bo: '波', bi: '笔', bu: '不', bai: '白', bei: '杯', bao: '包', ban: '班', ben: '本', bang: '帮', beng: '蹦', bie: '别', biao: '表', bian: '变', bin: '宾', bing: '冰',
  pa: '怕', po: '破', pi: '皮', pu: '普', pai: '拍', pei: '配', pao: '跑', pan: '盘', pen: '盆', pang: '旁', peng: '朋', pie: '撇', piao: '票', pian: '片', pin: '拼', ping: '平',
  ma: '妈', mo: '摸', me: '么', mi: '米', mu: '木', mai: '买', mei: '美', mao: '猫', man: '慢', men: '门', mang: '忙', meng: '梦', mie: '灭', miao: '秒', mian: '面', min: '民', ming: '明',
  fa: '发', fo: '佛', fu: '服', fei: '飞', fou: '否', fan: '饭', fen: '分', fang: '方', feng: '风',
  da: '大', de: '的', di: '地', du: '读', dai: '带', dao: '到', dou: '都', dan: '单', dang: '当', deng: '等', dong: '东', die: '叠', diao: '调', diu: '丢', dian: '点', ding: '定', duo: '多', dui: '对', duan: '短', dun: '顿',
  ta: '他', te: '特', ti: '提', tu: '图', tai: '太', tao: '套', tou: '头', tan: '谈', tang: '糖', teng: '疼', tong: '同', tie: '铁', tiao: '条', tian: '天', ting: '听', tuo: '托', tui: '推', tuan: '团', tun: '吞',
  na: '那', ne: '呢', ni: '你', nu: '努', nv: '女', nai: '奶', nei: '内', nao: '脑', nan: '南', nen: '嫩', nang: '囊', neng: '能', nong: '农', nie: '捏', niao: '鸟', niu: '牛', nian: '年', nin: '您', niang: '娘', ning: '宁', nuo: '诺', nuan: '暖', nve: '虐',
  la: '拉', le: '乐', li: '里', lu: '路', lv: '绿', lai: '来', lei: '累', lao: '老', lou: '楼', lan: '蓝', lang: '浪', leng: '冷', long: '龙', lia: '俩', lie: '列', liao: '聊', liu: '留', lian: '练', lin: '林', liang: '亮', ling: '零', luo: '落', luan: '乱', lun: '论', lve: '略',
  ga: '嘎', ge: '哥', gu: '古', gai: '改', gei: '给', gao: '高', gou: '够', gan: '感', gen: '跟', gang: '刚', geng: '更', gong: '工', gua: '瓜', guo: '国', guai: '怪', gui: '贵', guan: '关', gun: '滚', guang: '光',
  ka: '卡', ke: '课', ku: '酷', kai: '开', kao: '考', kou: '口', kan: '看', ken: '肯', kang: '康', keng: '坑', kong: '空', kua: '夸', kuo: '扩', kuai: '快', kui: '亏', kuan: '宽', kun: '困', kuang: '框',
  ha: '哈', he: '喝', hu: '护', hai: '海', hei: '黑', hao: '好', hou: '后', han: '汉', hen: '很', hang: '行', heng: '横', hong: '红', hua: '花', huo: '活', huai: '怀', hui: '会', huan: '欢', hun: '婚', huang: '黄',
  ji: '机', ju: '句', jia: '家', jie: '接', jiao: '教', jiu: '九', jian: '见', jin: '今', jiang: '讲', jing: '京', jiong: '窘', jue: '觉', juan: '卷', jun: '军',
  qi: '起', qu: '去', qia: '恰', qie: '切', qiao: '桥', qiu: '秋', qian: '前', qin: '亲', qiang: '强', qing: '请', qiong: '穷', que: '确', quan: '全', qun: '群',
  xi: '西', xu: '需', xia: '下', xie: '谢', xiao: '小', xiu: '休', xian: '先', xin: '新', xiang: '想', xing: '行', xiong: '胸', xue: '学', xuan: '选', xun: '训',
  zha: '扎', zhe: '这', zhi: '知', zhu: '主', zhai: '摘', zhao: '找', zhou: '周', zhan: '站', zhen: '真', zhang: '张', zheng: '正', zhong: '中', zhua: '抓', zhuo: '桌', zhui: '追', zhuan: '专', zhun: '准', zhuang: '装',
  cha: '茶', che: '车', chi: '吃', chu: '出', chai: '拆', chao: '超', chou: '抽', chan: '产', chen: '晨', chang: '长', cheng: '成', chong: '充', chuo: '戳', chui: '吹', chuan: '传', chun: '春', chuang: '窗',
  sha: '沙', she: '设', shi: '时', shu: '书', shai: '晒', shao: '少', shou: '手', shan: '山', shen: '深', shang: '上', sheng: '生', shua: '刷', shuo: '说', shuai: '帅', shui: '水', shuan: '栓', shun: '顺', shuang: '双',
  re: '热', ri: '日', ru: '如', rao: '绕', rou: '肉', ran: '然', ren: '人', rang: '让', reng: '仍', rong: '容', ruo: '若', rui: '锐', ruan: '软', run: '润',
  za: '杂', ze: '则', zi: '字', zu: '组', zai: '在', zei: '贼', zao: '早', zou: '走', zan: '赞', zen: '怎', zang: '脏', zeng: '增', zong: '总', zuo: '做', zui: '最', zuan: '钻', zun: '尊',
  ca: '擦', ce: '测', ci: '词', cu: '粗', cai: '才', cao: '草', cou: '凑', can: '参', cen: '岑', cang: '藏', ceng: '层', cong: '从', cuo: '错', cui: '脆', cuan: '窜', cun: '存',
  sa: '撒', se: '色', si: '思', su: '速', sai: '赛', sao: '扫', sou: '搜', san: '三', sen: '森', sang: '桑', seng: '僧', song: '送', suo: '所', sui: '随', suan: '算', sun: '损',
  yi: '一', ya: '呀', ye: '也', yao: '要', you: '有', yan: '言', yin: '音', yang: '样', ying: '英', yong: '用', yu: '鱼', yue: '月', yuan: '远', yun: '云',
  wu: '五', wa: '瓦', wo: '我', wai: '外', wei: '为', wan: '完', wen: '问', wang: '网', weng: '翁',
  a: '啊', o: '哦', e: '鹅', ai: '爱', ei: '诶', ao: '奥', ou: '欧', an: '安', en: '恩', ang: '昂', er: '二',
};

export type CombineResult = {
  valid: boolean;
  base: string;
  marked: string;
  sampleHanzi: string;
  ruleZh: string;
  ruleEn: string;
};

export function combineSyllable(initial: string, final: string, tone: 1 | 2 | 3 | 4): CombineResult {
  const fNorm = final.replace(/ü/g, 'v');
  let base = '';
  let ruleZh = '常规两拼音节：前音轻短后音重，两音相连猛一碰。';
  let ruleEn = 'Standard combination: quick initial blended smoothly into the final.';

  if (!initial) {
    if (fNorm === 'i') base = 'yi';
    else if (fNorm === 'u') base = 'wu';
    else if (fNorm === 'v') {
      base = 'yu';
      ruleZh = 'ü 自成音节：前面加 y 并去掉两点，写作 yu。';
      ruleEn = 'Standalone ü takes y and drops both dots -> yu.';
    } else if (fNorm === 'ie') base = 'ye';
    else if (fNorm === 've') {
      base = 'yue';
      ruleZh = 'üe 自成音节：前面加 y 并去掉两点，写作 yue。';
      ruleEn = 'Standalone üe takes y and drops both dots -> yue.';
    } else if (fNorm === 'in') base = 'yin';
    else if (fNorm === 'ing') base = 'ying';
    else if (fNorm === 'vn') {
      base = 'yun';
      ruleZh = 'ün 自成音节：前面加 y 并去掉两点，写作 yun。';
      ruleEn = 'Standalone ün takes y and drops both dots -> yun.';
    } else {
      base = fNorm;
    }
  } else if ((initial === 'j' || initial === 'q' || initial === 'x' || initial === 'y') && fNorm.startsWith('v')) {
    base = initial + 'u' + fNorm.slice(1);
    ruleZh = `核心规则：${initial} 遇到 ${final} 时去掉两点（写作 ${base}），但仍发 ü 音！`;
    ruleEn = `Key rule: ${initial} + ${final} drops the two dots (${base}), yet still sounds like ü.`;
  } else if (initial === 'y' && fNorm.startsWith('i')) {
    base = 'y' + fNorm;
    ruleZh = `零声母隔音规则：y + ${final} 写作 ${base}。`;
    ruleEn = `Leading y spelling rule: y + ${final} -> ${base}.`;
  } else if (initial === 'w' && fNorm === 'u') {
    base = 'wu';
  } else if (initial === 'w' && (fNorm === 'ui' || fNorm === 'un')) {
    base = fNorm === 'ui' ? 'wei' : 'wen';
    ruleZh = `还原规则：零声母时 ${final} 还原完整拼写 ${base}。`;
    ruleEn = `Zero-initial restoration: ${final} expands to ${base}.`;
  } else {
    base = initial + fNorm;
    if (fNorm === 'ui' || fNorm === 'iu') {
      ruleZh = '标调口诀：i u 并列标在后，声调永远落在后一个元音上。';
      ruleEn = 'Tone rule: when i and u appear together, mark the second letter.';
    } else if ((initial === 'n' || initial === 'l') && fNorm.startsWith('v')) {
      ruleZh = `打字提示：${initial} 与 ${final} 相拼保留两点，电脑/手机输入法里用 v 代替 ü（如 ${base}）。`;
      ruleEn = `Typing tip: ${initial} + ${final} keeps the dots; type "v" on a QWERTY keyboard (${base}).`;
    }
  }

  const valid = VALID_SYLLABLES.has(base);
  if (!valid) {
    return {
      valid: false,
      base,
      marked: base.replace(/v/g, 'ü'),
      sampleHanzi: '',
      ruleZh: `普通话里没有「${initial || '零声母'} + ${final}」这个合法音节，试试换一个韵母或声母。`,
      ruleEn: `"${initial || 'zero'} + ${final}" is not a valid Mandarin syllable. Try another pairing.`,
    };
  }

  return {
    valid: true,
    base,
    marked: applyTone(base, tone),
    sampleHanzi: SYLLABLE_SAMPLES[base] || '',
    ruleZh,
    ruleEn,
  };
}

export type Diagnosis = {
  correct: boolean;
  category: 'ok' | 'tone' | 'retroflex' | 'nasal' | 'nl' | 'u_dots' | 'spelling';
  feedbackZh: string;
  feedbackEn: string;
};

export function diagnoseListenAnswer(
  rawInput: string,
  target: { base: string; tone: 1 | 2 | 3 | 4; marked: string },
): Diagnosis {
  const parsed = parsePinyinInput(rawInput);
  if (!parsed.base) {
    return {
      correct: false,
      category: 'spelling',
      feedbackZh: '请先输入拼音和声调数字（例如 ma3 或 lv4）。',
      feedbackEn: 'Type pinyin plus tone number (e.g. ma3 or lv4).',
    };
  }

  // Exact match
  if (parsed.base === target.base && parsed.tone === target.tone) {
    return {
      correct: true,
      category: 'ok',
      feedbackZh: `准确！读作 ${target.marked}`,
      feedbackEn: `Spot on! ${target.marked}`,
    };
  }

  // Special helpful rule diagnosis: j/q/x/y + v instead of u
  if (
    /^[jqxy]v/.test(parsed.base) &&
    parsed.base.replace(/^([jqxy])v/, '$1u') === target.base
  ) {
    return {
      correct: false,
      category: 'u_dots',
      feedbackZh: `发音听对了！但注意规则：j / q / x / y 与 ü 相拼时去掉两点，直接写 ${target.base}${target.tone}（${target.marked}）。`,
      feedbackEn: `You heard it right! Remember j/q/x/y drop the dots on ü -> write ${target.base}${target.tone} (${target.marked}).`,
    };
  }

  // Forgot v for n/l + ü
  if (/^[nl]u/.test(parsed.base) && parsed.base.replace(/^([nl])u/, '$1v') === target.base) {
    return {
      correct: false,
      category: 'u_dots',
      feedbackZh: `这是圆唇 ü 音不是 u！在 n / l 后面要保留两点，键盘用 v 输入：${target.base}${target.tone}（${target.marked}）。`,
      feedbackEn: `That vowel is ü, not u! After n/l, type v for ü -> ${target.base}${target.tone} (${target.marked}).`,
    };
  }

  // Right spelling, wrong or missing tone
  if (parsed.base === target.base) {
    return {
      correct: false,
      category: 'tone',
      feedbackZh: parsed.tone
        ? `拼写全对，但声调是第 ${target.tone} 声（${target.marked}），不是第 ${parsed.tone} 声。`
        : `拼写对了！别忘了在末尾加上声调数字 ${target.tone}（${target.marked}）。`,
      feedbackEn: parsed.tone
        ? `Spelling is right, but it is tone ${target.tone} (${target.marked}), not tone ${parsed.tone}.`
        : `Right spelling! Add tone number ${target.tone} (${target.marked}).`,
    };
  }

  // Retroflex z/zh, c/ch, s/sh confusion
  const stripH = (s: string) => s.replace(/^([zcs])h/, '$1');
  if (stripH(parsed.base) === stripH(target.base)) {
    const targetIsRetro = /^[zcs]h/.test(target.base);
    return {
      correct: false,
      category: 'retroflex',
      feedbackZh: targetIsRetro
        ? `平翘舌混淆：正确答案是翘舌音 ${target.marked}（舌尖微微上卷）。`
        : `平翘舌混淆：正确答案是平舌音 ${target.marked}（舌尖平伸轻抵齿背）。`,
      feedbackEn: targetIsRetro
        ? `Retroflex check: curl the tongue tip for ${target.marked}.`
        : `Flat-tongue check: keep the tongue flat for ${target.marked}.`,
    };
  }

  // Front vs back nasal confusion
  const stripG = (s: string) => s.replace(/ng$/, 'n');
  if (stripG(parsed.base) === stripG(target.base)) {
    const targetIsBack = target.base.endsWith('ng');
    return {
      correct: false,
      category: 'nasal',
      feedbackZh: targetIsBack
        ? `前后鼻音混淆：这是后鼻音 ${target.marked}（舌根后抬，共鸣更浑厚）。`
        : `前后鼻音混淆：这是前鼻音 ${target.marked}（舌尖轻抵上齿龈收尾）。`,
      feedbackEn: targetIsBack
        ? `Nasal check: back nasal -ng for ${target.marked}.`
        : `Nasal check: front nasal -n for ${target.marked}.`,
    };
  }

  // n vs l confusion
  if (
    /^[nl]/.test(parsed.base) &&
    /^[nl]/.test(target.base) &&
    parsed.base.slice(1) === target.base.slice(1)
  ) {
    return {
      correct: false,
      category: 'nl',
      feedbackZh: target.base.startsWith('n')
        ? `n / l 混淆：这是鼻音 ${target.marked}（气流走鼻腔）。`
        : `n / l 混淆：这是边音 ${target.marked}（气流从舌两侧出）。`,
      feedbackEn: target.base.startsWith('n')
        ? `n/l check: nasal n for ${target.marked}.`
        : `n/l check: lateral l for ${target.marked}.`,
    };
  }

  return {
    correct: false,
    category: 'spelling',
    feedbackZh: `正确答案是 ${target.marked}（可输入 ${target.base}${target.tone}），建议再听一遍对比差异。`,
    feedbackEn: `Answer is ${target.marked} (type ${target.base}${target.tone}). Replay and compare.`,
  };
}
