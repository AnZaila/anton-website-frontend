export type SymbolGroup = 'initial' | 'single-final' | 'compound-final' | 'nasal-final' | 'whole';

export type PinyinSymbol = {
  id: string;
  symbol: string;
  group: SymbolGroup;
  /** Standard Mandarin character read by zh-CN TTS so isolated letters never sound like English */
  speechChar: string;
  tipZh: string;
  tipEn: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleGloss: string;
  confusableWith?: string;
};

export type ToneInfo = {
  tone: 1 | 2 | 3 | 4 | 5;
  nameZh: string;
  nameEn: string;
  mark: string;
  contour: string;
  samplePinyin: string;
  sampleHanzi: string;
  sampleGloss: string;
  tipZh: string;
  tipEn: string;
  /** SVG path inside 0 0 120 56 viewBox */
  svgPath: string;
};

export const TONES: ToneInfo[] = [
  {
    tone: 1,
    nameZh: '一声 · 阴平',
    nameEn: '1st Tone · High Level',
    mark: 'ā',
    contour: '55',
    samplePinyin: 'mā',
    sampleHanzi: '妈',
    sampleGloss: 'mother',
    tipZh: '高而平，音高保持稳定，像持续按住一个高音键。',
    tipEn: 'High and steady, like holding a single high note.',
    svgPath: 'M 14 14 L 106 14',
  },
  {
    tone: 2,
    nameZh: '二声 · 阳平',
    nameEn: '2nd Tone · Rising',
    mark: 'á',
    contour: '35',
    samplePinyin: 'má',
    sampleHanzi: '麻',
    sampleGloss: 'hemp / numb',
    tipZh: '从中音干脆上扬到高音，像反问一句“嗯？”。',
    tipEn: 'Rises cleanly from mid to high, like asking "Huh?".',
    svgPath: 'M 14 34 Q 58 28 106 12',
  },
  {
    tone: 3,
    nameZh: '三声 · 上声',
    nameEn: '3rd Tone · Dipping',
    mark: 'ǎ',
    contour: '214',
    samplePinyin: 'mǎ',
    sampleHanzi: '马',
    sampleGloss: 'horse',
    tipZh: '先沉到喉咙最低处再轻挑，语流中常只需发低沉前半段。',
    tipEn: 'Dips low then rises; in fast speech, stay low and relaxed.',
    svgPath: 'M 14 34 Q 54 52 106 20',
  },
  {
    tone: 4,
    nameZh: '四声 · 去声',
    nameEn: '4th Tone · Falling',
    mark: 'à',
    contour: '51',
    samplePinyin: 'mà',
    sampleHanzi: '骂',
    sampleGloss: 'scold',
    tipZh: '从最高处干脆利落降到底，像肯定回答“对！”。',
    tipEn: 'Drops sharply from top to bottom, crisp and decisive.',
    svgPath: 'M 14 12 Q 60 28 106 46',
  },
  {
    tone: 5,
    nameZh: '轻声',
    nameEn: 'Neutral Tone',
    mark: 'a',
    contour: '·',
    samplePinyin: 'ma',
    sampleHanzi: '吗',
    sampleGloss: 'question particle',
    tipZh: '短促轻柔，不标声调符号，音高随前一个字自然过渡。',
    tipEn: 'Short, light, unmarked; pitch follows the preceding syllable.',
    svgPath: 'M 42 32 L 78 32',
  },
];

