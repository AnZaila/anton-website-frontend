export type LessonTeachStep = {
  kind: 'teach';
  id: string;
  titleZh: string;
  titleEn: string;
  bodyZh: string;
  bodyEn: string;
  /** Audio cards shown in this teaching slide */
  cards: {
    pinyin: string;
    hanzi: string;
    glossZh: string;
    glossEn: string;
    speechText?: string;
    tone?: 1 | 2 | 3 | 4 | 5;
    noteZh?: string;
    noteEn?: string;
  }[];
  ruleBoxZh?: string;
  ruleBoxEn?: string;
};

export type LessonChoiceStep = {
  kind: 'choice';
  id: string;
  promptZh: string;
  promptEn: string;
  speechText: string;
  hanziHint?: string;
  options: { label: string; sub?: string; value: string }[];
  answer: string;
  explainZh: string;
  explainEn: string;
};

export type LessonTypeStep = {
  kind: 'type';
  id: string;
  promptZh: string;
  promptEn: string;
  speechText: string;
  hanzi: string;
  glossZh: string;
  glossEn: string;
  /** Normalized base + tone number e.g. 'ma3' or 'lv4' */
  answerCanonical: string;
  answerBase: string;
  answerTone: 1 | 2 | 3 | 4;
  answerMarked: string;
};

export type LessonStep = LessonTeachStep | LessonChoiceStep | LessonTypeStep;

export type PinyinLesson = {
  id: string;
  unitId: string;
  order: number;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  minutes: number;
  xpReward: number;
  /** Symbol IDs unlocked/mastered upon finishing */
  symbolIds: string[];
  steps: LessonStep[];
};

export type PinyinUnit = {
  id: string;
  order: number;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  accent: 'coral' | 'jade' | 'amber' | 'cobalt';
};

export const PINYIN_UNITS: PinyinUnit[] = [
  {
    id: 'unit-1',
    order: 1,
    titleZh: '第一单元 · 声调与核心元音',
    titleEn: 'Unit 1 · Tones & Core Vowels',
    descZh: '先掌握普通话最核心的 4 个声调与 6 个单韵母，建立听感骨架。',
    descEn: 'Build your ear around the 4 Mandarin tones and 6 core single vowels.',
    accent: 'coral',
  },
  {
    id: 'unit-2',
    order: 2,
    titleZh: '第二单元 · 常用声母与 ü 规则',
    titleEn: 'Unit 2 · Everyday Initials & ü Rules',
    descZh: '攻克高频声母、n/l 鼻边音，以及成人最容易写错的 j/q/x/y + ü 去点规则。',
    descEn: 'Master high-frequency initials, n/l contrast, and the j/q/x/y + ü dot rule.',
    accent: 'jade',
  },
  {
    id: 'unit-3',
    order: 3,
    titleZh: '第三单元 · 平翘舌与复韵母',
    titleEn: 'Unit 3 · Retroflex & Compound Finals',
    descZh: '分辨 z/zh、c/ch、s/sh 与常见复韵母，彻底告别“平翘舌不分”。',
    descEn: 'Separate z/zh, c/ch, s/sh and smooth compound vowel glides.',
    accent: 'amber',
  },
  {
    id: 'unit-4',
    order: 4,
    titleZh: '第四单元 · 前后鼻音与打字实战',
    titleEn: 'Unit 4 · Nasals & Everyday Words',
    descZh: '突破 in/ing、en/eng 前后鼻音与整体认读音节，打通拼音打字最后一公里。',
    descEn: 'Nail front vs back nasals and whole syllables for fluent daily typing.',
    accent: 'cobalt',
  },
];

