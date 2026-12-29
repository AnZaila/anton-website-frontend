export type DrawGuessWord = {
  word: string;
  aliases?: string[];
  categoryZh: string;
  categoryEn: string;
  hintZh: string;
  hintEn: string;
};

export const DRAW_GUESS_WORDS: DrawGuessWord[] = [
  // 动物 Animals
  { word: '大熊猫', aliases: ['熊猫', 'panda'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '黑白相间爱吃竹子', hintEn: 'Black & white bamboo lover' },
  { word: '长颈鹿', aliases: ['giraffe'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '脖子最长的动物', hintEn: 'Tallest neck' },
  { word: '企鹅', aliases: ['penguin'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '住在南极不会飞的鸟', hintEn: 'Antarctic flightless bird' },
  { word: '蝴蝶', aliases: ['butterfly'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '翅膀有漂亮花纹的昆虫', hintEn: 'Colorful winged insect' },
  { word: '章鱼', aliases: ['八爪鱼', 'octopus'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '有八条触手的海洋生物', hintEn: 'Eight-armed sea creature' },
  { word: '蜗牛', aliases: ['snail'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '背着房子慢慢爬', hintEn: 'Carries its shell slowly' },
  { word: '鲨鱼', aliases: ['shark'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '海洋里的凶猛掠食者', hintEn: 'Ocean predator with fin' },
  { word: '孔雀', aliases: ['peacock'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '会开屏炫耀羽毛', hintEn: 'Fans out colorful tail' },
  { word: '猫头鹰', aliases: ['owl'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '晚上出来的大眼睛鸟', hintEn: 'Nocturnal big-eyed bird' },
  { word: '恐龙', aliases: ['霸王龙', 'dinosaur'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '史前巨兽', hintEn: 'Prehistoric giant' },
  { word: '螃蟹', aliases: ['crab'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '横着走有一对大钳子', hintEn: 'Walks sideways with claws' },
  { word: '小猫', aliases: ['猫', '猫咪', 'cat'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '喵喵叫爱抓老鼠', hintEn: 'Meows and chases mice' },
  { word: '兔子', aliases: ['小白兔', 'rabbit'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '长耳朵红眼睛爱吃胡萝卜', hintEn: 'Long ears, loves carrots' },
  { word: '鲸鱼', aliases: ['whale'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '头顶会喷水的海洋巨兽', hintEn: 'Spouts water from top' },
  { word: '蜜蜂', aliases: ['bee'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '采花酿蜜会嗡嗡叫', hintEn: 'Buzzes and makes honey' },
  { word: '大象', aliases: ['elephant'], categoryZh: '动物', categoryEn: 'Animal', hintZh: '长鼻子大耳朵', hintEn: 'Long trunk and big ears' },

  // 美食 Food
  { word: '冰淇淋', aliases: ['雪糕', '冰激凌', 'ice cream'], categoryZh: '美食', categoryEn: 'Food', hintZh: '夏天吃的冰甜甜筒', hintEn: 'Cold sweet cone' },
  { word: '西瓜', aliases: ['watermelon'], categoryZh: '美食', categoryEn: 'Food', hintZh: '绿皮红瓤黑籽的夏季水果', hintEn: 'Green rind, red inside' },
  { word: '火锅', aliases: ['hotpot'], categoryZh: '美食', categoryEn: 'Food', hintZh: '大家围着涮肉吃', hintEn: 'Simmering pot for dipping' },
  { word: '汉堡', aliases: ['汉堡包', 'burger'], categoryZh: '美食', categoryEn: 'Food', hintZh: '两片面包夹肉饼和生菜', hintEn: 'Bun with patty & lettuce' },
  { word: '珍珠奶茶', aliases: ['奶茶', 'milk tea'], categoryZh: '美食', categoryEn: 'Food', hintZh: '插粗吸管喝的网红饮品', hintEn: 'Drink with chewy pearls' },
  { word: '生日蛋糕', aliases: ['蛋糕', 'cake'], categoryZh: '美食', categoryEn: 'Food', hintZh: '插满蜡烛许愿吹灭', hintEn: 'Topped with candles' },
  { word: '饺子', aliases: ['水饺', 'dumpling'], categoryZh: '美食', categoryEn: 'Food', hintZh: '过年常吃的月牙形面食', hintEn: 'Crescent-shaped dish' },
  { word: '披萨', aliases: ['比萨', 'pizza'], categoryZh: '美食', categoryEn: 'Food', hintZh: '切成三角形的意大利烤饼', hintEn: 'Sliced cheesy round pie' },
  { word: '咖啡', aliases: ['coffee'], categoryZh: '美食', categoryEn: 'Food', hintZh: '提神醒脑的深色热饮', hintEn: 'Energizing roasted drink' },
  { word: '薯条', aliases: ['fries'], categoryZh: '美食', categoryEn: 'Food', hintZh: '配番茄酱吃的金黄土豆条', hintEn: 'Crispy golden potato sticks' },
  { word: '面条', aliases: ['拉面', 'noodles'], categoryZh: '美食', categoryEn: 'Food', hintZh: '用筷子挑着吃的长条主食', hintEn: 'Long strands in a bowl' },
  { word: '菠萝', aliases: ['凤梨', 'pineapple'], categoryZh: '美食', categoryEn: 'Food', hintZh: '头顶一撮绿叶浑身带刺', hintEn: 'Spiky tropical fruit' },
  { word: '草莓', aliases: ['strawberry'], categoryZh: '美食', categoryEn: 'Food', hintZh: '红红的心形表面有小籽', hintEn: 'Red berry with tiny seeds' },
  { word: '串烧', aliases: ['烧烤', '烤串', 'bbq'], categoryZh: '美食', categoryEn: 'Food', hintZh: '竹签串起来炭火烤', hintEn: 'Skewered grilled food' },

  // 日常物品 Daily
  { word: '雨伞', aliases: ['伞', 'umbrella'], categoryZh: '物品', categoryEn: 'Item', hintZh: '下雨天撑在头顶', hintEn: 'Keeps rain off you' },
  { word: '太阳眼镜', aliases: ['墨镜', '太阳镜', 'sunglasses'], categoryZh: '物品', categoryEn: 'Item', hintZh: '夏天戴着遮阳光很酷', hintEn: 'Shades for sunny days' },
  { word: '吉他', aliases: ['guitar'], categoryZh: '物品', categoryEn: 'Item', hintZh: '六根弦抱着弹的乐器', hintEn: 'Six-string instrument' },
  { word: '机器人', aliases: ['robot'], categoryZh: '物品', categoryEn: 'Item', hintZh: '科幻片里的钢铁助手', hintEn: 'Mechanical helper' },
  { word: '电脑', aliases: ['笔记本电脑', 'computer', 'laptop'], categoryZh: '物品', categoryEn: 'Item', hintZh: '办公打游戏离不开屏幕键盘', hintEn: 'Screen and keyboard device' },
  { word: '耳机', aliases: ['headphone', 'headphones'], categoryZh: '物品', categoryEn: 'Item', hintZh: '戴在耳朵上听音乐', hintEn: 'Worn to listen to music' },
  { word: '闹钟', aliases: ['时钟', 'clock'], categoryZh: '物品', categoryEn: 'Item', hintZh: '早上叮铃铃叫你起床', hintEn: 'Rings to wake you up' },
  { word: '照相机', aliases: ['相机', 'camera'], categoryZh: '物品', categoryEn: 'Item', hintZh: '咔嚓一声定格画面', hintEn: 'Captures photos' },
  { word: '牙刷', aliases: ['toothbrush'], categoryZh: '物品', categoryEn: 'Item', hintZh: '每天早晚刷牙用', hintEn: 'Used every morning and night' },
  { word: '灯泡', aliases: ['电灯泡', 'bulb'], categoryZh: '物品', categoryEn: 'Item', hintZh: '想到好点子头顶会亮起来', hintEn: 'Lights up with an idea' },
  { word: '放大镜', aliases: ['magnifier'], categoryZh: '物品', categoryEn: 'Item', hintZh: '侦探手里用来看细节', hintEn: 'Detective tool to zoom in' },
  { word: '剪刀', aliases: ['scissors'], categoryZh: '物品', categoryEn: 'Item', hintZh: '石头剪刀布里的一招', hintEn: 'Cuts paper in two blades' },
  { word: '书包', aliases: ['背包', 'backpack'], categoryZh: '物品', categoryEn: 'Item', hintZh: '上学背在肩上装课本', hintEn: 'Carried on the back' },
  { word: '雨靴', aliases: ['靴子', 'boots'], categoryZh: '物品', categoryEn: 'Item', hintZh: '踩水坑不怕湿脚', hintEn: 'Waterproof footwear' },
  { word: '钥匙', aliases: ['key'], categoryZh: '物品', categoryEn: 'Item', hintZh: '回家开门必不可少', hintEn: 'Unlocks the door' },
  { word: '麦克风', aliases: ['话筒', 'microphone'], categoryZh: '物品', categoryEn: 'Item', hintZh: 'KTV 唱歌拿在手里', hintEn: 'Held when singing karaoke' },

  // 自然与节日 Nature
  { word: '彩虹', aliases: ['rainbow'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '雨过天晴挂在天上的七彩桥', hintEn: 'Seven-color arc after rain' },
  { word: '圣诞树', aliases: ['christmas tree'], categoryZh: '节日', categoryEn: 'Holiday', hintZh: '挂满彩灯和顶星的常青树', hintEn: 'Decorated pine with star' },
  { word: '雪人', aliases: ['snowman'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '冬天堆起来插胡萝卜鼻子', hintEn: 'Built in winter with carrot nose' },
  { word: '火山', aliases: ['volcano'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '山顶喷出滚烫岩浆', hintEn: 'Erupts glowing lava' },
  { word: '仙人掌', aliases: ['cactus'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '沙漠里浑身长刺的绿植物', hintEn: 'Spiky desert plant' },
  { word: '月亮', aliases: ['弯月', 'moon'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '夜晚挂在天空有时弯有时圆', hintEn: 'Shines in the night sky' },
  { word: '龙卷风', aliases: ['tornado'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '旋转着把东西卷上天的风柱', hintEn: 'Spinning funnel wind' },
  { word: '向日葵', aliases: ['sunflower'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '永远面向太阳的金黄大花', hintEn: 'Tall yellow flower facing sun' },
  { word: '蘑菇', aliases: ['mushroom'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '雨后树下像小伞一样长出', hintEn: 'Umbrella-shaped fungus' },
  { word: '烟花', aliases: ['焰火', 'fireworks'], categoryZh: '节日', categoryEn: 'Holiday', hintZh: '过年夜空中绽放的彩色火花', hintEn: 'Colorful bursts in night sky' },
  { word: '流星', aliases: ['meteor'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '划过夜空可以对着许愿', hintEn: 'Shooting star to wish upon' },
  { word: '海岛', aliases: ['小岛', 'island'], categoryZh: '自然', categoryEn: 'Nature', hintZh: '大海中央有沙滩和椰子树', hintEn: 'Land surrounded by sea' },

  // 交通与建筑 Transport & Places
  { word: '自行车', aliases: ['单车', 'bicycle', 'bike'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '两个轮子用脚蹬着骑', hintEn: 'Two-wheeled pedal ride' },
  { word: '热气球', aliases: ['hot air balloon'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '下面挂着篮子喷火升空', hintEn: 'Floating basket with flame' },
  { word: '宇宙飞船', aliases: ['火箭', '飞船', 'rocket', 'spaceship'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '喷着尾焰飞向太空', hintEn: 'Blasts off into space' },
  { word: '潜水艇', aliases: ['潜艇', 'submarine'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '在水底航行有潜望镜', hintEn: 'Travels underwater' },
  { word: '帆船', aliases: ['小船', 'sailboat'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '靠风吹动白帆在水上前进', hintEn: 'Boat driven by wind' },
  { word: '飞机', aliases: ['airplane', 'plane'], categoryZh: '交通', categoryEn: 'Transport', hintZh: '长着一对大翅膀在云上飞', hintEn: 'Flies above the clouds' },
  { word: '灯塔', aliases: ['lighthouse'], categoryZh: '建筑', categoryEn: 'Place', hintZh: '立在海边夜晚照亮航线', hintEn: 'Coastal tower shining light' },
  { word: '摩天轮', aliases: ['ferris wheel'], categoryZh: '建筑', categoryEn: 'Place', hintZh: '游乐场里慢慢旋转的大圆轮', hintEn: 'Giant spinning carnival wheel' },
  { word: '金字塔', aliases: ['pyramid'], categoryZh: '建筑', categoryEn: 'Place', hintZh: '埃及沙漠里的三角形古迹', hintEn: 'Ancient triangular monument' },
  { word: '城堡', aliases: ['castle'], categoryZh: '建筑', categoryEn: 'Place', hintZh: '童话里王子公主住的地方', hintEn: 'Fairytale royal fortress' },
  { word: '帐篷', aliases: ['tent'], categoryZh: '建筑', categoryEn: 'Place', hintZh: '户外露营搭起来睡觉', hintEn: 'Portable camping shelter' },

  // 运动与趣味 Hobby & Fun
  { word: '篮球', aliases: ['basketball'], categoryZh: '运动', categoryEn: 'Sport', hintZh: '拍着运球投进篮筐', hintEn: 'Bounced and shot into hoop' },
  { word: '足球', aliases: ['football', 'soccer'], categoryZh: '运动', categoryEn: 'Sport', hintZh: '黑白格子用脚踢进球门', hintEn: 'Black & white kicked ball' },
  { word: '钓鱼', aliases: ['fishing'], categoryZh: '运动', categoryEn: 'Hobby', hintZh: '坐在河边拿鱼竿等鱼上钩', hintEn: 'Waiting by water with a rod' },
  { word: '滑雪', aliases: ['ski', 'skiing'], categoryZh: '运动', categoryEn: 'Sport', hintZh: '冬天踩着雪板从山坡滑下', hintEn: 'Gliding down snowy slopes' },
  { word: '游泳', aliases: ['swimming'], categoryZh: '运动', categoryEn: 'Sport', hintZh: '在水池里划水前进', hintEn: 'Moving through water' },
  { word: '放风筝', aliases: ['风筝', 'kite'], categoryZh: '运动', categoryEn: 'Hobby', hintZh: '春天拉着长线让它飞上天', hintEn: 'Flown on a string in wind' },
  { word: '保龄球', aliases: ['bowling'], categoryZh: '运动', categoryEn: 'Sport', hintZh: '滚出重球击倒十个瓶子', hintEn: 'Roll heavy ball at 10 pins' },
  { word: '魔术师', aliases: ['魔术', 'magician'], categoryZh: '趣味', categoryEn: 'Fun', hintZh: '戴高礼帽挥魔杖变兔子', hintEn: 'Pulls rabbit from top hat' },
  { word: '海盗', aliases: ['海盗船', 'pirate'], categoryZh: '趣味', categoryEn: 'Fun', hintZh: '戴独眼罩寻找藏宝图', hintEn: 'Eye-patch treasure hunter' },
  { word: '宇航员', aliases: ['太空人', 'astronaut'], categoryZh: '趣味', categoryEn: 'Fun', hintZh: '穿着白太空服在月球漫步', hintEn: 'Walks on the moon' },
  { word: '幽灵', aliases: ['鬼魂', 'ghost'], categoryZh: '趣味', categoryEn: 'Fun', hintZh: '飘在空中的白色床单小怪', hintEn: 'Floating spooky white sheet' },
  { word: '外星人', aliases: ['UFO', '飞碟', 'alien'], categoryZh: '趣味', categoryEn: 'Fun', hintZh: '坐着飞碟来地球的大头访客', hintEn: 'Visitor from outer space' },
];

export function pickWordChoices(usedWords: Set<string>, count = 3): DrawGuessWord[] {
  const unused = DRAW_GUESS_WORDS.filter((w) => !usedWords.has(w.word));
  const pool = unused.length >= count ? [...unused] : [...DRAW_GUESS_WORDS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export function normalizeGuessText(raw: string): string {
  return raw.trim().toLowerCase().replace(/[\s，。！？、,.!?'"“”‘’]/g, '');
}

export function isGuessMatch(rawGuess: string, target: DrawGuessWord): boolean {
  const clean = normalizeGuessText(rawGuess);
  if (!clean) return false;
  if (clean === normalizeGuessText(target.word)) return true;
  if (target.aliases?.some((a) => normalizeGuessText(a) === clean)) return true;
  return false;
}
