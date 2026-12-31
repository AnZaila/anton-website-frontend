export type WeaponId = 'rifle' | 'shotgun' | 'dual_smg' | 'minigun' | 'flamethrower' | 'railgun' | 'plasma';

export type OutfitId = 'agent' | 'hazmat' | 'cowboy' | 'ninja' | 'riot' | 'marine';

export type RunSkillId =
  | 'multishot'
  | 'rapidfire'
  | 'pierce'
  | 'damage'
  | 'crit'
  | 'drone'
  | 'sawblade'
  | 'molotov'
  | 'tesla'
  | 'turret'
  | 'cryo'
  | 'orbital'
  | 'shield'
  | 'boots'
  | 'magnet'
  | 'vitality'
  | 'evo_sawblade'
  | 'evo_tesla'
  | 'evo_drone';

export type MetaUpgradeId = 'attack' | 'armor' | 'agility' | 'greed';

export type WeaponSpec = {
  id: WeaponId;
  nameZh: string;
  nameEn: string;
  tagZh: string;
  tagEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  damage: number;
  fireRate: number; // shots/sec
  pellets: number;
  spread: number; // radians
  bulletSpeed: number; // world units/sec
  pierce: number;
  knockback: number;
  range: number; // world units
  splashRadius: number; // >0 for AoE explosion
  isBeam?: boolean;
  isFlame?: boolean;
  moveSpeedBonus?: number;
  color: string;
  muzzleColor: string;
  bodyColor: string;
  accentColor: string;
};

export type OutfitSpec = {
  id: OutfitId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  visor: string;
  bonusTextZh: string;
  bonusTextEn: string;
  ultNameZh: string;
  ultNameEn: string;
  ultDescZh: string;
  ultDescEn: string;
  ultColor: string;
  bonus: {
    hp?: number;
    speed?: number;
    crit?: number;
    damage?: number;
    pickup?: number;
  };
};

export type RunSkillSpec = {
  id: RunSkillId;
  kind: 'weapon' | 'gadget' | 'passive' | 'evolution';
  nameZh: string;
  nameEn: string;
  descZh: (nextLv: number) => string;
  descEn: (nextLv: number) => string;
  maxLevel: number;
  color: string;
  badgeZh: string;
  badgeEn: string;
  isEvolution?: boolean;
  requires?: [RunSkillId, RunSkillId];
};

export type MetaUpgradeSpec = {
  id: MetaUpgradeId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  color: string;
};

export type ZombieMetaProgress = {
  gold: number;
  unlockedWeapons: WeaponId[];
  unlockedOutfits: OutfitId[];
  selectedWeapon: WeaponId;
  selectedOutfit: OutfitId;
  metaLevels: Record<MetaUpgradeId, number>;
  bestTimeSec: number;
  bestKills: number;
  bestWave: number;
};

export type DifficultyId = 'normal' | 'hard' | 'nightmare';

export type DifficultySpec = {
  id: DifficultyId;
  nameZh: string;
  nameEn: string;
  subZh: string;
  subEn: string;
  hpMult: number;
  speedMult: number;
  dmgMult: number;
  spawnMult: number;
  goldMult: number;
  bossIntervalSec: number;
  color: string;
};

export const DIFFICULTIES: DifficultySpec[] = [
  {
    id: 'normal',
    nameZh: '普通',
    nameEn: 'Normal',
    subZh: '标准尸潮 · 1× 金币',
    subEn: 'Standard · 1× Gold',
    hpMult: 1.35,
    speedMult: 1.12,
    dmgMult: 1.25,
    spawnMult: 1.3,
    goldMult: 1.0,
    bossIntervalSec: 55,
    color: '#22C55E',
  },
  {
    id: 'hard',
    nameZh: '困难',
    nameEn: 'Hard',
    subZh: '高压尸潮 · 1.6× 金币',
    subEn: 'Intense · 1.6× Gold',
    hpMult: 2.25,
    speedMult: 1.28,
    dmgMult: 1.7,
    spawnMult: 1.8,
    goldMult: 1.6,
    bossIntervalSec: 45,
    color: '#E5A93C',
  },
  {
    id: 'nightmare',
    nameZh: '噩梦',
    nameEn: 'Nightmare',
    subZh: '炼狱狂潮 · 2.5× 金币',
    subEn: 'Brutal · 2.5× Gold',
    hpMult: 3.6,
    speedMult: 1.44,
    dmgMult: 2.4,
    spawnMult: 2.45,
    goldMult: 2.5,
    bossIntervalSec: 35,
    color: '#EF4444',
  },
];

export const DIFFICULTY_MAP: Record<DifficultyId, DifficultySpec> = Object.fromEntries(
  DIFFICULTIES.map((d) => [d.id, d]),
) as Record<DifficultyId, DifficultySpec>;