export const INITIALS: PinyinSymbol[] = [
  { id: 'b', symbol: 'b', group: 'initial', speechChar: '玻', tipZh: '双唇紧闭后轻放，不送气（纸巾几乎不动）。', tipEn: 'Unaspirated bilabial stop (softer than English b).', exampleHanzi: '爸爸', examplePinyin: 'bà ba', exampleGloss: 'dad', confusableWith: 'p' },
  { id: 'p', symbol: 'p', group: 'initial', speechChar: '坡', tipZh: '双唇紧闭后用力送气，能明显吹动唇前纸巾。', tipEn: 'Strongly aspirated p with clear puff of air.', exampleHanzi: '朋友', examplePinyin: 'péng you', exampleGloss: 'friend', confusableWith: 'b' },
  { id: 'm', symbol: 'm', group: 'initial', speechChar: '摸', tipZh: '双唇闭拢，气流从鼻腔自然送出。', tipEn: 'Bilabial nasal, same as English m.', exampleHanzi: '明白', examplePinyin: 'míng bai', exampleGloss: 'understand' },
  { id: 'f', symbol: 'f', group: 'initial', speechChar: '佛', tipZh: '上齿轻触下唇内侧，气流从缝隙摩擦而出。', tipEn: 'Upper teeth lightly touch lower lip.', exampleHanzi: '方便', examplePinyin: 'fāng biàn', exampleGloss: 'convenient', confusableWith: 'h' },
  { id: 'd', symbol: 'd', group: 'initial', speechChar: '得', tipZh: '舌尖抵上齿龈后轻放，不送气。', tipEn: 'Unaspirated alveolar stop.', exampleHanzi: '大家', examplePinyin: 'dà jiā', exampleGloss: 'everyone', confusableWith: 't' },
  { id: 't', symbol: 't', group: 'initial', speechChar: '特', tipZh: '舌尖抵上齿龈后强送气，清晰爆破。', tipEn: 'Strongly aspirated t.', exampleHanzi: '讨论', examplePinyin: 'tǎo lùn', exampleGloss: 'discuss', confusableWith: 'd' },
  { id: 'n', symbol: 'n', group: 'initial', speechChar: '讷', tipZh: '舌尖抵上齿龈，软腭下垂，气流从鼻腔出。', tipEn: 'Nasal sound — feel vibration at the bridge of your nose.', exampleHanzi: '你好', examplePinyin: 'nǐ hǎo', exampleGloss: 'hello', confusableWith: 'l' },
  { id: 'l', symbol: 'l', group: 'initial', speechChar: '勒', tipZh: '舌尖抵上齿龈，气流从舌头两侧滑出，不经鼻腔。', tipEn: 'Lateral l — air flows around the sides of the tongue.', exampleHanzi: '练习', examplePinyin: 'liàn xí', exampleGloss: 'practice', confusableWith: 'n' },
  { id: 'g', symbol: 'g', group: 'initial', speechChar: '哥', tipZh: '舌根抵软腭后轻放，不送气。', tipEn: 'Unaspirated velar stop.', exampleHanzi: '工作', examplePinyin: 'gōng zuò', exampleGloss: 'work', confusableWith: 'k' },
  { id: 'k', symbol: 'k', group: 'initial', speechChar: '科', tipZh: '舌根抵软腭后强送气。', tipEn: 'Strongly aspirated k.', exampleHanzi: '开始', examplePinyin: 'kāi shǐ', exampleGloss: 'start', confusableWith: 'g' },
  { id: 'h', symbol: 'h', group: 'initial', speechChar: '喝', tipZh: '舌根接近软腭形成窄缝，气流轻擦而出，不要咬唇。', tipEn: 'Velar fricative from back of mouth (keep lips open).', exampleHanzi: '欢迎', examplePinyin: 'huān yíng', exampleGloss: 'welcome', confusableWith: 'f' },
  { id: 'j', symbol: 'j', group: 'initial', speechChar: '基', tipZh: '舌面贴硬腭前部，嘴角微展，只拼 i 和 ü（ü 去两点）。', tipEn: 'Flat tongue blade behind teeth; pairs only with i/ü.', exampleHanzi: '今天', examplePinyin: 'jīn tiān', exampleGloss: 'today', confusableWith: 'zh' },
  { id: 'q', symbol: 'q', group: 'initial', speechChar: '欺', tipZh: '舌位与 j 相同，但需要明显送气，只拼 i 和 ü。', tipEn: 'Aspirated partner of j; smile slightly as you blow air.', exampleHanzi: '请问', examplePinyin: 'qǐng wèn', exampleGloss: 'excuse me', confusableWith: 'ch' },
  { id: 'x', symbol: 'x', group: 'initial', speechChar: '希', tipZh: '舌面贴近硬腭，轻擦出气，唇形扁平不噘嘴。', tipEn: 'Like soft "sh" with tongue tip down and lips spread.', exampleHanzi: '谢谢', examplePinyin: 'xiè xie', exampleGloss: 'thanks', confusableWith: 'sh' },
  { id: 'zh', symbol: 'zh', group: 'initial', speechChar: '知', tipZh: '翘舌音：舌尖卷起轻抵硬腭前部，不送气。', tipEn: 'Retroflex: curl tongue tip slightly back, unaspirated.', exampleHanzi: '中国', examplePinyin: 'zhōng guó', exampleGloss: 'China', confusableWith: 'z' },
  { id: 'ch', symbol: 'ch', group: 'initial', speechChar: '吃', tipZh: '翘舌音：舌尖卷起，强送气。', tipEn: 'Retroflex aspirated ch.', exampleHanzi: '出发', examplePinyin: 'chū fā', exampleGloss: 'set off', confusableWith: 'c' },
  { id: 'sh', symbol: 'sh', group: 'initial', speechChar: '诗', tipZh: '翘舌音：舌尖上卷靠近硬腭，持续送气摩擦。', tipEn: 'Retroflex sh with curled tongue tip.', exampleHanzi: '时间', examplePinyin: 'shí jiān', exampleGloss: 'time', confusableWith: 's' },
  { id: 'r', symbol: 'r', group: 'initial', speechChar: '日', tipZh: '翘舌浊擦音：舌位同 sh，但声带振动。', tipEn: 'Voiced retroflex — curl tongue like sh and vibrate vocal cords.', exampleHanzi: '如果', examplePinyin: 'rú guǒ', exampleGloss: 'if' },
  { id: 'z', symbol: 'z', group: 'initial', speechChar: '资', tipZh: '平舌音：舌尖平伸轻抵上齿背，不送气（类似 ds）。', tipEn: 'Flat tongue tip against upper teeth, like "ds" in beds.', exampleHanzi: '早上', examplePinyin: 'zǎo shang', exampleGloss: 'morning', confusableWith: 'zh' },
  { id: 'c', symbol: 'c', group: 'initial', speechChar: '雌', tipZh: '平舌音：舌位同 z，强送气（类似 ts）。', tipEn: 'Aspirated flat tongue, like "ts" in cats.', exampleHanzi: '参加', examplePinyin: 'cān jiā', exampleGloss: 'join', confusableWith: 'ch' },
  { id: 's', symbol: 's', group: 'initial', speechChar: '思', tipZh: '平舌音：舌尖平伸靠近齿背，轻擦出气。', tipEn: 'Clean flat s.', exampleHanzi: '思考', examplePinyin: 'sī kǎo', exampleGloss: 'think', confusableWith: 'sh' },
  { id: 'y', symbol: 'y', group: 'initial', speechChar: '衣', tipZh: '隔音起头声母，与 i/ü 系列韵母连写构成音节。', tipEn: 'Leading glide for i/ü syllables.', exampleHanzi: '一起', examplePinyin: 'yì qǐ', exampleGloss: 'together' },
  { id: 'w', symbol: 'w', group: 'initial', speechChar: '乌', tipZh: '圆唇起头声母，与 u 系列韵母连写构成音节。', tipEn: 'Rounded leading glide for u syllables.', exampleHanzi: '完成', examplePinyin: 'wán chéng', exampleGloss: 'complete' },
];