export const PINYIN_LESSONS: PinyinLesson[] = [
  {
    id: 'tones',
    unitId: 'unit-1',
    order: 1,
    titleZh: '四声与轻声：听懂音高走势',
    titleEn: 'The 4 Tones & Pitch Contours',
    subtitleZh: '一声平、二声扬、三声拐弯、四声降，10 分钟听清声调差别',
    subtitleEn: 'Hear high, rising, dipping, and falling tones in real words',
    minutes: 4,
    xpReward: 40,
    symbolIds: ['a', 'o', 'e'],
    steps: [
      {
        kind: 'teach',
        id: 'tones-intro',
        titleZh: '普通话的四个基本声调',
        titleEn: 'Four Core Pitch Contours',
        bodyZh: '同一个音节 ma，声调不同意思就完全不同。点击每张卡片听示范并跟着默念音高走向：',
        bodyEn: 'The same syllable ma changes meaning completely with pitch. Tap each card to listen:',
        cards: [
          { pinyin: 'mā', hanzi: '妈', glossZh: '妈妈', glossEn: 'mother', tone: 1, noteZh: '高而平 (55)', noteEn: 'High level' },
          { pinyin: 'má', hanzi: '麻', glossZh: '发麻', glossEn: 'numb', tone: 2, noteZh: '干脆上扬 (35)', noteEn: 'Rising' },
          { pinyin: 'mǎ', hanzi: '马', glossZh: '骑马', glossEn: 'horse', tone: 3, noteZh: '低沉拐弯 (214)', noteEn: 'Dipping' },
          { pinyin: 'mà', hanzi: '骂', glossZh: '责骂', glossEn: 'scold', tone: 4, noteZh: '干脆下降 (51)', noteEn: 'Falling' },
        ],
        ruleBoxZh: '标调顺口溜：有 a 找 a，没 a 找 o e；i u 并列标在后（如 liú、guì）。',
        ruleBoxEn: 'Tone-mark rule: prefer a, then o/e; when i and u appear together, mark the second one.',
      },
      {
        kind: 'choice',
        id: 'tones-q1',
        promptZh: '听发音，选出你听到的声调：',
        promptEn: 'Listen and pick the matching tone:',
        speechText: '马',
        hanziHint: '马 (horse)',
        options: [
          { label: 'mā', sub: '一声', value: 'ma1' },
          { label: 'má', sub: '二声', value: 'ma2' },
          { label: 'mǎ', sub: '三声', value: 'ma3' },
          { label: 'mà', sub: '四声', value: 'ma4' },
        ],
        answer: 'ma3',
        explainZh: '“马”是三声 mǎ，音高先沉到喉底再微微上挑。',
        explainEn: '"马" is 3rd tone mǎ, dipping low before a slight rise.',
      },
      {
        kind: 'choice',
        id: 'tones-q2',
        promptZh: '听发音，辨别这组日常词的声调：',
        promptEn: 'Listen and choose the correct tone:',
        speechText: '爸',
        options: [
          { label: 'bā', sub: '一声 · 八', value: 'ba1' },
          { label: 'bá', sub: '二声 · 拔', value: 'ba2' },
          { label: 'bǎ', sub: '三声 · 把', value: 'ba3' },
          { label: 'bà', sub: '四声 · 爸', value: 'ba4' },
        ],
        answer: 'ba4',
        explainZh: '“爸”是四声 bà，音高从高处干脆利落降到底。',
        explainEn: '"爸" is 4th tone bà, dropping sharply from high to low.',
      },
      {
        kind: 'type',
        id: 'tones-q3',
        promptZh: '试着听音写出拼音（字母 + 声调数字，如 ma1）：',
        promptEn: 'Listen and type pinyin + tone number (e.g. ma1):',
        speechText: '妈',
        hanzi: '妈',
        glossZh: '妈妈',
        glossEn: 'mother',
        answerCanonical: 'ma1',
        answerBase: 'ma',
        answerTone: 1,
        answerMarked: 'mā',
      },
    ],
  },
  {
    id: 'single-vowels',
    unitId: 'unit-1',
    order: 2,
    titleZh: '六个单韵母与 v 键秘密',
    titleEn: '6 Single Vowels & the v Key',
    subtitleZh: 'a o e i u ü 开口度对比，提前记住打字时 ü 要按键盘 v',
    subtitleEn: 'Mouth shape for a o e i u ü, plus typing ü with the v key',
    minutes: 5,
    xpReward: 45,
    symbolIds: ['a', 'o', 'e', 'i', 'u', 'ü'],
    steps: [
      {
        kind: 'teach',
        id: 'sv-1',
        titleZh: 'a · o · e：开口大小决定发音',
        titleEn: 'a · o · e: Jaw & Lip Shape',
        bodyZh: '普通话 6 个单韵母是所有音节的骨架。先感受前三个元音的口型变化：',
        bodyEn: 'These six vowels are the backbone of Mandarin syllables. Start with the first three:',
        cards: [
          { pinyin: 'ā', hanzi: '啊', glossZh: '张大嘴', glossEn: 'wide open', speechText: '啊', tone: 1 },
          { pinyin: 'ō', hanzi: '喔', glossZh: '圆唇发 o', glossEn: 'rounded lips', speechText: '喔', tone: 1 },
          { pinyin: 'ē', hanzi: '鹅', glossZh: '嘴角向两侧扁平', glossEn: 'flat, unrounded', speechText: '阿鹅', tone: 2 },
        ],
      },
      {
        kind: 'teach',
        id: 'sv-2',
        titleZh: 'i · u · ü：特别注意 ü 的口型与键位',
        titleEn: 'i · u · ü: Rounded ü & Typing with v',
        bodyZh: '发 i 时保持舌位不动，把嘴唇向前撮圆成小圆孔，自然就发出了 ü。',
        bodyEn: 'Say i, keep your tongue still, and round your lips tightly to produce ü.',
        cards: [
          { pinyin: 'yī', hanzi: '衣', glossZh: '嘴角拉开', glossEn: 'spread lips', speechText: '衣', tone: 1 },
          { pinyin: 'wū', hanzi: '乌', glossZh: '嘴唇前突', glossEn: 'protruded lips', speechText: '乌', tone: 1 },
          { pinyin: 'yū', hanzi: '鱼', glossZh: '撮圆嘴发 ü', glossEn: 'tightly rounded ü', speechText: '鱼', tone: 2 },
        ],
        ruleBoxZh: '电脑与手机全键盘没有 ü 键：输入“绿、女、旅”时，直接用英文字母 v 代替 ü（如 lv、nv）。',
        ruleBoxEn: 'Keyboards have no ü key: type v instead of ü for lǜ (lv) and nǚ (nv).',
      },
      {
        kind: 'choice',
        id: 'sv-q1',
        promptZh: '听发音，选出正确的韵母与声调：',
        promptEn: 'Listen and select the matching syllable:',
        speechText: '绿',
        hanziHint: '绿 (green)',
        options: [
          { label: 'lù', sub: '路', value: 'lu4' },
          { label: 'lǜ', sub: '绿', value: 'lv4' },
          { label: 'lì', sub: '力', value: 'li4' },
          { label: 'lè', sub: '乐', value: 'le4' },
        ],
        answer: 'lv4',
        explainZh: '“绿”的韵母是 ü（四声），键盘上用 lv4 输入。',
        explainEn: '"绿" uses the rounded vowel ü (4th tone), typed as lv4.',
      },
      {
        kind: 'type',
        id: 'sv-q2',
        promptZh: '听音拼写（提示：ü 请用键盘 v 输入 + 声调数字）：',
        promptEn: 'Listen and type (use v for ü + tone number):',
        speechText: '女',
        hanzi: '女',
        glossZh: '女性',
        glossEn: 'female',
        answerCanonical: 'nv3',
        answerBase: 'nv',
        answerTone: 3,
        answerMarked: 'nǚ',
      },
    ],
  },
  {
    id: 'initials-1',
    unitId: 'unit-2',
    order: 3,
    titleZh: '高频声母与 n / l 分辨',
    titleEn: 'Core Initials & n / l Contrast',
    subtitleZh: 'b p m f / d t n l / g k h 送气与鼻边音一次理清',
    subtitleEn: 'Aspiration pairs and the classic n vs l distinction',
    minutes: 5,
    xpReward: 50,
    symbolIds: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h'],
    steps: [
      {
        kind: 'teach',
        id: 'i1-1',
        titleZh: '不送气 vs 送气：放一张纸在嘴前感受',
        titleEn: 'Unaspirated vs Aspirated Pairs',
        bodyZh: 'b/p、d/t、g/k 最大的区别是“送气强度”：发 p、t、k 时有明显气流冲出，而 b、d、g 气流非常轻。',
        bodyEn: 'The key contrast in b/p, d/t, g/k is a puff of air: p, t, k release a strong burst; b, d, g do not.',
        cards: [
          { pinyin: 'bā / pā', hanzi: '八 / 趴', glossZh: 'b 轻 · p 送气', glossEn: 'b soft · p puff', speechText: '八，趴' },
          { pinyin: 'dà / tā', hanzi: '大 / 他', glossZh: 'd 轻 · t 送气', glossEn: 'd soft · t puff', speechText: '大，他' },
          { pinyin: 'gē / kè', hanzi: '哥 / 课', glossZh: 'g 轻 · k 送气', glossEn: 'g soft · k puff', speechText: '哥，课' },
        ],
      },
      {
        kind: 'teach',
        id: 'i1-2',
        titleZh: '攻克 n / l 鼻边音混淆',
        titleEn: 'Fixing n vs l Confusion',
        bodyZh: '很多南方学习者容易混淆 n 和 l。一个小技巧：捏住鼻子发 n 会明显发闷，发 l 则完全不受影响！',
        bodyEn: 'Pinch your nose: n feels blocked because airflow exits through the nose, while l flows freely around the tongue.',
        cards: [
          { pinyin: 'nán', hanzi: '南', glossZh: '鼻腔共鸣', glossEn: 'nasal airflow', speechText: '南', tone: 2 },
          { pinyin: 'lán', hanzi: '蓝', glossZh: '舌两侧出气', glossEn: 'lateral airflow', speechText: '蓝', tone: 2 },
          { pinyin: 'nǐ', hanzi: '你', glossZh: '高频词', glossEn: 'you', speechText: '你', tone: 3 },
          { pinyin: 'lǐ', hanzi: '理', glossZh: '道理', glossEn: 'reason', speechText: '理', tone: 3 },
        ],
      },
      {
        kind: 'choice',
        id: 'i1-q1',
        promptZh: '听发音，分辨是鼻音 n 还是边音 l：',
        promptEn: 'Listen: is this nasal n or lateral l?',
        speechText: '蓝',
        options: [
          { label: 'nán', sub: '南', value: 'nan2' },
          { label: 'lán', sub: '蓝', value: 'lan2' },
          { label: 'nǎn', sub: '腩', value: 'nan3' },
          { label: 'lǎn', sub: '懒', value: 'lan3' },
        ],
        answer: 'lan2',
        explainZh: '“蓝”读 lán（边音 l + 二声），气流从舌两侧自然滑出。',
        explainEn: '"蓝" is lán (lateral l + 2nd tone).',
      },
      {
        kind: 'type',
        id: 'i1-q2',
        promptZh: '听音写出完整拼音 + 声调数字：',
        promptEn: 'Listen and type pinyin + tone number:',
        speechText: '课',
        hanzi: '课',
        glossZh: '课程',
        glossEn: 'lesson',
        answerCanonical: 'ke4',
        answerBase: 'ke',
        answerTone: 4,
        answerMarked: 'kè',
      },
    ],
  },
  {
    id: 'initials-2-udots',
    unitId: 'unit-2',
    order: 4,
    titleZh: 'j q x 与 ü 去点铁律',
    titleEn: 'j q x & the ü Dot-Drop Rule',
    subtitleZh: '彻底搞懂为什么“去”写 qu 而不是 qv，却依然读 ü',
    subtitleEn: 'Why "去" is spelled qu (not qv) while still pronounced with ü',
    minutes: 5,
    xpReward: 55,
    symbolIds: ['j', 'q', 'x', 'y', 'w'],
    steps: [
      {
        kind: 'teach',
        id: 'jqx-1',
        titleZh: 'j q x 从不和 u 相拼，只和 ü 相拼',
        titleEn: 'j q x Never Pair with Plain u',
        bodyZh: '记住这一条核心规律：j、q、x、y 永远不和 u 拼，所以它们后面见到 u，本质都是 ü 去掉了两点！',
        bodyEn: 'Because j, q, x, y never combine with u, any u written after them is always ü with its dots removed.',
        cards: [
          { pinyin: 'jù', hanzi: '句', glossZh: 'j + ü → ju', glossEn: 'sentence', speechText: '句', tone: 4 },
          { pinyin: 'qù', hanzi: '去', glossZh: 'q + ü → qu', glossEn: 'go', speechText: '去', tone: 4 },
          { pinyin: 'xué', hanzi: '学', glossZh: 'x + üe → xue', glossEn: 'learn', speechText: '学', tone: 2 },
          { pinyin: 'yú', hanzi: '鱼', glossZh: 'y + ü → yu', glossEn: 'fish', speechText: '鱼', tone: 2 },
        ],
        ruleBoxZh: '对比记忆：n / l 后面 u 和 ü 都能拼，必须保留两点（打字按 v：lǜ、nǚ）；j / q / x / y 后面直接打 u（ju、qu、xu、yu）。',
        ruleBoxEn: 'After n/l keep the dots (type v: lv, nv). After j/q/x/y always drop the dots (type u: ju, qu, xu, yu).',
      },
      {
        kind: 'choice',
        id: 'jqx-q1',
        promptZh: '下面哪一个“学习”的“学”拼写完全规范？',
        promptEn: 'Which spelling for "学" (learn) follows standard Pinyin rules?',
        speechText: '学',
        hanziHint: '学 (learn)',
        options: [
          { label: 'xué', sub: 'x + üe 去掉两点', value: 'xue2' },
          { label: 'xüé', sub: '保留两点', value: 'xve2' },
          { label: 'shué', sub: '声母错误', value: 'shue2' },
          { label: 'xuě', sub: '三声 · 雪', value: 'xue3' },
        ],
        answer: 'xue2',
        explainZh: 'x 与 üe 相拼时必须去掉两点，写作 xué。',
        explainEn: 'x drops the dots on üe, so the standard spelling is xué.',
      },
      {
        kind: 'type',
        id: 'jqx-q2',
        promptZh: '听音写出规范拼音（注意去点规则）：',
        promptEn: 'Listen and type the standard spelling:',
        speechText: '去',
        hanzi: '去',
        glossZh: '过去 / 出发',
        glossEn: 'go',
        answerCanonical: 'qu4',
        answerBase: 'qu',
        answerTone: 4,
        answerMarked: 'qù',
      },
      {
        kind: 'type',
        id: 'jqx-q3',
        promptZh: '再来一个对比题！听音写出规范拼音：',
        promptEn: 'Contrast check! Listen and type:',
        speechText: '旅',
        hanzi: '旅',
        glossZh: '旅游',
        glossEn: 'travel',
        answerCanonical: 'lv3',
        answerBase: 'lv',
        answerTone: 3,
        answerMarked: 'lǚ',
      },
    ],
  },
  {
    id: 'retroflex',
    unitId: 'unit-3',
    order: 5,
    titleZh: '平翘舌突破：z c s vs zh ch sh r',
    titleEn: 'Flat vs Retroflex: z c s / zh ch sh r',
    subtitleZh: '用“舌尖位置”快速分辨四和十、早和找、三和山',
    subtitleEn: 'Use tongue-tip placement to cleanly separate si/shi, zao/zhao, san/shan',
    minutes: 5,
    xpReward: 55,
    symbolIds: ['z', 'c', 's', 'zh', 'ch', 'sh', 'r'],
    steps: [
      {
        kind: 'teach',
        id: 'ret-1',
        titleZh: '平舌音 z c s vs 翘舌音 zh ch sh r',
        titleEn: 'Tongue Tip Forward vs Curled Back',
        bodyZh: '发 z c s 时舌尖平伸轻抵上下齿背，声音偏脆亮；发 zh ch sh r 时舌尖微微上卷抵向硬腭前部，声音更浑厚。',
        bodyEn: 'For z c s keep the tongue tip flat behind the teeth. For zh ch sh r curl the tip gently back toward the hard palate.',
        cards: [
          { pinyin: 'sì / shí', hanzi: '四 / 十', glossZh: '平舌 vs 翘舌', glossEn: '4 vs 10', speechText: '四，十' },
          { pinyin: 'zǎo / zhǎo', hanzi: '早 / 找', glossZh: '早晨 / 寻找', glossEn: 'early / find', speechText: '早，找' },
          { pinyin: 'sān / shān', hanzi: '三 / 山', glossZh: '数字 / 高山', glossEn: 'three / mountain', speechText: '三，山' },
          { pinyin: 'cí / chī', hanzi: '词 / 吃', glossZh: '词语 / 吃饭', glossEn: 'word / eat', speechText: '词，吃' },
        ],
      },
      {
        kind: 'choice',
        id: 'ret-q1',
        promptZh: '听发音，判断是平舌还是翘舌：',
        promptEn: 'Listen: flat tongue or retroflex?',
        speechText: '十',
        options: [
          { label: 'sì', sub: '四', value: 'si4' },
          { label: 'shí', sub: '十', value: 'shi2' },
          { label: 'shì', sub: '是', value: 'shi4' },
          { label: 'sī', sub: '丝', value: 'si1' },
        ],
        answer: 'shi2',
        explainZh: '“十”是翘舌音 shí（二声），舌尖上卷，音高上扬。',
        explainEn: '"十" is retroflex shí (2nd tone).',
      },
      {
        kind: 'type',
        id: 'ret-q2',
        promptZh: '听音写拼音（仔细听有没有 h）：',
        promptEn: 'Listen and type (pay attention to h):',
        speechText: '找',
        hanzi: '找',
        glossZh: '寻找',
        glossEn: 'find',
        answerCanonical: 'zhao3',
        answerBase: 'zhao',
        answerTone: 3,
        answerMarked: 'zhǎo',
      },
      {
        kind: 'type',
        id: 'ret-q3',
        promptZh: '听音写拼音：',
        promptEn: 'Listen and type:',
        speechText: '吃',
        hanzi: '吃',
        glossZh: '吃饭',
        glossEn: 'eat',
        answerCanonical: 'chi1',
        answerBase: 'chi',
        answerTone: 1,
        answerMarked: 'chī',
      },
    ],
  },
  {
    id: 'compound-finals',
    unitId: 'unit-3',
    order: 6,
    titleZh: '复韵母滑音：ai ei ui · ao ou iu',
    titleEn: 'Compound Vowel Glides',
    subtitleZh: '把两个元音连贯滑成一个整体，同时避开 ui / iu 标调陷阱',
    subtitleEn: 'Smooth vowel glides plus the ui / iu tone-placement shortcut',
    minutes: 5,
    xpReward: 55,
    symbolIds: ['ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er'],
    steps: [
      {
        kind: 'teach',
        id: 'cf-1',
        titleZh: '复韵母不是拆成两截，而是顺滑过渡',
        titleEn: 'Glide Smoothly from Start to Finish',
        bodyZh: '发 ai 时从 a 自然滑向 i；发 ao 时从 a 滑向圆唇 u。特别留意 ui (= uei) 与 iu (= iou) 的拼写省写形式：',
        bodyEn: 'Glide seamlessly across the vowels. Note the shortened spellings ui (uei) and iu (iou):',
        cards: [
          { pinyin: 'kāi', hanzi: '开', glossZh: '打开', glossEn: 'open', speechText: '开', tone: 1 },
          { pinyin: 'hǎo', hanzi: '好', glossZh: '你好', glossEn: 'good', speechText: '好', tone: 3 },
          { pinyin: 'guì', hanzi: '贵', glossZh: 'i u 并列标在后', glossEn: 'expensive', speechText: '贵', tone: 4 },
          { pinyin: 'liú', hanzi: '留', glossZh: 'i u 并列标在后', glossEn: 'stay', speechText: '留', tone: 2 },
        ],
        ruleBoxZh: '高频易错点：打字直接敲 gui、liu 即可，不需要补写中间的 e 或 o。',
        ruleBoxEn: 'For typing, always use the compact forms gui and liu directly.',
      },
      {
        kind: 'choice',
        id: 'cf-q1',
        promptZh: '听发音，选出正确的复韵母拼音：',
        promptEn: 'Listen and choose the matching compound final:',
        speechText: '贵',
        hanziHint: '贵 (expensive)',
        options: [
          { label: 'guì', sub: '标在 i 上', value: 'gui4' },
          { label: 'gùi', sub: '标调位置错', value: 'wrong1' },
          { label: 'guài', sub: '怪', value: 'guai4' },
          { label: 'gòu', sub: '够', value: 'gou4' },
        ],
        answer: 'gui4',
        explainZh: 'i 与 u 并列时，声调标在后一个字母上，因此写作 guì。',
        explainEn: 'When i and u are side by side, mark the second vowel: guì.',
      },
      {
        kind: 'type',
        id: 'cf-q2',
        promptZh: '听音写出完整拼音 + 声调：',
        promptEn: 'Listen and type pinyin + tone:',
        speechText: '好',
        hanzi: '好',
        glossZh: '你好',
        glossEn: 'good',
        answerCanonical: 'hao3',
        answerBase: 'hao',
        answerTone: 3,
        answerMarked: 'hǎo',
      },
    ],
  },
  {
    id: 'nasals',
    unitId: 'unit-4',
    order: 7,
    titleZh: '前后鼻音精讲：-n vs -ng',
    titleEn: 'Front (-n) vs Back (-ng) Nasals',
    subtitleZh: '解决成人打字最高频痛点：今/京、新/星、分/风、饭/放',
    subtitleEn: 'Solve the #1 typing pitfall: jin/jing, xin/xing, fen/feng, fan/fang',
    minutes: 5,
    xpReward: 60,
    symbolIds: ['an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'],
    steps: [
      {
        kind: 'teach',
        id: 'ns-1',
        titleZh: '收尾舌位决定前鼻音还是后鼻音',
        titleEn: 'Where Does Your Tongue End?',
        bodyZh: '前鼻音 (-n) 收尾时舌尖顶住上齿龈，口腔收窄；后鼻音 (-ng) 收尾时舌根抬起贴近软腭，鼻腔共鸣更饱满。',
        bodyEn: 'Front -n finishes with the tongue tip touching the upper ridge; back -ng raises the back of the tongue with deeper resonance.',
        cards: [
          { pinyin: 'jīn / jīng', hanzi: '今 / 京', glossZh: '今天 / 北京', glossEn: 'today / capital', speechText: '今，京' },
          { pinyin: 'xīn / xīng', hanzi: '新 / 星', glossZh: '新闻 / 星期', glossEn: 'new / star', speechText: '新，星' },
          { pinyin: 'fēn / fēng', hanzi: '分 / 风', glossZh: '分钟 / 风景', glossEn: 'minute / wind', speechText: '分，风' },
          { pinyin: 'fàn / fàng', hanzi: '饭 / 放', glossZh: '吃饭 / 放假', glossEn: 'meal / put', speechText: '饭，放' },
        ],
      },
      {
        kind: 'choice',
        id: 'ns-q1',
        promptZh: '听发音，分辨前鼻音 (-n) 还是后鼻音 (-ng)：',
        promptEn: 'Listen: front nasal -n or back nasal -ng?',
        speechText: '风',
        options: [
          { label: 'fēn', sub: '分', value: 'fen1' },
          { label: 'fēng', sub: '风', value: 'feng1' },
          { label: 'fèn', sub: '份', value: 'fen4' },
          { label: 'fèng', sub: '凤', value: 'feng4' },
        ],
        answer: 'feng1',
        explainZh: '“风”是后鼻音 fēng（一声），收尾共鸣浑厚。',
        explainEn: '"风" is back nasal fēng (1st tone).',
      },
      {
        kind: 'type',
        id: 'ns-q2',
        promptZh: '听音拼写（注意区分 in / ing）：',
        promptEn: 'Listen and type (in vs ing):',
        speechText: '京',
        hanzi: '京',
        glossZh: '北京',
        glossEn: 'capital',
        answerCanonical: 'jing1',
        answerBase: 'jing',
        answerTone: 1,
        answerMarked: 'jīng',
      },
      {
        kind: 'type',
        id: 'ns-q3',
        promptZh: '听音拼写（注意区分 an / ang）：',
        promptEn: 'Listen and type (an vs ang):',
        speechText: '帮',
        hanzi: '帮',
        glossZh: '帮忙',
        glossEn: 'help',
        answerCanonical: 'bang1',
        answerBase: 'bang',
        answerTone: 1,
        answerMarked: 'bāng',
      },
    ],
  },
  {
    id: 'whole-and-words',
    unitId: 'unit-4',
    order: 8,
    titleZh: '整体认读与实战高频词',
    titleEn: 'Whole Syllables & Practical Words',
    subtitleZh: '掌握 zhi chi shi ri / yi wu yu 等 16 个整体认读，正式过渡到自由打字',
    subtitleEn: 'Master the 16 whole syllables and transition straight into real typing',
    minutes: 5,
    xpReward: 70,
    symbolIds: ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'],
    steps: [
      {
        kind: 'teach',
        id: 'ww-1',
        titleZh: '不需要拼读、直接一口读出的整体音节',
        titleEn: 'Read as One Single Unit',
        bodyZh: '这 16 个音节在普通话里极其高频，不需要拆成声母+韵母去拼，直接记发音和拼写即可：',
        bodyEn: 'Do not split these 16 syllables into parts—learn each as a single spoken & typed unit:',
        cards: [
          { pinyin: 'zhī / shí', hanzi: '知 / 十', glossZh: '知道 / 十点', glossEn: 'know / ten', speechText: '知，十' },
          { pinyin: 'zì / sì', hanzi: '字 / 四', glossZh: '汉字 / 四月', glossEn: 'char / four', speechText: '字，四' },
          { pinyin: 'yuè / yuán', hanzi: '月 / 元', glossZh: '月亮 / 元旦', glossEn: 'month / yuan', speechText: '月，元' },
          { pinyin: 'yīng / yún', hanzi: '应 / 云', glossZh: '应该 / 云端', glossEn: 'should / cloud', speechText: '应，云' },
        ],
        ruleBoxZh: '恭喜！学完这一课，你已经掌握了全部汉语拼音体系。接下来可以去「拼音打字」和「听音写拼音」把知识变成肌肉记忆！',
        ruleBoxEn: 'You now have the full Pinyin map. Head to Pinyin Typing and Listen & Write next to build muscle memory!',
      },
      {
        kind: 'choice',
        id: 'ww-q1',
        promptZh: '听发音，选出对应的整体认读音节：',
        promptEn: 'Listen and select the whole syllable:',
        speechText: '月',
        options: [
          { label: 'yuè', sub: '月', value: 'yue4' },
          { label: 'yè', sub: '夜', value: 'ye4' },
          { label: 'yuán', sub: '元', value: 'yuan2' },
          { label: 'yún', sub: '云', value: 'yun2' },
        ],
        answer: 'yue4',
        explainZh: '“月”是整体认读音节 yuè（四声），由 y + üe 去点写成。',
        explainEn: '"月" is the whole syllable yuè (4th tone).',
      },
      {
        kind: 'type',
        id: 'ww-q2',
        promptZh: '结业挑战！听音写出拼音 + 声调：',
        promptEn: 'Final check! Listen and type pinyin + tone:',
        speechText: '字',
        hanzi: '字',
        glossZh: '打字 / 汉字',
        glossEn: 'character',
        answerCanonical: 'zi4',
        answerBase: 'zi',
        answerTone: 4,
        answerMarked: 'zì',
      },
    ],
  },
];

export function getLessonById(id: string | undefined): PinyinLesson | undefined {
  return PINYIN_LESSONS.find((l) => l.id === id);
}

export function getNextRecommendedLesson(completedIds: string[]): PinyinLesson {
  const done = new Set(completedIds);
  return PINYIN_LESSONS.find((l) => !done.has(l.id)) ?? PINYIN_LESSONS[0];
}