const DIFFICULTY_KEY = 'anton-zombie-survivor-difficulty-v1';

export function loadZombieDifficulty(): DifficultyId {
  try {
    const raw = localStorage.getItem(DIFFICULTY_KEY);
    if (raw === 'normal' || raw === 'hard' || raw === 'nightmare') return raw;
  } catch {
    /* ignore */
  }
  return 'normal';
}

export function saveZombieDifficulty(diff: DifficultyId) {
  try {
    localStorage.setItem(DIFFICULTY_KEY, diff);
  } catch {
    /* ignore */
  }
}

export type ZombieRunCheckpoint = {
  savedAt: string;
  difficulty?: DifficultyId;
  weapon: WeaponId;
  outfit: OutfitId;
  elapsedSec: number;
  wave: number;
  kills: number;
  goldEarned: number;
  level: number;
  xp: number;
  xpNext: number;
  hp: number;
  maxHp: number;
  ultCharge?: number;
  skills: Partial<Record<RunSkillId, number>>;
};

// World-unit tuned stats (1 unit ≈ 1 meter in the 88×88 3D city arena)
export const WEAPONS: WeaponSpec[] = [
  {
    id: 'rifle',
    nameZh: 'M4 突击步枪',
    nameEn: 'M4 Assault Rifle',
    tagZh: '均衡全自动',
    tagEn: 'Balanced Auto',
    descZh: '射速稳健、弹道精准的战术步枪，配全息瞄具与枪口焰，适合游走压制尸群。',
    descEn: 'Reliable full-auto tactical rifle with holographic sight and crisp accuracy.',
    cost: 0,
    damage: 25,
    fireRate: 5.4,
    pellets: 1,
    spread: 0.055,
    bulletSpeed: 34,
    pierce: 0,
    knockback: 4.2,
    range: 20,
    splashRadius: 0,
    color: '#FBBF24',
    muzzleColor: '#FEF08A',
    bodyColor: '#334155',
    accentColor: '#38BDF8',
  },
  {
    id: 'shotgun',
    nameZh: '双管重型霰弹',
    nameEn: 'Twin Heavy Shotgun',
    tagZh: '扇形击退',
    tagEn: 'Spread Knockback',
    descZh: '双管齐发轰出 5 枚钢珠，近距离瞬间撕碎贴脸尸群并强力击退。',
    descEn: 'Twin-barrel buckshot blast with devastating close-range knockback.',
    cost: 120,
    damage: 20,
    fireRate: 1.7,
    pellets: 5,
    spread: 0.44,
    bulletSpeed: 30,
    pierce: 1,
    knockback: 9.5,
    range: 14,
    splashRadius: 0,
    color: '#FB923C',
    muzzleColor: '#FED7AA',
    bodyColor: '#7C2D12',
    accentColor: '#F97316',
  },
  {
    id: 'dual_smg',
    nameZh: '双持冲锋枪',
    nameEn: 'Dual SMGs',
    tagZh: '高速双枪',
    tagEn: 'Twin Rapid',
    descZh: '左右手同步倾泻高速弹雨，附带 +10% 移速加成，灵动拉扯尸潮。',
    descEn: 'Twin submachine guns firing dual streams with +10% move speed.',
    cost: 200,
    damage: 14,
    fireRate: 10.5,
    pellets: 2,
    spread: 0.14,
    bulletSpeed: 35,
    pierce: 0,
    knockback: 2.6,
    range: 17,
    splashRadius: 0,
    moveSpeedBonus: 0.1,
    color: '#38BDF8',
    muzzleColor: '#BAE6FD',
    bodyColor: '#1E293B',
    accentColor: '#38BDF8',
  },
  {
    id: 'minigun',
    nameZh: '六管加特林',
    nameEn: 'Rotary Minigun',
    tagZh: '暴雨弹幕',
    tagEn: 'Bullet Storm',
    descZh: '真实高速旋转六管机枪与红漆弹鼓，倾泻灼热曳光弹幕，割草爽感拉满。',
    descEn: 'Spinning 6-barrel rotary cannon unleashing an unstoppable tracer storm.',
    cost: 280,
    damage: 15,
    fireRate: 13.0,
    pellets: 1,
    spread: 0.15,
    bulletSpeed: 36,
    pierce: 0,
    knockback: 2.5,
    range: 20,
    splashRadius: 0,
    color: '#FACC15',
    muzzleColor: '#FEF9C3',
    bodyColor: '#1E293B',
    accentColor: '#EF4444',
  },
  {
    id: 'flamethrower',
    nameZh: '重型喷火器',
    nameEn: 'Heavy Flamethrower',
    tagZh: '穿透烈焰',
    tagEn: 'Piercing Flame',
    descZh: '喷射扇形高温烈焰贯穿整排尸群并附加持续灼烧，近中距清潮神器。',
    descEn: 'Wide piercing flame cone that ignites hordes with burning damage.',
    cost: 360,
    damage: 16,
    fireRate: 10.5,
    pellets: 3,
    spread: 0.36,
    bulletSpeed: 22,
    pierce: 5,
    knockback: 2.2,
    range: 12,
    splashRadius: 0,
    isFlame: true,
    color: '#FB923C',
    muzzleColor: '#FEF08A',
    bodyColor: '#991B1B',
    accentColor: '#F59E0B',
  },
  {
    id: 'railgun',
    nameZh: '电磁脉冲狙击',
    nameEn: 'Pulse Railgun',
    tagZh: '贯穿雷束',
    tagEn: 'Piercing Beam',
    descZh: '双导轨高压电磁枪，瞬间射出贯穿整排丧尸的湛蓝电弧雷束，专克巨尸与 Boss。',
    descEn: 'Twin-rail electromagnetic sniper piercing entire lines of undead.',
    cost: 460,
    damage: 92,
    fireRate: 1.3,
    pellets: 1,
    spread: 0.012,
    bulletSpeed: 65,
    pierce: 8,
    knockback: 7.5,
    range: 27,
    splashRadius: 0,
    isBeam: true,
    color: '#38BDF8',
    muzzleColor: '#E0F2FE',
    bodyColor: '#0F172A',
    accentColor: '#22D3EE',
  },
  {
    id: 'plasma',
    nameZh: '等离子火箭筒',
    nameEn: 'Plasma Launcher',
    tagZh: '爆裂火海',
    tagEn: 'AoE Blast',
    descZh: '扛肩式高能等离子炮，命中瞬间引发 3D 冲击波爆破并点燃焦土火海。',
    descEn: 'Shoulder-mounted plasma cannon creating fiery AoE shockwave blasts.',
    cost: 680,
    damage: 78,
    fireRate: 1.4,
    pellets: 1,
    spread: 0.04,
    bulletSpeed: 24,
    pierce: 0,
    knockback: 11.5,
    range: 21,
    splashRadius: 4.2,
    color: '#C084FC',
    muzzleColor: '#F5D0FE',
    bodyColor: '#3B0764',
    accentColor: '#E879F9',
  },
];