export const FINALS: PinyinSymbol[] = [
  // 6 单韵母
  { id: 'a', symbol: 'a', group: 'single-final', speechChar: '啊', tipZh: '嘴张大，舌位低平，声音响亮饱满。', tipEn: 'Wide open "ah" as in father.', exampleHanzi: '阿姨', examplePinyin: 'ā yí', exampleGloss: 'aunt' },
  { id: 'o', symbol: 'o', group: 'single-final', speechChar: '喔', tipZh: '双唇拢圆，舌头略后缩。', tipEn: 'Rounded lips, "aw/uo" sound.', exampleHanzi: '薄荷', examplePinyin: 'bò he', exampleGloss: 'mint' },
  { id: 'e', symbol: 'e', group: 'single-final', speechChar: '鹅', tipZh: '嘴角向两侧微展（不要圆唇），舌面后部抬高。', tipEn: 'Unrounded back vowel — smile slightly while saying "uh".', exampleHanzi: '可能', examplePinyin: 'kě néng', exampleGloss: 'possible' },
  { id: 'i', symbol: 'i', group: 'single-final', speechChar: '衣', tipZh: '嘴角向两边拉平，舌面前部贴近硬腭。', tipEn: 'High front "ee" as in see.', exampleHanzi: '意思', examplePinyin: 'yì si', exampleGloss: 'meaning' },
  { id: 'u', symbol: 'u', group: 'single-final', speechChar: '乌', tipZh: '双唇收紧向前突出成小圆孔。', tipEn: 'Tight rounded "oo" as in moon.', exampleHanzi: '努力', examplePinyin: 'nǔ lì', exampleGloss: 'strive' },
  { id: 'ü', symbol: 'ü', group: 'single-final', speechChar: '迂', tipZh: '先发 i 的舌位，同时双唇拢圆；键盘打字请按 v 键！', tipEn: 'Say "ee" while rounding lips like "oo". Type with key V.', exampleHanzi: '旅游', examplePinyin: 'lǚ yóu', exampleGloss: 'travel', confusableWith: 'u' },

  // 9 复韵母
  { id: 'ai', symbol: 'ai', group: 'compound-final', speechChar: '哀', tipZh: '从响亮的 a 顺滑过渡到轻短的 i。', tipEn: 'Glides smoothly from a to i, like "eye".', exampleHanzi: '开心', examplePinyin: 'kāi xīn', exampleGloss: 'happy' },
  { id: 'ei', symbol: 'ei', group: 'compound-final', speechChar: '诶', tipZh: '从半闭的 e 滑向 i，类似英文 ay。', tipEn: 'Like "ay" in day.', exampleHanzi: '咖啡', examplePinyin: 'kā fēi', exampleGloss: 'coffee', confusableWith: 'ie' },
  { id: 'ui', symbol: 'ui', group: 'compound-final', speechChar: '威', tipZh: '实际读 uei，声调标在后面的 i 上（如 guì）。', tipEn: 'Pronounced u-ei; tone mark sits on i.', exampleHanzi: '回答', examplePinyin: 'huí dá', exampleGloss: 'answer', confusableWith: 'iu' },
  { id: 'ao', symbol: 'ao', group: 'compound-final', speechChar: '熬', tipZh: '从开口 a 迅速收圆滑向 o/u。', tipEn: 'Like "ow" in now.', exampleHanzi: '报告', examplePinyin: 'bào gào', exampleGloss: 'report' },
  { id: 'ou', symbol: 'ou', group: 'compound-final', speechChar: '欧', tipZh: '从圆唇 o 收紧滑向 u。', tipEn: 'Like "oh" in go.', exampleHanzi: '周末', examplePinyin: 'zhōu mò', exampleGloss: 'weekend' },
  { id: 'iu', symbol: 'iu', group: 'compound-final', speechChar: '优', tipZh: '实际读 iou，声调标在后面的 u 上（如 liú）。', tipEn: 'Pronounced i-ou; tone mark sits on u.', exampleHanzi: '优秀', examplePinyin: 'yōu xiù', exampleGloss: 'excellent', confusableWith: 'ui' },
  { id: 'ie', symbol: 'ie', group: 'compound-final', speechChar: '耶', tipZh: '从 i 轻快滑向偏前的 ê。', tipEn: 'Like "ye" in yes.', exampleHanzi: '解决', examplePinyin: 'jiě jué', exampleGloss: 'solve', confusableWith: 'ei' },
  { id: 'üe', symbol: 'üe', group: 'compound-final', speechChar: '约', tipZh: '从圆唇 ü 滑向 ê；与 j/q/x/y 相拼去两点写作 ue。', tipEn: 'ü + e; drops dots after j/q/x/y (jue, que, xue, yue).', exampleHanzi: '学习', examplePinyin: 'xué xí', exampleGloss: 'study' },
  { id: 'er', symbol: 'er', group: 'compound-final', speechChar: '耳', tipZh: '发 e 的同时舌尖轻轻向后卷起，不与声母相拼。', tipEn: 'Standalone retroflex vowel, never takes an initial.', exampleHanzi: '而且', examplePinyin: 'ér qiě', exampleGloss: 'moreover' },

  // 5 前鼻韵母 + 4 后鼻韵母
  { id: 'an', symbol: 'an', group: 'nasal-final', speechChar: '安', tipZh: '前鼻音：收尾时舌尖轻抵上齿龈。', tipEn: 'Front nasal -n: tongue tip finishes behind upper teeth.', exampleHanzi: '安全', examplePinyin: 'ān quán', exampleGloss: 'safe', confusableWith: 'ang' },
  { id: 'en', symbol: 'en', group: 'nasal-final', speechChar: '恩', tipZh: '前鼻音：嘴巴自然微开，舌尖收前。', tipEn: 'Front nasal -en, crisp tongue tip finish.', exampleHanzi: '认真', examplePinyin: 'rèn zhēn', exampleGloss: 'serious', confusableWith: 'eng' },
  { id: 'in', symbol: 'in', group: 'nasal-final', speechChar: '因', tipZh: '前鼻音：i 之后舌尖立即贴上齿龈，口腔前部共鸣。', tipEn: 'Front nasal -in, bright and forward.', exampleHanzi: '信心', examplePinyin: 'xìn xīn', exampleGloss: 'confidence', confusableWith: 'ing' },
  { id: 'un', symbol: 'un', group: 'nasal-final', speechChar: '温', tipZh: '实际读 uen，前鼻收尾；声调标在 u 上。', tipEn: 'Pronounced u-en; tone mark sits on u.', exampleHanzi: '准备', examplePinyin: 'zhǔn bèi', exampleGloss: 'prepare' },
  { id: 'ün', symbol: 'ün', group: 'nasal-final', speechChar: '晕', tipZh: '圆唇 ü 接前鼻音 n；与 j/q/x/y 相拼写作 un。', tipEn: 'ü + n; drops dots after j/q/x/y (jun, qun, xun, yun).', exampleHanzi: '运动', examplePinyin: 'yùn dòng', exampleGloss: 'exercise' },
  { id: 'ang', symbol: 'ang', group: 'nasal-final', speechChar: '昂', tipZh: '后鼻音：舌根后缩抬起抵软腭，声音更浑厚共鸣。', tipEn: 'Back nasal -ng: tongue root lifts at the back.', exampleHanzi: '方向', examplePinyin: 'fāng xiàng', exampleGloss: 'direction', confusableWith: 'an' },
  { id: 'eng', symbol: 'eng', group: 'nasal-final', speechChar: '亨', tipZh: '后鼻音：舌根后抬，避免收成前鼻 en。', tipEn: 'Back nasal -eng, deeper resonance.', exampleHanzi: '成功', examplePinyin: 'chéng gōng', exampleGloss: 'success', confusableWith: 'en' },
  { id: 'ing', symbol: 'ing', group: 'nasal-final', speechChar: '英', tipZh: '后鼻音：i 滑向舌根后鼻共鸣，区别于 in。', tipEn: 'Back nasal -ing, fuller back-of-mouth resonance.', exampleHanzi: '冷静', examplePinyin: 'lěng jìng', exampleGloss: 'calm', confusableWith: 'in' },
  { id: 'ong', symbol: 'ong', group: 'nasal-final', speechChar: '翁', tipZh: '后鼻音：嘴唇保持拢圆，舌根收后。', tipEn: 'Rounded back nasal -ong.', exampleHanzi: '共同', examplePinyin: 'gòng tóng', exampleGloss: 'together' },
];

