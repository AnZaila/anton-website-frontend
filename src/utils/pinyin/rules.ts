import { getAllToneSamples, getToneSample } from './toneSamples';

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

export type CombineResult = {
  valid: boolean;
  base: string;
  marked: string;
  sampleHanzi: string;
  /** All 4 tones [1, 2, 3, 4] for side-by-side comparison */
  toneSamples: [string, string, string, string];
  ruleZh: string;
  ruleEn: string;
};

export function combineSyllable(
  initial: string,
  final: string,
  tone: 1 | 2 | 3 | 4,
  medial: '' | 'i' | 'u' | 'ü' = '',
): CombineResult {
  const fNorm = final.replace(/ü/g, 'v');
  const mNorm = medial.replace(/ü/g, 'v');
  const rhyme = mNorm ? `${mNorm}${fNorm}` : fNorm;
  let base = '';
  let ruleZh = mNorm
    ? `三拼音节（声轻介快韵母响）：${initial || '零声母'} + 介母 ${medial} + ${final} 快速连读。`
    : '常规两拼音节：前音轻短后音重，两音相连猛一碰。';
  let ruleEn = mNorm
    ? `Three-part syllable: quick initial + medial ${medial} + main final ${final}.`
    : 'Standard combination: quick initial blended smoothly into the final.';

  if (!initial) {
    if (rhyme === 'i') base = 'yi';
    else if (rhyme === 'u') base = 'wu';
    else if (rhyme === 'v') {
      base = 'yu';
      ruleZh = 'ü 自成音节：前面加 y 并去掉两点，写作 yu。';
      ruleEn = 'Standalone ü takes y and drops both dots -> yu.';
    } else if (rhyme === 'ie') base = 'ye';
    else if (rhyme === 've') {
      base = 'yue';
      ruleZh = 'üe 自成音节：前面加 y 并去掉两点，写作 yue。';
      ruleEn = 'Standalone üe takes y and drops both dots -> yue.';
    } else if (rhyme === 'van') {
      base = 'yuan';
      ruleZh = 'üan 自成音节：前面加 y 并去掉两点，写作 yuan。';
      ruleEn = 'Standalone üan takes y and drops both dots -> yuan.';
    } else if (rhyme === 'in') base = 'yin';
    else if (rhyme === 'ing') base = 'ying';
    else if (rhyme === 'vn') {
      base = 'yun';
      ruleZh = 'ün 自成音节：前面加 y 并去掉两点，写作 yun。';
      ruleEn = 'Standalone ün takes y and drops both dots -> yun.';
    } else if (mNorm === 'i' && fNorm) {
      base = `y${fNorm}`;
      ruleZh = `零声母隔音规则：i 开头韵母自成音节时，把 i 改写为 y（${base}）。`;
      ruleEn = `Zero-initial rule: leading i becomes y -> ${base}.`;
    } else if (mNorm === 'u' && fNorm) {
      base = `w${fNorm}`;
      ruleZh = `零声母隔音规则：u 开头韵母自成音节时，把 u 改写为 w（${base}）。`;
      ruleEn = `Zero-initial rule: leading u becomes w -> ${base}.`;
    } else {
      base = rhyme;
    }
  } else if ((initial === 'j' || initial === 'q' || initial === 'x' || initial === 'y') && rhyme.startsWith('v')) {
    base = initial + 'u' + rhyme.slice(1);
    ruleZh = `核心规则：${initial} 遇到 ${medial || final} 时去掉两点（写作 ${base}），但仍发 ü 音！`;
    ruleEn = `Key rule: ${initial} + ${medial || final} drops the two dots (${base}), yet still sounds like ü.`;
  } else if (initial === 'y' && rhyme.startsWith('i')) {
    base = 'y' + rhyme;
    ruleZh = `零声母隔音规则：y + ${rhyme} 写作 ${base}。`;
    ruleEn = `Leading y spelling rule: y + ${rhyme} -> ${base}.`;
  } else if (initial === 'w' && rhyme === 'u') {
    base = 'wu';
  } else if (initial === 'w' && (rhyme === 'ui' || rhyme === 'un')) {
    base = rhyme === 'ui' ? 'wei' : 'wen';
    ruleZh = `还原规则：零声母时 ${rhyme} 还原完整拼写 ${base}。`;
    ruleEn = `Zero-initial restoration: ${rhyme} expands to ${base}.`;
  } else {
    base = initial + rhyme;
    if (rhyme === 'ui' || rhyme === 'iu') {
      ruleZh = '标调口诀：i u 并列标在后，声调永远落在后一个元音上。';
      ruleEn = 'Tone rule: when i and u appear together, mark the second letter.';
    } else if ((initial === 'n' || initial === 'l') && rhyme.startsWith('v')) {
      ruleZh = `打字提示：${initial} 与 ${medial || final} 相拼保留两点，电脑/手机输入法里用 v 代替 ü（如 ${base}）。`;
      ruleEn = `Typing tip: ${initial} + ${medial || final} keeps the dots; type "v" on a QWERTY keyboard (${base}).`;
    }
  }

  const valid = VALID_SYLLABLES.has(base);
  if (!valid) {
    const comboLabel = [initial || '零声母', medial, final].filter(Boolean).join(' + ');
    return {
      valid: false,
      base,
      marked: base.replace(/v/g, 'ü'),
      sampleHanzi: '',
      toneSamples: ['', '', '', ''],
      ruleZh: `普通话里没有「${comboLabel}」这个合法音节，试试调整声母、介母或韵母。`,
      ruleEn: `"${comboLabel}" is not a valid Mandarin syllable. Try another pairing.`,
    };
  }

  return {
    valid: true,
    base,
    marked: applyTone(base, tone),
    sampleHanzi: getToneSample(base, tone),
    toneSamples: getAllToneSamples(base),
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

/**
 * Splits a multi-syllable user input like "lv3 you2", "lv3you2", or "lǚ yóu"
 * into individual syllable tokens for word-level dictation diagnosis.
 */
export function splitPinyinTokens(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (/\s+/.test(trimmed)) {
    return trimmed.split(/\s+/).filter(Boolean);
  }
  // Support compact numbered input like "lv3you2" or "bei3jing1"
  const numbered = trimmed.match(/[a-zA-ZüÜāáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ]+[1-5]/g);
  if (numbered && numbered.length > 1) return numbered;
  return [trimmed];
}

export function previewMultiPinyin(raw: string): string {
  const parts = splitPinyinTokens(raw);
  if (parts.length === 0) return '';
  return parts.map((p) => parsePinyinInput(p).marked).join(' ');
}

export function diagnoseWordListenAnswer(
  rawInput: string,
  syllables: { base: string; tone: 1 | 2 | 3 | 4; marked: string }[],
): Diagnosis {
  if (syllables.length === 1) {
    return diagnoseListenAnswer(rawInput, syllables[0]);
  }
  const tokens = splitPinyinTokens(rawInput);
  const fullMarked = syllables.map((s) => s.marked).join(' ');
  const fullCode = syllables.map((s) => `${s.base}${s.tone}`).join(' ');

  if (tokens.length !== syllables.length) {
    return {
      correct: false,
      category: 'spelling',
      feedbackZh: `这个词有 ${syllables.length} 个音节，请用空格或声调数字隔开输入（例如：${fullCode} → ${fullMarked}）。`,
      feedbackEn: `This word has ${syllables.length} syllables. Separate with spaces or tone numbers (e.g. ${fullCode}).`,
    };
  }

  for (let i = 0; i < syllables.length; i += 1) {
    const sub = diagnoseListenAnswer(tokens[i], syllables[i]);
    if (!sub.correct) {
      return {
        correct: false,
        category: sub.category,
        feedbackZh: `第 ${i + 1} 个字有误：${sub.feedbackZh}（完整答案：${fullMarked}）`,
        feedbackEn: `Syllable ${i + 1}: ${sub.feedbackEn} (Full: ${fullMarked})`,
      };
    }
  }

  return {
    correct: true,
    category: 'ok',
    feedbackZh: `全词完全正确！${fullMarked}`,
    feedbackEn: `Perfect word! ${fullMarked}`,
  };
}