export const WEAPON_MAP: Record<WeaponId, WeaponSpec> = Object.fromEntries(
  WEAPONS.map((w) => [w.id, w]),
) as Record<WeaponId, WeaponSpec>;

export const OUTFITS: OutfitSpec[] = [
  {
    id: 'agent',
    nameZh: '末日特工',
    nameEn: 'Tactical Agent',
    descZh: '深蓝防弹战术背心、夜视护目镜与战术背包，均衡干练。',
    descEn: 'Navy ballistic vest, cyan night-vision goggles & tactical pack.',
    cost: 0,
    primary: '#1E3A5F',
    secondary: '#0F172A',
    accent: '#38BDF8',
    skin: '#FDBA74',
    visor: '#22D3EE',
    bonusTextZh: '全属性均衡',
    bonusTextEn: 'Balanced stats',
    ultNameZh: '天基核脉冲',
    ultNameEn: 'Orbital Barrage',
    ultDescZh: '召唤 5 道连续轨道天基激光锁定高威胁目标轰炸并清除周边敌弹',
    ultDescEn: 'Calls 5 staggered orbital sky beams on top threats & clears enemy shots',
    ultColor: '#38BDF8',
    bonus: {},
  },
  {
    id: 'hazmat',
    nameZh: '生化防化服',
    nameEn: 'Hazmat Suit',
    descZh: '明黄生化连体服配双氧气瓶背囊与绿色防毒面罩，肉度拉满。',
    descEn: 'Biohazard yellow suit with twin oxygen tanks & respirator.',
    cost: 100,
    primary: '#EAB308',
    secondary: '#A16207',
    accent: '#4ADE80',
    skin: '#334155',
    visor: '#86EFAC',
    bonusTextZh: '生命上限 +25',
    bonusTextEn: 'Max HP +25',
    ultNameZh: '绝对零度领域',
    ultNameEn: 'Absolute Zero',
    ultDescZh: '展开 11m 巨型冰刺寒霜穹顶，深度冰冻范围丧尸 5.2s 并附带 45% 易伤',
    ultDescEn: 'Unleashes an 11m frost dome freezing zombies for 5.2s with +45% brittle',
    ultColor: '#7DD3FC',
    bonus: { hp: 25 },
  },
  {
    id: 'cowboy',
    nameZh: '荒野牛仔',
    nameEn: 'Wasteland Cowboy',
    descZh: '立体宽檐皮帽、风衣与随风摆动的赤红披风，枪枪致命暴击。',
    descEn: 'Sculpted wide-brim hat & crimson poncho — deadly crit bonus.',
    cost: 180,
    primary: '#92400E',
    secondary: '#451A03',
    accent: '#EF4444',
    skin: '#FDBA74',
    visor: '#FEF3C7',
    bonusTextZh: '暴击率 +12%',
    bonusTextEn: 'Crit Chance +12%',
    ultNameZh: '午时死神齐射',
    ultNameEn: 'High Noon',
    ultDescZh: '4 秒狂热暴击态：100% 暴击、射速 ×2.4、穿透 +4，火力全开倾泻',
    ultDescEn: '4s overdrive: 100% crit, 2.4x fire rate & +4 bullet pierce',
    ultColor: '#F97316',
    bonus: { crit: 0.12 },
  },
  {
    id: 'ninja',
    nameZh: '赛博忍者',
    nameEn: 'Cyber Ninja',
    descZh: '暗影护甲配交叉武士刀、霓虹面罩与发光飘带，疾风走位。',
    descEn: 'Obsidian armor, crossed katanas & glowing cyber scarf.',
    cost: 280,
    primary: '#18181B',
    secondary: '#27272A',
    accent: '#EC4899',
    skin: '#FDE68A',
    visor: '#F472B6',
    bonusTextZh: '移速 +16%',
    bonusTextEn: 'Move Speed +16%',
    ultNameZh: '雷霆影刃乱舞',
    ultNameEn: 'Thunder Slash',
    ultDescZh: '无敌穿梭 5 段高速雷电影斩，在尸群间闪现暴击并留下霓虹电弧',
    ultDescEn: 'Invulnerable 5-dash neon lightning omni-slash across nearby zombies',
    ultColor: '#EC4899',
    bonus: { speed: 0.16 },
  },
  {
    id: 'riot',
    nameZh: '重装防暴兵',
    nameEn: 'Riot Trooper',
    descZh: '重型防暴肩甲、防弹头盔与琥珀面甲，硬刚尸潮正面推进。',
    descEn: 'Heavy armored pauldrons & ballistic amber shield helmet.',
    cost: 420,
    primary: '#334155',
    secondary: '#0F172A',
    accent: '#F59E0B',
    skin: '#475569',
    visor: '#FBBF24',
    bonusTextZh: '生命 +40 · 伤害 +10%',
    bonusTextEn: 'HP +40 · DMG +10%',
    ultNameZh: '堡垒神盾震击',
    ultNameEn: 'Aegis Shockwave',
    ultDescZh: '立即回复 35% 生命 + 6 秒强化护盾，并释放 11m 震荡波击飞尸群清弹幕',
    ultDescEn: 'Heals 35% HP, grants 6s Aegis shield & 11m knockback shockwave',
    ultColor: '#F59E0B',
    bonus: { hp: 40, damage: 0.1 },
  },
  {
    id: 'marine',
    nameZh: '星际陆战',
    nameEn: 'Star Marine',
    descZh: '纯白外骨骼动力战甲与双喷口蓝焰推进背包，顶级全能涂装。',
    descEn: 'White exo-armor with glowing twin plasma thrusters.',
    cost: 600,
    primary: '#E2E8F0',
    secondary: '#1D4ED8',
    accent: '#38BDF8',
    skin: '#1E293B',
    visor: '#38BDF8',
    bonusTextZh: '伤害 +18% · 吸取 +35%',
    bonusTextEn: 'DMG +18% · Magnet +35%',
    ultNameZh: '地狱火地毯空袭',
    ultNameEn: 'Hellfire Carpet',
    ultDescZh: '呼叫轨道轰炸机投下 8 枚连环集束等离子弹，引发 3D 连环火海大爆炸',
    ultDescEn: 'Calls 8 staggered cluster bombs triggering 3D explosions & fire pools',
    ultColor: '#FB923C',
    bonus: { damage: 0.18, pickup: 0.35 },
  },
];