export const WHOLE_SYLLABLES: PinyinSymbol[] = [
  { id: 'zhi', symbol: 'zhi', group: 'whole', speechChar: '知', tipZh: '整体认读：直接拉长 zh 的本音，不读成“zh + 衣”。', tipEn: 'Whole syllable: hold zh without adding an "ee" vowel.', exampleHanzi: '知道', examplePinyin: 'zhī dào', exampleGloss: 'know' },
  { id: 'chi', symbol: 'chi', group: 'whole', speechChar: '吃', tipZh: '整体认读：直接拉长 ch 的本音。', tipEn: 'Whole syllable: hold aspirated ch.', exampleHanzi: '吃饭', examplePinyin: 'chī fàn', exampleGloss: 'eat' },
  { id: 'shi', symbol: 'shi', group: 'whole', speechChar: '诗', tipZh: '整体认读：直接拉长 sh 的本音。', tipEn: 'Whole syllable: hold retroflex sh.', exampleHanzi: '开始', examplePinyin: 'kāi shǐ', exampleGloss: 'begin' },
  { id: 'ri', symbol: 'ri', group: 'whole', speechChar: '日', tipZh: '整体认读：直接拉长 r 的浊擦音。', tipEn: 'Whole syllable: hold voiced retroflex r.', exampleHanzi: '日程', examplePinyin: 'rì chéng', exampleGloss: 'schedule' },
  { id: 'zi', symbol: 'zi', group: 'whole', speechChar: '资', tipZh: '整体认读：舌尖平伸拉长 z 音，区别于 zhi。', tipEn: 'Whole syllable: flat-tongue z held steady.', exampleHanzi: '资料', examplePinyin: 'zī liào', exampleGloss: 'materials' },
  { id: 'ci', symbol: 'ci', group: 'whole', speechChar: '雌', tipZh: '整体认读：舌尖平伸拉长送气 c 音。', tipEn: 'Whole syllable: flat-tongue c held steady.', exampleHanzi: '词汇', examplePinyin: 'cí huì', exampleGloss: 'vocabulary' },
  { id: 'si', symbol: 'si', group: 'whole', speechChar: '思', tipZh: '整体认读：平舌拉长 s 音。', tipEn: 'Whole syllable: flat-tongue s held steady.', exampleHanzi: '思路', examplePinyin: 'sī lù', exampleGloss: 'line of thought' },
  { id: 'yi', symbol: 'yi', group: 'whole', speechChar: '衣', tipZh: 'i 独立成音节时前加 y，整体读“衣”。', tipEn: 'Standalone i written as yi.', exampleHanzi: '意见', examplePinyin: 'yì jiàn', exampleGloss: 'opinion' },
  { id: 'wu', symbol: 'wu', group: 'whole', speechChar: '乌', tipZh: 'u 独立成音节时前加 w，整体读“乌”。', tipEn: 'Standalone u written as wu.', exampleHanzi: '任务', examplePinyin: 'rèn wu', exampleGloss: 'task' },
  { id: 'yu', symbol: 'yu', group: 'whole', speechChar: '迂', tipZh: 'ü 独立成音节时加 y 并去两点，写作 yu。', tipEn: 'Standalone ü adds y and drops dots.', exampleHanzi: '预约', examplePinyin: 'yù yuē', exampleGloss: 'book / reserve' },
  { id: 'ye', symbol: 'ye', group: 'whole', speechChar: '耶', tipZh: 'ie 自成音节改写为 ye。', tipEn: 'Standalone ie written as ye.', exampleHanzi: '业务', examplePinyin: 'yè wù', exampleGloss: 'business' },
  { id: 'yue', symbol: 'yue', group: 'whole', speechChar: '约', tipZh: 'üe 自成音节加 y 去两点，写作 yue。', tipEn: 'Standalone üe written as yue.', exampleHanzi: '阅读', examplePinyin: 'yuè dú', exampleGloss: 'read' },
  { id: 'yuan', symbol: 'yuan', group: 'whole', speechChar: '渊', tipZh: 'üan 自成音节加 y 去两点，写作 yuan。', tipEn: 'Standalone üan written as yuan.', exampleHanzi: '原则', examplePinyin: 'yuán zé', exampleGloss: 'principle' },
  { id: 'yin', symbol: 'yin', group: 'whole', speechChar: '因', tipZh: 'in 自成音节前加 y。', tipEn: 'Standalone in written as yin.', exampleHanzi: '音乐', examplePinyin: 'yīn yuè', exampleGloss: 'music' },
  { id: 'yun', symbol: 'yun', group: 'whole', speechChar: '晕', tipZh: 'ün 自成音节加 y 去两点，写作 yun。', tipEn: 'Standalone ün written as yun.', exampleHanzi: '运行', examplePinyin: 'yùn xíng', exampleGloss: 'operate' },
  { id: 'ying', symbol: 'ying', group: 'whole', speechChar: '英', tipZh: 'ing 自成音节前加 y，注意后鼻共鸣。', tipEn: 'Standalone ing written as ying.', exampleHanzi: '应该', examplePinyin: 'yīng gāi', exampleGloss: 'should' },
];