export const OUTFIT_MAP: Record<OutfitId, OutfitSpec> = Object.fromEntries(
  OUTFITS.map((o) => [o.id, o]),
) as Record<OutfitId, OutfitSpec>;

export const META_UPGRADES: MetaUpgradeSpec[] = [
  {
    id: 'attack',
    nameZh: '枪械改装',
    nameEn: 'Firepower',
    descZh: '每级永久提升 +10% 全部伤害',
    descEn: '+10% total damage per level',
    maxLevel: 5,
    baseCost: 60,
    costStep: 70,
    color: '#EF4444',
  },
  {
    id: 'armor',
    nameZh: '复合防弹衣',
    nameEn: 'Kevlar Armor',
    descZh: '每级永久提升 +20 生命上限',
    descEn: '+20 max HP per level',
    maxLevel: 5,
    baseCost: 55,
    costStep: 65,
    color: '#10B981',
  },
  {
    id: 'agility',
    nameZh: '战术推进靴',
    nameEn: 'Sprint Rig',
    descZh: '每级永久提升 +6% 移动速度',
    descEn: '+6% move speed per level',
    maxLevel: 5,
    baseCost: 50,
    costStep: 60,
    color: '#3B82F6',
  },
  {
    id: 'greed',
    nameZh: '战利品雷达',
    nameEn: 'Loot Radar',
    descZh: '每级永久提升 +20% 金币收益与磁吸范围',
    descEn: '+20% Gold gain & pickup radius per level',
    maxLevel: 5,
    baseCost: 50,
    costStep: 60,
    color: '#F59E0B',
  },
];

export const RUN_SKILLS: RunSkillSpec[] = [
  {
    id: 'multishot',
    kind: 'weapon',
    nameZh: '分裂弹匣',
    nameEn: 'Split Shot',
    descZh: (lv) => `主武器每次射击额外增加 +${lv} 发子弹`,
    descEn: (lv) => `Main gun fires +${lv} extra projectile(s) per burst`,
    maxLevel: 4,
    color: '#F97316',
    badgeZh: '火力',
    badgeEn: 'Weapon',
  },
  {
    id: 'rapidfire',
    kind: 'weapon',
    nameZh: '超频扳机',
    nameEn: 'Rapid Trigger',
    descZh: (lv) => `主武器射速提升 +${lv * 22}%`,
    descEn: (lv) => `Main gun fire rate +${lv * 22}%`,
    maxLevel: 5,
    color: '#FACC15',
    badgeZh: '射速',
    badgeEn: 'RoF',
  },
  {
    id: 'pierce',
    kind: 'weapon',
    nameZh: '钨芯穿甲弹',
    nameEn: 'Armor Piercing',
    descZh: (lv) => `子弹穿透数量 +${lv}，贯穿尸群更轻松`,
    descEn: (lv) => `Bullets pierce +${lv} additional target(s)`,
    maxLevel: 4,
    color: '#38BDF8',
    badgeZh: '穿透',
    badgeEn: 'Pierce',
  },
  {
    id: 'damage',
    kind: 'weapon',
    nameZh: '高爆弹头',
    nameEn: 'Hollow Points',
    descZh: (lv) => `所有武器与技能伤害 +${lv * 24}%`,
    descEn: (lv) => `All weapon & gadget damage +${lv * 24}%`,
    maxLevel: 5,
    color: '#EF4444',
    badgeZh: '增伤',
    badgeEn: 'DMG',
  },
  {
    id: 'crit',
    kind: 'weapon',
    nameZh: '致命暴击芯片',
    nameEn: 'Crit Module',
    descZh: (lv) => `暴击率 +${lv * 12}%（造成 2 倍金色暴击）`,
    descEn: (lv) => `+${lv * 12}% critical chance (2× golden crit)`,
    maxLevel: 4,
    color: '#F59E0B',
    badgeZh: '暴击',
    badgeEn: 'Crit',
  },
  {
    id: 'drone',
    kind: 'gadget',
    nameZh: '浮游攻击无人机',
    nameEn: 'Combat Drone',
    descZh: (lv) => `召唤 ${Math.min(3, Math.ceil(lv / 1.5))} 架 3D 悬停机枪无人机自动点射`,
    descEn: (lv) => `Deploy ${Math.min(3, Math.ceil(lv / 1.5))} auto-firing 3D hover drone(s)`,
    maxLevel: 5,
    color: '#06B6D4',
    badgeZh: '副武',
    badgeEn: 'Gadget',
  },
  {
    id: 'sawblade',
    kind: 'gadget',
    nameZh: '等离子旋转锯刃',
    nameEn: 'Orbital Sawblade',
    descZh: (lv) => `${lv + 1} 把高速旋转发光锯刃护体绞杀贴脸丧尸`,
    descEn: (lv) => `${lv + 1} spinning plasma blades shred nearby zombies`,
    maxLevel: 5,
    color: '#EC4899',
    badgeZh: '副武',
    badgeEn: 'Gadget',
  },
  {
    id: 'molotov',
    kind: 'gadget',
    nameZh: '烈焰燃烧瓶',
    nameEn: 'Molotov Cocktail',
    descZh: (lv) => `定时向尸群投掷 ${Math.min(3, Math.ceil(lv / 2))} 枚燃烧瓶，留下灼烧火海`,
    descEn: (lv) => `Toss ${Math.min(3, Math.ceil(lv / 2))} firebombs leaving burning fire pools`,
    maxLevel: 5,
    color: '#FB923C',
    badgeZh: '副武',
    badgeEn: 'Gadget',
  },
  {
    id: 'tesla',
    kind: 'gadget',
    nameZh: '特斯拉连锁闪电',
    nameEn: 'Tesla Arc',
    descZh: (lv) => `周期劈下高压 3D 闪电链，弹跳电击 ${lv + 2} 只丧尸`,
    descEn: (lv) => `Periodic 3D lightning arcs jumping across ${lv + 2} zombies`,
    maxLevel: 5,
    color: '#A855F7',
    badgeZh: '副武',
    badgeEn: 'Gadget',
  },
  {
    id: 'turret',
    kind: 'gadget',
    nameZh: '自动哨戒炮台',
    nameEn: 'Sentry Turret',
    descZh: (lv) => `每隔 ${Math.max(6, 12 - lv)} 秒部署 1 座 3D 双管机枪塔自动扫射（最多 ${Math.min(3, 1 + Math.floor(lv / 2))} 座）`,
    descEn: (lv) => `Deploy a 3D twin-barrel auto turret every ${Math.max(6, 12 - lv)}s`,
    maxLevel: 5,
    color: '#22D3EE',
    badgeZh: '副武',
    badgeEn: 'Gadget',
  },
  {
    id: 'cryo',
    kind: 'gadget',
    nameZh: '极寒液氮雷',
    nameEn: 'Cryo Grenade',
    descZh: (lv) => `定时向尸群投掷冰霜雷，范围减速 50% 并使受击增伤 +${20 + lv * 6}%`,
    descEn: (lv) => `Freeze hordes (-50% speed) & apply +${20 + lv * 6}% brittle damage`,
    maxLevel: 5,
    color: '#60A5FA',
    badgeZh: '控场',
    badgeEn: 'Frost',
  },
  {
    id: 'orbital',
    kind: 'gadget',
    nameZh: '卫星轨道光束',
    nameEn: 'Orbital Strike',
    descZh: (lv) => `锁定高血量目标降下天基激光柱轰杀（冷却 ${Math.max(2.6, 5.6 - lv * 0.55).toFixed(1)}s）`,
    descEn: (lv) => `Lock highest-HP target with a sky laser pillar every ${Math.max(2.6, 5.6 - lv * 0.55).toFixed(1)}s`,
    maxLevel: 5,
    color: '#38BDF8',
    badgeZh: '重击',
    badgeEn: 'Orbital',
  },
  {
    id: 'shield',
    kind: 'passive',
    nameZh: '能量护盾发生器',
    nameEn: 'Energy Shield',
    descZh: (lv) => `每 ${Math.max(6, 16 - lv * 2.5)} 秒生成护盾抵挡 1 次任意伤害（含激光/炮弹）并震退周围丧尸`,
    descEn: (lv) => `Block 1 full hit every ${Math.max(6, 16 - lv * 2.5)}s & blast zombies away`,
    maxLevel: 4,
    color: '#2DD4BF',
    badgeZh: '护盾',
    badgeEn: 'Shield',
  },
  {
    id: 'boots',
    kind: 'passive',
    nameZh: '氮气疾跑靴',
    nameEn: 'Nitro Boots',
    descZh: (lv) => `移动速度 +${lv * 14}%，轻松风筝尸潮`,
    descEn: (lv) => `Move speed +${lv * 14}% for effortless kiting`,
    maxLevel: 4,
    color: '#3B82F6',
    badgeZh: '机动',
    badgeEn: 'Speed',
  },
  {
    id: 'magnet',
    kind: 'passive',
    nameZh: '引力磁铁核心',
    nameEn: 'Magnet Core',
    descZh: (lv) => `经验晶石与金币吸取半径 +${lv * 45}%`,
    descEn: (lv) => `XP crystal & Gold magnet radius +${lv * 45}%`,
    maxLevel: 4,
    color: '#6366F1',
    badgeZh: '磁吸',
    badgeEn: 'Magnet',
  },
  {
    id: 'vitality',
    kind: 'passive',
    nameZh: '纳米修复血清',
    nameEn: 'Nano Regen',
    descZh: (lv) => `立即恢复 35 生命，上限 +${lv * 25} 并每秒回血`,
    descEn: (lv) => `Heal +35 HP now, +${lv * 25} max HP & passive regen`,
    maxLevel: 4,
    color: '#10B981',
    badgeZh: '生存',
    badgeEn: 'HP',
  },
  // Super-Weapon Evolutions (unlocked when Gadget reaches Lv.5 + paired Passive >= Lv.1!)
  {
    id: 'evo_sawblade',
    kind: 'evolution',
    nameZh: '猩红锯刃风暴',
    nameEn: 'Crimson Sawstorm',
    descZh: () => '超武进化：6 把巨型猩红等离子锯刃极速飞旋，撕裂一切靠近的尸潮！',
    descEn: () => 'EVOLUTION: 6 giant crimson plasma sawblades spinning at overdrive speed!',
    maxLevel: 1,
    color: '#F43F5E',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['sawblade', 'boots'],
  },
  {
    id: 'evo_tesla',
    kind: 'evolution',
    nameZh: '雷神天罚',
    nameEn: 'Thor Storm',
    descZh: () => '超武进化：高频落雷狂潮连续劈下，瞬间连锁电击 10 只丧尸并附带巨额伤害！',
    descEn: () => 'EVOLUTION: Rapid super-lightning storm chaining across 10 targets!',
    maxLevel: 1,
    color: '#E5A93C',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['tesla', 'magnet'],
  },
  {
    id: 'evo_drone',
    kind: 'evolution',
    nameZh: '导弹武装无人机',
    nameEn: 'Missile Drones',
    descZh: () => '超武进化：3 架重装战机无人机持续齐射高爆追踪微导，范围轰炸清屏！',
    descEn: () => 'EVOLUTION: 3 armored drones firing explosive AoE micro-missiles!',
    maxLevel: 1,
    color: '#F59E0B',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['drone', 'rapidfire'],
  },
];