export const ALL_SYMBOLS: PinyinSymbol[] = [...INITIALS, ...FINALS, ...WHOLE_SYLLABLES];

export type ListenItem = {
  id: string;
  hanzi: string;
  /** Tone-marked display e.g. lǜ */
  marked: string;
  /** Normalized base + tone number e.g. lv4 or ju4 */
  canonical: string;
  base: string;
  tone: 1 | 2 | 3 | 4;
  gloss: string;
  tags: ('basic' | 'tone' | 'retroflex' | 'nasal' | 'nl' | 'u_dots' | 'word')[];
};

export const LISTEN_BANK: ListenItem[] = [
  // 声调与基础单音节
  { id: 'ma1', hanzi: '妈', marked: 'mā', canonical: 'ma1', base: 'ma', tone: 1, gloss: 'mother', tags: ['basic', 'tone'] },
  { id: 'ma2', hanzi: '麻', marked: 'má', canonical: 'ma2', base: 'ma', tone: 2, gloss: 'numb / hemp', tags: ['basic', 'tone'] },
  { id: 'ma3', hanzi: '马', marked: 'mǎ', canonical: 'ma3', base: 'ma', tone: 3, gloss: 'horse', tags: ['basic', 'tone'] },
  { id: 'ma4', hanzi: '骂', marked: 'mà', canonical: 'ma4', base: 'ma', tone: 4, gloss: 'scold', tags: ['basic', 'tone'] },
  { id: 'ba1', hanzi: '八', marked: 'bā', canonical: 'ba1', base: 'ba', tone: 1, gloss: 'eight', tags: ['basic', 'tone'] },
  { id: 'ba4', hanzi: '爸', marked: 'bà', canonical: 'ba4', base: 'ba', tone: 4, gloss: 'dad', tags: ['basic', 'tone'] },
  { id: 'da4', hanzi: '大', marked: 'dà', canonical: 'da4', base: 'da', tone: 4, gloss: 'big', tags: ['basic'] },
  { id: 'ta1', hanzi: '他', marked: 'tā', canonical: 'ta1', base: 'ta', tone: 1, gloss: 'he', tags: ['basic'] },
  { id: 'ge1', hanzi: '哥', marked: 'gē', canonical: 'ge1', base: 'ge', tone: 1, gloss: 'older brother', tags: ['basic'] },
  { id: 'ke4', hanzi: '课', marked: 'kè', canonical: 'ke4', base: 'ke', tone: 4, gloss: 'lesson', tags: ['basic'] },
  { id: 'he1', hanzi: '喝', marked: 'hē', canonical: 'he1', base: 'he', tone: 1, gloss: 'drink', tags: ['basic'] },
  { id: 'hao3', hanzi: '好', marked: 'hǎo', canonical: 'hao3', base: 'hao', tone: 3, gloss: 'good', tags: ['basic', 'tone'] },
  { id: 'kai1', hanzi: '开', marked: 'kāi', canonical: 'kai1', base: 'kai', tone: 1, gloss: 'open', tags: ['basic'] },
  { id: 'gui4', hanzi: '贵', marked: 'guì', canonical: 'gui4', base: 'gui', tone: 4, gloss: 'expensive', tags: ['basic'] },
  { id: 'liu2', hanzi: '留', marked: 'liú', canonical: 'liu2', base: 'liu', tone: 2, gloss: 'stay', tags: ['basic'] },

  // 平翘舌对比 z/zh, c/ch, s/sh
  { id: 'zao3', hanzi: '早', marked: 'zǎo', canonical: 'zao3', base: 'zao', tone: 3, gloss: 'early', tags: ['retroflex'] },
  { id: 'zhao3', hanzi: '找', marked: 'zhǎo', canonical: 'zhao3', base: 'zhao', tone: 3, gloss: 'find', tags: ['retroflex'] },
  { id: 'zi4', hanzi: '字', marked: 'zì', canonical: 'zi4', base: 'zi', tone: 4, gloss: 'character', tags: ['retroflex'] },
  { id: 'zhi1', hanzi: '知', marked: 'zhī', canonical: 'zhi1', base: 'zhi', tone: 1, gloss: 'know', tags: ['retroflex'] },
  { id: 'can1', hanzi: '参', marked: 'cān', canonical: 'can1', base: 'can', tone: 1, gloss: 'participate', tags: ['retroflex'] },
  { id: 'chan3', hanzi: '产', marked: 'chǎn', canonical: 'chan3', base: 'chan', tone: 3, gloss: 'produce', tags: ['retroflex'] },
  { id: 'ci2', hanzi: '词', marked: 'cí', canonical: 'ci2', base: 'ci', tone: 2, gloss: 'word', tags: ['retroflex'] },
  { id: 'chi1', hanzi: '吃', marked: 'chī', canonical: 'chi1', base: 'chi', tone: 1, gloss: 'eat', tags: ['retroflex'] },
  { id: 'si4', hanzi: '四', marked: 'sì', canonical: 'si4', base: 'si', tone: 4, gloss: 'four', tags: ['retroflex', 'tone'] },
  { id: 'shi2', hanzi: '十', marked: 'shí', canonical: 'shi2', base: 'shi', tone: 2, gloss: 'ten', tags: ['retroflex', 'tone'] },
  { id: 'san1', hanzi: '三', marked: 'sān', canonical: 'san1', base: 'san', tone: 1, gloss: 'three', tags: ['retroflex'] },
  { id: 'shan1', hanzi: '山', marked: 'shān', canonical: 'shan1', base: 'shan', tone: 1, gloss: 'mountain', tags: ['retroflex'] },

  // 前后鼻音对比 in/ing, en/eng, an/ang
  { id: 'jin1', hanzi: '今', marked: 'jīn', canonical: 'jin1', base: 'jin', tone: 1, gloss: 'today', tags: ['nasal'] },
  { id: 'jing1', hanzi: '京', marked: 'jīng', canonical: 'jing1', base: 'jing', tone: 1, gloss: 'capital', tags: ['nasal'] },
  { id: 'xin1', hanzi: '新', marked: 'xīn', canonical: 'xin1', base: 'xin', tone: 1, gloss: 'new', tags: ['nasal'] },
  { id: 'xing1', hanzi: '星', marked: 'xīng', canonical: 'xing1', base: 'xing', tone: 1, gloss: 'star', tags: ['nasal'] },
  { id: 'zhen1', hanzi: '真', marked: 'zhēn', canonical: 'zhen1', base: 'zhen', tone: 1, gloss: 'true', tags: ['nasal'] },
  { id: 'zheng4', hanzi: '正', marked: 'zhèng', canonical: 'zheng4', base: 'zheng', tone: 4, gloss: 'upright', tags: ['nasal'] },
  { id: 'fen1', hanzi: '分', marked: 'fēn', canonical: 'fen1', base: 'fen', tone: 1, gloss: 'minute / divide', tags: ['nasal'] },
  { id: 'feng1', hanzi: '风', marked: 'fēng', canonical: 'feng1', base: 'feng', tone: 1, gloss: 'wind', tags: ['nasal'] },
  { id: 'fan4', hanzi: '饭', marked: 'fàn', canonical: 'fan4', base: 'fan', tone: 4, gloss: 'meal', tags: ['nasal'] },
  { id: 'fang4', hanzi: '放', marked: 'fàng', canonical: 'fang4', base: 'fang', tone: 4, gloss: 'put', tags: ['nasal'] },
  { id: 'ban1', hanzi: '班', marked: 'bān', canonical: 'ban1', base: 'ban', tone: 1, gloss: 'class / shift', tags: ['nasal'] },
  { id: 'bang1', hanzi: '帮', marked: 'bāng', canonical: 'bang1', base: 'bang', tone: 1, gloss: 'help', tags: ['nasal'] },

  // n / l 鼻边音对比
  { id: 'nan2', hanzi: '南', marked: 'nán', canonical: 'nan2', base: 'nan', tone: 2, gloss: 'south', tags: ['nl'] },
  { id: 'lan2', hanzi: '蓝', marked: 'lán', canonical: 'lan2', base: 'lan', tone: 2, gloss: 'blue', tags: ['nl'] },
  { id: 'ni3', hanzi: '你', marked: 'nǐ', canonical: 'ni3', base: 'ni', tone: 3, gloss: 'you', tags: ['nl', 'basic'] },
  { id: 'li3', hanzi: '理', marked: 'lǐ', canonical: 'li3', base: 'li', tone: 3, gloss: 'reason', tags: ['nl'] },
  { id: 'niu2', hanzi: '牛', marked: 'niú', canonical: 'niu2', base: 'niu', tone: 2, gloss: 'cow / awesome', tags: ['nl'] },
  { id: 'lu4', hanzi: '路', marked: 'lù', canonical: 'lu4', base: 'lu', tone: 4, gloss: 'road', tags: ['nl'] },

  // ü 与 j/q/x/y 去点规则专项
  { id: 'lv4', hanzi: '绿', marked: 'lǜ', canonical: 'lv4', base: 'lv', tone: 4, gloss: 'green', tags: ['u_dots', 'nl'] },
  { id: 'nv3', hanzi: '女', marked: 'nǚ', canonical: 'nv3', base: 'nv', tone: 3, gloss: 'female', tags: ['u_dots', 'nl'] },
  { id: 'lv3', hanzi: '旅', marked: 'lǚ', canonical: 'lv3', base: 'lv', tone: 3, gloss: 'travel', tags: ['u_dots'] },
  { id: 'qu4', hanzi: '去', marked: 'qù', canonical: 'qu4', base: 'qu', tone: 4, gloss: 'go', tags: ['u_dots', 'basic'] },
  { id: 'ju4', hanzi: '句', marked: 'jù', canonical: 'ju4', base: 'ju', tone: 4, gloss: 'sentence', tags: ['u_dots'] },
  { id: 'xue2', hanzi: '学', marked: 'xué', canonical: 'xue2', base: 'xue', tone: 2, gloss: 'learn', tags: ['u_dots', 'basic'] },
  { id: 'yu2', hanzi: '鱼', marked: 'yú', canonical: 'yu2', base: 'yu', tone: 2, gloss: 'fish', tags: ['u_dots'] },
  { id: 'yue4', hanzi: '月', marked: 'yuè', canonical: 'yue4', base: 'yue', tone: 4, gloss: 'month / moon', tags: ['u_dots'] },
];