export const RUN_SKILL_MAP: Record<RunSkillId, RunSkillSpec> = Object.fromEntries(
  RUN_SKILLS.map((s) => [s.id, s]),
) as Record<RunSkillId, RunSkillSpec>;

const VALID_WEAPONS = new Set<string>(WEAPONS.map((w) => w.id));
const VALID_OUTFITS = new Set<string>(OUTFITS.map((o) => o.id));

export function makeDefaultZombieProgress(): ZombieMetaProgress {
  return {
    gold: 0,
    unlockedWeapons: ['rifle'],
    unlockedOutfits: ['agent'],
    selectedWeapon: 'rifle',
    selectedOutfit: 'agent',
    metaLevels: { attack: 0, armor: 0, agility: 0, greed: 0 },
    bestTimeSec: 0,
    bestKills: 0,
    bestWave: 0,
  };
}

export function sanitizeZombieProgress(raw: unknown): ZombieMetaProgress {
  const def = makeDefaultZombieProgress();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, max = 10_000_000) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.floor(v)) : 0;

  const unlockedWeapons = Array.isArray(r.unlockedWeapons)
    ? [...new Set(['rifle', ...r.unlockedWeapons.filter((x): x is WeaponId => typeof x === 'string' && VALID_WEAPONS.has(x))])]
    : ['rifle'];
  const unlockedOutfits = Array.isArray(r.unlockedOutfits)
    ? [...new Set(['agent', ...r.unlockedOutfits.filter((x): x is OutfitId => typeof x === 'string' && VALID_OUTFITS.has(x))])]
    : ['agent'];

  const selectedWeapon =
    typeof r.selectedWeapon === 'string' && unlockedWeapons.includes(r.selectedWeapon as WeaponId)
      ? (r.selectedWeapon as WeaponId)
      : 'rifle';
  const selectedOutfit =
    typeof r.selectedOutfit === 'string' && unlockedOutfits.includes(r.selectedOutfit as OutfitId)
      ? (r.selectedOutfit as OutfitId)
      : 'agent';

  const ml = (r.metaLevels && typeof r.metaLevels === 'object' ? r.metaLevels : {}) as Record<string, unknown>;
  return {
    gold: num(r.gold),
    unlockedWeapons: unlockedWeapons as WeaponId[],
    unlockedOutfits: unlockedOutfits as OutfitId[],
    selectedWeapon,
    selectedOutfit,
    metaLevels: {
      attack: Math.min(5, num(ml.attack, 5)),
      armor: Math.min(5, num(ml.armor, 5)),
      agility: Math.min(5, num(ml.agility, 5)),
      greed: Math.min(5, num(ml.greed, 5)),
    },
    bestTimeSec: num(r.bestTimeSec, 86400),
    bestKills: num(r.bestKills),
    bestWave: num(r.bestWave, 999),
  };
}