export type WordListenItem = {
  id: string;
  hanzi: string;
  marked: string;
  canonical: string;
  gloss: string;
  syllables: { base: string; tone: 1 | 2 | 3 | 4; marked: string }[];
};

export const WORD_LISTEN_BANK: WordListenItem[] = [
  { id: 'w-lvyou', hanzi: '旅游', marked: 'lǚ yóu', canonical: 'lv3 you2', gloss: 'travel', syllables: [{ base: 'lv', tone: 3, marked: 'lǚ' }, { base: 'you', tone: 2, marked: 'yóu' }] },
  { id: 'w-lvcha', hanzi: '绿茶', marked: 'lǜ chá', canonical: 'lv4 cha2', gloss: 'green tea', syllables: [{ base: 'lv', tone: 4, marked: 'lǜ' }, { base: 'cha', tone: 2, marked: 'chá' }] },
  { id: 'w-nvsheng', hanzi: '女生', marked: 'nǚ shēng', canonical: 'nv3 sheng1', gloss: 'woman / girl', syllables: [{ base: 'nv', tone: 3, marked: 'nǚ' }, { base: 'sheng', tone: 1, marked: 'shēng' }] },
  { id: 'w-lvshi', hanzi: '律师', marked: 'lǜ shī', canonical: 'lv4 shi1', gloss: 'lawyer', syllables: [{ base: 'lv', tone: 4, marked: 'lǜ' }, { base: 'shi', tone: 1, marked: 'shī' }] },
  { id: 'w-beijing', hanzi: '北京', marked: 'běi jīng', canonical: 'bei3 jing1', gloss: 'Beijing', syllables: [{ base: 'bei', tone: 3, marked: 'běi' }, { base: 'jing', tone: 1, marked: 'jīng' }] },
  { id: 'w-xinwen', hanzi: '新闻', marked: 'xīn wén', canonical: 'xin1 wen2', gloss: 'news', syllables: [{ base: 'xin', tone: 1, marked: 'xīn' }, { base: 'wen', tone: 2, marked: 'wén' }] },
  { id: 'w-kaihui', hanzi: '开会', marked: 'kāi huì', canonical: 'kai1 hui4', gloss: 'meeting', syllables: [{ base: 'kai', tone: 1, marked: 'kāi' }, { base: 'hui', tone: 4, marked: 'huì' }] },
  { id: 'w-gongzuo', hanzi: '工作', marked: 'gōng zuò', canonical: 'gong1 zuo4', gloss: 'work', syllables: [{ base: 'gong', tone: 1, marked: 'gōng' }, { base: 'zuo', tone: 4, marked: 'zuò' }] },
  { id: 'w-gongsi', hanzi: '公司', marked: 'gōng sī', canonical: 'gong1 si1', gloss: 'company', syllables: [{ base: 'gong', tone: 1, marked: 'gōng' }, { base: 'si', tone: 1, marked: 'sī' }] },
  { id: 'w-shijian', hanzi: '时间', marked: 'shí jiān', canonical: 'shi2 jian1', gloss: 'time', syllables: [{ base: 'shi', tone: 2, marked: 'shí' }, { base: 'jian', tone: 1, marked: 'jiān' }] },
  { id: 'w-bangmang', hanzi: '帮忙', marked: 'bāng máng', canonical: 'bang1 mang2', gloss: 'help', syllables: [{ base: 'bang', tone: 1, marked: 'bāng' }, { base: 'mang', tone: 2, marked: 'máng' }] },
  { id: 'w-fengjing', hanzi: '风景', marked: 'fēng jǐng', canonical: 'feng1 jing3', gloss: 'scenery', syllables: [{ base: 'feng', tone: 1, marked: 'fēng' }, { base: 'jing', tone: 3, marked: 'jǐng' }] },
  { id: 'w-fenzhong', hanzi: '分钟', marked: 'fēn zhōng', canonical: 'fen1 zhong1', gloss: 'minute', syllables: [{ base: 'fen', tone: 1, marked: 'fēn' }, { base: 'zhong', tone: 1, marked: 'zhōng' }] },
  { id: 'w-xuanze', hanzi: '选择', marked: 'xuǎn zé', canonical: 'xuan3 ze2', gloss: 'choose', syllables: [{ base: 'xuan', tone: 3, marked: 'xuǎn' }, { base: 'ze', tone: 2, marked: 'zé' }] },
  { id: 'w-guojia', hanzi: '国家', marked: 'guó jiā', canonical: 'guo2 jia1', gloss: 'country', syllables: [{ base: 'guo', tone: 2, marked: 'guó' }, { base: 'jia', tone: 1, marked: 'jiā' }] },
  { id: 'w-diannao', hanzi: '电脑', marked: 'diàn nǎo', canonical: 'dian4 nao3', gloss: 'computer', syllables: [{ base: 'dian', tone: 4, marked: 'diàn' }, { base: 'nao', tone: 3, marked: 'nǎo' }] },
  { id: 'w-shouji', hanzi: '手机', marked: 'shǒu jī', canonical: 'shou3 ji1', gloss: 'phone', syllables: [{ base: 'shou', tone: 3, marked: 'shǒu' }, { base: 'ji', tone: 1, marked: 'jī' }] },
  { id: 'w-nanfang', hanzi: '南方', marked: 'nán fāng', canonical: 'nan2 fang1', gloss: 'south', syllables: [{ base: 'nan', tone: 2, marked: 'nán' }, { base: 'fang', tone: 1, marked: 'fāng' }] },
  { id: 'w-lantian', hanzi: '蓝天', marked: 'lán tiān', canonical: 'lan2 tian1', gloss: 'blue sky', syllables: [{ base: 'lan', tone: 2, marked: 'lán' }, { base: 'tian', tone: 1, marked: 'tiān' }] },
  { id: 'w-xuexi', hanzi: '学习', marked: 'xué xí', canonical: 'xue2 xi2', gloss: 'study', syllables: [{ base: 'xue', tone: 2, marked: 'xué' }, { base: 'xi', tone: 2, marked: 'xí' }] },
  { id: 'w-lianxi', hanzi: '练习', marked: 'liàn xí', canonical: 'lian4 xi2', gloss: 'practice', syllables: [{ base: 'lian', tone: 4, marked: 'liàn' }, { base: 'xi', tone: 2, marked: 'xí' }] },
  { id: 'w-pinyin', hanzi: '拼音', marked: 'pīn yīn', canonical: 'pin1 yin1', gloss: 'Pinyin', syllables: [{ base: 'pin', tone: 1, marked: 'pīn' }, { base: 'yin', tone: 1, marked: 'yīn' }] },
  { id: 'w-dazi', hanzi: '打字', marked: 'dǎ zì', canonical: 'da3 zi4', gloss: 'typing', syllables: [{ base: 'da', tone: 3, marked: 'dǎ' }, { base: 'zi', tone: 4, marked: 'zì' }] },
  { id: 'w-tianqi', hanzi: '天气', marked: 'tiān qì', canonical: 'tian1 qi4', gloss: 'weather', syllables: [{ base: 'tian', tone: 1, marked: 'tiān' }, { base: 'qi', tone: 4, marked: 'qì' }] },
  { id: 'w-zhoumo', hanzi: '周末', marked: 'zhōu mò', canonical: 'zhou1 mo4', gloss: 'weekend', syllables: [{ base: 'zhou', tone: 1, marked: 'zhōu' }, { base: 'mo', tone: 4, marked: 'mò' }] },
  { id: 'w-kafei', hanzi: '咖啡', marked: 'kā fēi', canonical: 'ka1 fei1', gloss: 'coffee', syllables: [{ base: 'ka', tone: 1, marked: 'kā' }, { base: 'fei', tone: 1, marked: 'fēi' }] },
  { id: 'w-feiji', hanzi: '飞机', marked: 'fēi jī', canonical: 'fei1 ji1', gloss: 'airplane', syllables: [{ base: 'fei', tone: 1, marked: 'fēi' }, { base: 'ji', tone: 1, marked: 'jī' }] },
  { id: 'w-ditie', hanzi: '地铁', marked: 'dì tiě', canonical: 'di4 tie3', gloss: 'subway', syllables: [{ base: 'di', tone: 4, marked: 'dì' }, { base: 'tie', tone: 3, marked: 'tiě' }] },
  { id: 'w-jiudian', hanzi: '酒店', marked: 'jiǔ diàn', canonical: 'jiu3 dian4', gloss: 'hotel', syllables: [{ base: 'jiu', tone: 3, marked: 'jiǔ' }, { base: 'dian', tone: 4, marked: 'diàn' }] },
  { id: 'w-canting', hanzi: '餐厅', marked: 'cān tīng', canonical: 'can1 ting1', gloss: 'restaurant', syllables: [{ base: 'can', tone: 1, marked: 'cān' }, { base: 'ting', tone: 1, marked: 'tīng' }] },
  { id: 'w-tongzhi', hanzi: '通知', marked: 'tōng zhī', canonical: 'tong1 zhi1', gloss: 'notice', syllables: [{ base: 'tong', tone: 1, marked: 'tōng' }, { base: 'zhi', tone: 1, marked: 'zhī' }] },
  { id: 'w-jihua', hanzi: '计划', marked: 'jì huà', canonical: 'ji4 hua4', gloss: 'plan', syllables: [{ base: 'ji', tone: 4, marked: 'jì' }, { base: 'hua', tone: 4, marked: 'huà' }] },
];