export function rollThreeSkills(current: Partial<Record<RunSkillId, number>>): RunSkillSpec[] {
  // 1. Check if any Super-Weapon Evolution is ready (Gadget Lv.5 + Paired Passive >= 1)
  const readyEvos = RUN_SKILLS.filter((s) => {
    if (!s.isEvolution || !s.requires) return false;
    if ((current[s.id] ?? 0) >= s.maxLevel) return false;
    const [reqGadget, reqPassive] = s.requires;
    return (current[reqGadget] ?? 0) >= RUN_SKILL_MAP[reqGadget].maxLevel && (current[reqPassive] ?? 0) >= 1;
  });

  // 2. Normal skill pool (exclude evolutions)
  const pool = RUN_SKILLS.filter((s) => !s.isEvolution && (current[s.id] ?? 0) < s.maxLevel);
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const picked: RunSkillSpec[] = [];
  if (readyEvos.length > 0) picked.push(readyEvos[0]);
  for (const s of copy) {
    if (picked.length >= 3) break;
    picked.push(s);
  }
  return picked;
}

const CHECKPOINT_KEY = 'anton-zombie-survivor-checkpoint-v1';

export function loadZombieCheckpoint(): ZombieRunCheckpoint | null {
  try {
    const raw = localStorage.getItem(CHECKPOINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ZombieRunCheckpoint;
    if (
      !parsed ||
      typeof parsed.elapsedSec !== 'number' ||
      !VALID_WEAPONS.has(parsed.weapon) ||
      !VALID_OUTFITS.has(parsed.outfit)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveZombieCheckpoint(cp: ZombieRunCheckpoint | null) {
  try {
    if (!cp) {
      localStorage.removeItem(CHECKPOINT_KEY);
    } else {
      localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(cp));
    }
  } catch {
    /* ignore storage errors */
  }
}

export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type ShadowQuality = 'off' | 'medium' | 'high';
export type LightingMood = 'dusk' | 'day' | 'night';
export type VfxDensity = 'low' | 'medium' | 'high';

export type ZombieGraphicsSettings = {
  preset: QualityPreset;
  shadows: ShadowQuality;
  renderScale: number; // 0.75 | 1 | 1.5 | 2
  lightingMood: LightingMood;
  vfxDensity: VfxDensity;
  screenShake: boolean;
  damageNumbers: boolean;
  bgmEnabled: boolean;
};

const SETTINGS_KEY = 'anton-zombie-survivor-settings-v2';
const LEGACY_SETTINGS_KEY = 'anton-zombie-survivor-settings-v1';

export function presetToSettings(
  preset: QualityPreset,
  prev?: Partial<ZombieGraphicsSettings>,
): ZombieGraphicsSettings {
  const base = {
    lightingMood: prev?.lightingMood ?? ('night' as LightingMood),
    screenShake: prev?.screenShake ?? true,
    damageNumbers: prev?.damageNumbers ?? true,
    bgmEnabled: prev?.bgmEnabled ?? true,
  };
  if (preset === 'low') {
    return { ...base, preset, shadows: 'off', renderScale: 0.85, vfxDensity: 'low' };
  }
  if (preset === 'medium') {
    return { ...base, preset, shadows: 'medium', renderScale: 1, vfxDensity: 'medium' };
  }
  if (preset === 'ultra') {
    return { ...base, preset, shadows: 'high', renderScale: 2, vfxDensity: 'high' };
  }
  return { ...base, preset: 'high', shadows: 'high', renderScale: 1.5, vfxDensity: 'high' };
}

export function loadZombieSettings(): ZombieGraphicsSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ZombieGraphicsSettings>;
      return {
        preset: parsed.preset === 'low' || parsed.preset === 'medium' || parsed.preset === 'high' || parsed.preset === 'ultra' ? parsed.preset : 'high',
        shadows: parsed.shadows === 'off' || parsed.shadows === 'medium' || parsed.shadows === 'high' ? parsed.shadows : 'high',
        renderScale: typeof parsed.renderScale === 'number' && parsed.renderScale >= 0.7 && parsed.renderScale <= 2 ? parsed.renderScale : 1.5,
        lightingMood: parsed.lightingMood === 'dusk' || parsed.lightingMood === 'day' || parsed.lightingMood === 'night' ? parsed.lightingMood : 'night',
        vfxDensity: parsed.vfxDensity === 'low' || parsed.vfxDensity === 'medium' || parsed.vfxDensity === 'high' ? parsed.vfxDensity : 'high',
        screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : true,
        damageNumbers: typeof parsed.damageNumbers === 'boolean' ? parsed.damageNumbers : true,
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
      };
    }
    // Migrate non-mood preferences from v1 while adopting the new 'night' default lighting mood
    const legacy = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Partial<ZombieGraphicsSettings>;
      return {
        preset: parsed.preset === 'low' || parsed.preset === 'medium' || parsed.preset === 'high' || parsed.preset === 'ultra' ? parsed.preset : 'high',
        shadows: parsed.shadows === 'off' || parsed.shadows === 'medium' || parsed.shadows === 'high' ? parsed.shadows : 'high',
        renderScale: typeof parsed.renderScale === 'number' && parsed.renderScale >= 0.7 && parsed.renderScale <= 2 ? parsed.renderScale : 1.5,
        lightingMood: 'night',
        vfxDensity: parsed.vfxDensity === 'low' || parsed.vfxDensity === 'medium' || parsed.vfxDensity === 'high' ? parsed.vfxDensity : 'high',
        screenShake: typeof parsed.screenShake === 'boolean' ? parsed.screenShake : true,
        damageNumbers: typeof parsed.damageNumbers === 'boolean' ? parsed.damageNumbers : true,
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
      };
    }
    return presetToSettings('high');
  } catch {
    return presetToSettings('high');
  }
}

export function saveZombieSettings(settings: ZombieGraphicsSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore */
  }
}
