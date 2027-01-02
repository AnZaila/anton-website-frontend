export type WeaponId =
  | 'rifle'
  | 'shotgun'
  | 'dual_smg'
  | 'minigun'
  | 'flamethrower'
  | 'railgun'
  | 'plasma'
  | 'arc_chainsaw'
  | 'swarm_missile'
  | 'singularity';

export type OutfitId = 'agent' | 'hazmat' | 'cowboy' | 'ninja' | 'riot' | 'marine';

export type AuraId = 'none' | 'gold_halo' | 'cyber_ring' | 'crimson_flame' | 'frost_crown' | 'void_galaxy';

export type GameModeId = 'endless' | 'stage' | 'boss_rush' | 'daily' | 'training' | 'defense';

export type MapId = 'city' | 'subway' | 'harbor';

export type MapSpec = {
  id: MapId;
  nameZh: string;
  nameEn: string;
  tagZh: string;
  tagEn: string;
  descZh: string;
  descEn: string;
  color: string;
  icon: string;
};

export const MAP_SPECS: MapSpec[] = [
  {
    id: 'city',
    nameZh: '霓虹废都',
    nameEn: 'Neon City',
    tagZh: '高压电网 · 自动堡垒',
    tagEn: 'Shock Grid · Bunker',
    descZh: '经典都市十字大道，含可通电高压电网开关与自动机枪掩体',
    descEn: 'Urban avenues with interactive Electric Grid Switch & Auto-Turret Bunker',
    color: '#38BDF8',
    icon: '🏙',
  },
  {
    id: 'subway',
    nameZh: '地下地铁枢纽',
    nameEn: 'Subway Hub',
    tagZh: '疾驰列车碾压尸潮',
    tagEn: 'Passing Subway Train',
    descZh: '双轨地下站台，每 16 秒呼啸驶过的地铁列车直接碾碎轨道尸群！',
    descEn: 'Dual-track metro concourse with passing trains that crush entire hordes!',
    color: '#A855F7',
    icon: '🚇',
  },
  {
    id: 'harbor',
    nameZh: '集装箱码头',
    nameEn: 'Cargo Harbor',
    tagZh: '龙门吊车砸落清屏',
    tagEn: 'Gantry Crane Drop',
    descZh: '集装箱战术迷宫，踩下吊车终端召唤巨型集装箱轰砸清场！',
    descEn: 'Container maze with interactive Gantry Crane drops that flatten 7m zones!',
    color: '#F97316',
    icon: '⚓',
  },
];

export const MAP_SPEC_MAP: Record<MapId, MapSpec> = Object.fromEntries(
  MAP_SPECS.map((m) => [m.id, m]),
) as Record<MapId, MapSpec>;

const MAP_STORAGE_KEY = 'anton-zombie-survivor-map-v1';

export function loadZombieMap(): MapId {
  try {
    const raw = localStorage.getItem(MAP_STORAGE_KEY);
    if (raw === 'city' || raw === 'subway' || raw === 'harbor') return raw;
  } catch {
    /* ignore */
  }
  return 'city';
}

export function saveZombieMap(mapId: MapId) {
  try {
    localStorage.setItem(MAP_STORAGE_KEY, mapId);
  } catch {
    /* ignore */
  }
}

export type SynergyTagId = 'fire' | 'ice' | 'lightning' | 'mech' | 'fury';

export type SynergyTierBonus = {
  count: number;
  zh: string;
  en: string;
};

export type SynergySpec = {
  id: SynergyTagId;
  nameZh: string;
  nameEn: string;
  icon: string;
  color: string;
  tiers: [SynergyTierBonus, SynergyTierBonus, SynergyTierBonus];
};

export const SYNERGY_SPECS: SynergySpec[] = [
  {
    id: 'fire',
    nameZh: '烈焰',
    nameEn: 'Pyro',
    icon: '🔥',
    color: '#F97316',
    tiers: [
      { count: 2, zh: '灼烧伤害 +35%', en: '+35% Burn DMG' },
      { count: 4, zh: '灼烧怪死亡传染周围尸群', en: 'Burn spreads on death' },
      { count: 6, zh: '烈焰暴击 +25% · 融化/过载 +30%', en: '+25% Fire Crit & Reaction DMG' },
    ],
  },
  {
    id: 'ice',
    nameZh: '极寒',
    nameEn: 'Cryo',
    icon: '❄',
    color: '#38BDF8',
    tiers: [
      { count: 2, zh: '冰缓易伤额外 +15%', en: '+15% Brittle bonus' },
      { count: 4, zh: '冰冻怪死亡触发冰爆清杂', en: 'Chilled foes shatter on death' },
      { count: 6, zh: '极寒领域射速与冷却 -20%', en: '-20% Cryo & Gadget CD' },
    ],
  },
  {
    id: 'lightning',
    nameZh: '雷暴',
    nameEn: 'Volt',
    icon: '⚡',
    color: '#C084FC',
    tiers: [
      { count: 2, zh: '感电暴击率 +10%', en: '+10% Crit Chance' },
      { count: 4, zh: '电链跳跃 +2 · 暴伤 +30%', en: '+2 Chains & +30% Crit DMG' },
      { count: 6, zh: '全武器攻击附带感电雷击', en: 'Attacks apply Shock arcs' },
    ],
  },
  {
    id: 'mech',
    nameZh: '机械',
    nameEn: 'Mech',
    icon: '⚙',
    color: '#22D3EE',
    tiers: [
      { count: 2, zh: '炮台/无人机/光锯伤害 +22%', en: '+22% Gadget DMG' },
      { count: 4, zh: '炮台与无人机射速 +35% 且可暴击', en: '+35% Turret/Drone RoF & Crit' },
      { count: 6, zh: '所有机械装置冷却 -30% · 伤害 +45%', en: '-30% Mech CD & +45% DMG' },
    ],
  },
  {
    id: 'fury',
    nameZh: '狂战',
    nameEn: 'Fury',
    icon: '🩸',
    color: '#F43F5E',
    tiers: [
      { count: 2, zh: '主武器伤害 +15% · 移速 +8%', en: '+15% Gun DMG & +8% Speed' },
      { count: 4, zh: '残血(<50%)伤害 +35% · 击杀回血', en: '+35% Low-HP DMG & Lifesteal' },
      { count: 6, zh: '全伤 +30% · 射速 +25%', en: '+30% Total DMG & +25% RoF' },
    ],
  },
];

export const SYNERGY_MAP: Record<SynergyTagId, SynergySpec> = Object.fromEntries(
  SYNERGY_SPECS.map((s) => [s.id, s]),
) as Record<SynergyTagId, SynergySpec>;

export const SKILL_SYNERGY_TAGS: Partial<Record<RunSkillId, SynergyTagId[]>> = {
  molotov: ['fire'],
  evo_molotov: ['fire'],
  cryo: ['ice'],
  evo_cryo: ['ice'],
  tesla: ['lightning'],
  evo_tesla: ['lightning'],
  orbital: ['lightning', 'mech'],
  evo_orbital: ['lightning', 'mech'],
  drone: ['mech'],
  evo_drone: ['mech'],
  turret: ['mech'],
  evo_turret: ['mech'],
  sawblade: ['mech', 'fury'],
  evo_sawblade: ['mech', 'fury'],
  shield: ['ice', 'mech'],
  multishot: ['fury'],
  rapidfire: ['fury'],
  pierce: ['fury'],
  damage: ['fury', 'fire'],
  crit: ['lightning', 'fury'],
  boots: ['lightning'],
  vitality: ['fury'],
};

export const WEAPON_SYNERGY_TAGS: Record<WeaponId, SynergyTagId[]> = {
  rifle: ['fury'],
  shotgun: ['fury', 'fire'],
  dual_smg: ['fury', 'lightning'],
  minigun: ['mech', 'fury'],
  flamethrower: ['fire'],
  railgun: ['lightning', 'mech'],
  plasma: ['fire', 'ice'],
  arc_chainsaw: ['lightning'],
  swarm_missile: ['mech', 'fire'],
  singularity: ['ice', 'lightning'],
};

export type ActiveSynergyState = {
  id: SynergyTagId;
  count: number;
  tier: 0 | 1 | 2 | 3; // 0=inactive, 1=2pc, 2=4pc, 3=6pc
};

export function computeActiveSynergies(
  skills: Partial<Record<RunSkillId, number>>,
  weapon: WeaponId,
  secondaryWeapon?: WeaponId | null,
): ActiveSynergyState[] {
  const counts: Record<SynergyTagId, number> = { fire: 0, ice: 0, lightning: 0, mech: 0, fury: 0 };
  for (const tag of WEAPON_SYNERGY_TAGS[weapon] ?? []) counts[tag] += 1;
  if (secondaryWeapon && secondaryWeapon !== weapon) {
    for (const tag of WEAPON_SYNERGY_TAGS[secondaryWeapon] ?? []) counts[tag] += 1;
  }
  for (const [sid, lv] of Object.entries(skills) as [RunSkillId, number][]) {
    if (!lv || lv <= 0) continue;
    const tags = SKILL_SYNERGY_TAGS[sid];
    if (!tags) continue;
    const weight = lv >= 3 ? 2 : 1;
    for (const tag of tags) counts[tag] += weight;
  }
  return SYNERGY_SPECS.map((sp) => {
    const c = counts[sp.id];
    const tier: 0 | 1 | 2 | 3 = c >= 6 ? 3 : c >= 4 ? 2 : c >= 2 ? 1 : 0;
    return { id: sp.id, count: c, tier };
  }).filter((s) => s.count > 0);
}

export type EliteAffixId = 'splitter' | 'shielder_aura' | 'vortex' | 'vampiric';

export const ELITE_AFFIX_META: Record<
  EliteAffixId,
  { nameZh: string; nameEn: string; color: string; icon: string }
> = {
  splitter: { nameZh: '分裂', nameEn: 'Splitter', color: '#4ADE80', icon: '🧬' },
  shielder_aura: { nameZh: '护盾光环', nameEn: 'Aegis Aura', color: '#38BDF8', icon: '🛡' },
  vortex: { nameZh: '引力漩涡', nameEn: 'Vortex', color: '#C084FC', icon: '🌀' },
  vampiric: { nameZh: '狂暴吸血', nameEn: 'Vampiric', color: '#F43F5E', icon: '🩸' },
};

export const ELITE_AFFIXES: EliteAffixId[] = ['splitter', 'shielder_aura', 'vortex', 'vampiric'];

export type WeaponSkinId = 'default' | 'neon' | 'magma' | 'frost' | 'void';

export type WeaponSkinSpec = {
  id: WeaponSkinId;
  nameZh: string;
  nameEn: string;
  color: string;
  emissive: string;
  bodyHex: string;
  metalHex: string;
  cost: number;
  passLevel?: number;
};

export const WEAPON_SKINS: WeaponSkinSpec[] = [
  { id: 'default', nameZh: '战术原厂', nameEn: 'Tactical', color: '#94A3B8', emissive: '#38BDF8', bodyHex: '', metalHex: '', cost: 0 },
  { id: 'neon', nameZh: '赛博霓虹', nameEn: 'Cyber Neon', color: '#22D3EE', emissive: '#EC4899', bodyHex: '#0F172A', metalHex: '#22D3EE', cost: 450, passLevel: 5 },
  { id: 'magma', nameZh: '熔岩裂纹', nameEn: 'Magma Core', color: '#F97316', emissive: '#EF4444', bodyHex: '#291512', metalHex: '#FB923C', cost: 680, passLevel: 12 },
  { id: 'frost', nameZh: '冰晶霜华', nameEn: 'Glacial Frost', color: '#7DD3FC', emissive: '#38BDF8', bodyHex: '#0C4A6E', metalHex: '#E0F2FE', cost: 820, passLevel: 20 },
  { id: 'void', nameZh: '暗影虚空', nameEn: 'Void Eclipse', color: '#C084FC', emissive: '#A855F7', bodyHex: '#1E1B4B', metalHex: '#E879F9', cost: 1100, passLevel: 28 },
];

export const WEAPON_SKIN_MAP: Record<WeaponSkinId, WeaponSkinSpec> = Object.fromEntries(
  WEAPON_SKINS.map((s) => [s.id, s]),
) as Record<WeaponSkinId, WeaponSkinSpec>;

export type SeasonPassReward = {
  level: number;
  kind: 'gold' | 'skin' | 'title' | 'legendary_chip';
  labelZh: string;
  labelEn: string;
  gold?: number;
  skinId?: WeaponSkinId;
  titleZh?: string;
  titleEn?: string;
};

export const SEASON_PASS_MAX_LEVEL = 30;

export function getSeasonLevelFromXp(xp: number): { level: number; curXp: number; nextXp: number; pct: number } {
  let rem = Math.max(0, Math.floor(xp));
  let level = 1;
  while (level < SEASON_PASS_MAX_LEVEL) {
    const need = 180 + (level - 1) * 65;
    if (rem < need) {
      return { level, curXp: rem, nextXp: need, pct: Math.min(100, Math.round((rem / need) * 100)) };
    }
    rem -= need;
    level += 1;
  }
  return { level: SEASON_PASS_MAX_LEVEL, curXp: rem, nextXp: 1, pct: 100 };
}

export const SEASON_PASS_REWARDS: SeasonPassReward[] = Array.from({ length: SEASON_PASS_MAX_LEVEL }, (_, idx) => {
  const lv = idx + 1;
  if (lv === 3) return { level: lv, kind: 'title', labelZh: '称号【尸潮清道夫】', labelEn: 'Title: Horde Sweeper', titleZh: '尸潮清道夫', titleEn: 'Horde Sweeper' };
  if (lv === 5) return { level: lv, kind: 'skin', labelZh: '涂装【赛博霓虹】', labelEn: 'Skin: Cyber Neon', skinId: 'neon' };
  if (lv === 10) return { level: lv, kind: 'legendary_chip', labelZh: '传说芯片保底盲盒', labelEn: 'Guaranteed Legendary Chip' };
  if (lv === 12) return { level: lv, kind: 'skin', labelZh: '涂装【熔岩裂纹】', labelEn: 'Skin: Magma Core', skinId: 'magma' };
  if (lv === 15) return { level: lv, kind: 'title', labelZh: '称号【元素主宰】', labelEn: 'Title: Elemental Lord', titleZh: '元素主宰', titleEn: 'Elemental Lord' };
  if (lv === 20) return { level: lv, kind: 'skin', labelZh: '涂装【冰晶霜华】', labelEn: 'Skin: Glacial Frost', skinId: 'frost' };
  if (lv === 25) return { level: lv, kind: 'legendary_chip', labelZh: '传说芯片保底盲盒', labelEn: 'Guaranteed Legendary Chip' };
  if (lv === 28) return { level: lv, kind: 'skin', labelZh: '涂装【暗影虚空】', labelEn: 'Skin: Void Eclipse', skinId: 'void' };
  if (lv === 30) return { level: lv, kind: 'title', labelZh: '终极称号【末日传奇】', labelEn: 'Title: Apocalypse Legend', titleZh: '末日传奇', titleEn: 'Apocalypse Legend' };
  const gold = 140 + lv * 35;
  return { level: lv, kind: 'gold', labelZh: `补给金币 +${gold}G`, labelEn: `+${gold} Gold`, gold };
});

export type ZombieBuildSnapshot = {
  weapon: WeaponId;
  secondaryWeapon?: WeaponId;
  outfit: OutfitId;
  aura?: AuraId;
  starPower?: StarPowerId;
  skills: Partial<Record<RunSkillId, number>>;
  chips: Array<{ rarity: ChipRarity; stat: ChipStatId; value: number; perk?: ChipPerkId }>;
  mode: GameModeId;
  difficulty: DifficultyId;
  timeSec: number;
  kills: number;
  wave: number;
};

export type ZombieRunHistoryItem = {
  at: string;
  mode: GameModeId;
  difficulty: DifficultyId;
  mapId?: MapId;
  weapon: WeaponId;
  outfit: OutfitId;
  timeSec: number;
  kills: number;
  wave: number;
  gold: number;
  victory: boolean;
  peakDps?: number;
};

export type ZombieKeybinds = {
  dash: string;
  ult: string;
  swap: string;
  shop: string;
};

export const DEFAULT_KEYBINDS: ZombieKeybinds = {
  dash: 'Space',
  ult: 'KeyF',
  swap: 'KeyQ',
  shop: 'KeyB',
};

export function formatKeybindLabel(code: string): string {
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  return code.toUpperCase().slice(0, 6);
}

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
  | 'evo_drone'
  | 'evo_molotov'
  | 'evo_turret'
  | 'evo_cryo'
  | 'evo_orbital'
  | 'oc_rof'
  | 'oc_crit'
  | 'oc_area'
  | 'oc_cd';

export type InRunRelicId = 'flame_dash' | 'full_hp_rof' | 'devil_pact' | 'vamp_fang';

export type InRunRelicSpec = {
  id: InRunRelicId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  color: string;
};

export const IN_RUN_RELICS: InRunRelicSpec[] = [
  {
    id: 'flame_dash',
    nameZh: '烈焰推进器',
    nameEn: 'Blaze Thruster',
    descZh: '冲刺沿途留下灼烧火海（可触发元素反应）',
    descEn: 'Dash leaves burning fire pools behind you',
    color: '#F97316',
  },
  {
    id: 'full_hp_rof',
    nameZh: '满血超频栓',
    nameEn: 'Pristine Overclock',
    descZh: '生命高于 85% 时主武器射速 +28%',
    descEn: '+28% fire rate while above 85% HP',
    color: '#38BDF8',
  },
  {
    id: 'devil_pact',
    nameZh: '恶魔契约印',
    nameEn: 'Devil Pact',
    descZh: '生命上限 -20%，永久获得全伤害 +35%',
    descEn: '-20% Max HP for +35% Total Damage',
    color: '#EF4444',
  },
  {
    id: 'vamp_fang',
    nameZh: '猩红纳米獠牙',
    nameEn: 'Crimson Fang',
    descZh: '每击杀 18 只丧尸自动回复 4 HP',
    descEn: 'Heal 4 HP every 18 kills',
    color: '#EC4899',
  },
];

export const IN_RUN_RELIC_MAP: Record<InRunRelicId, InRunRelicSpec> = Object.fromEntries(
  IN_RUN_RELICS.map((r) => [r.id, r]),
) as Record<InRunRelicId, InRunRelicSpec>;

export type MetaUpgradeId =
  | 'attack'
  | 'armor'
  | 'agility'
  | 'greed'
  | 'crit_dmg'
  | 'ult_charge'
  | 'gadget_cd'
  | 'medic';

export type ChipRarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ChipStatId = 'damage' | 'crit' | 'ult' | 'gadget' | 'hp' | 'vamp';
export type ChipPerkId = 'dodge_heal' | 'start_shield' | 'auto_bolt' | 'boss_slayer';

export const CHIP_PERK_META: Record<
  ChipPerkId,
  { nameZh: string; nameEn: string; descZh: string; descEn: string; color: string }
> = {
  dodge_heal: {
    nameZh: '影步再生',
    nameEn: 'Shadow Mend',
    descZh: '触发极限闪避时立刻回复 10% 最大生命',
    descEn: 'Perfect Dodge restores 10% Max HP',
    color: '#4ADE80',
  },
  start_shield: {
    nameZh: '先遣力场',
    nameEn: 'Aegis Start',
    descZh: '开局自带能量护盾，且护盾破碎爆发双倍冲击波',
    descEn: 'Start with Energy Shield & 2x shield shatter shockwave',
    color: '#38BDF8',
  },
  auto_bolt: {
    nameZh: '雷云协鸣',
    nameEn: 'Storm Relay',
    descZh: '每 10 秒自动降下感电落雷劈击最近高威胁目标',
    descEn: 'Every 10s calls a shocking lightning bolt on a nearby threat',
    color: '#C084FC',
  },
  boss_slayer: {
    nameZh: '弑君核心',
    nameEn: 'Overlord Bane',
    descZh: '对精英怪与尸潮领主 Boss 伤害永久额外 +18%',
    descEn: '+18% bonus damage against Elites & Bosses',
    color: '#FACC15',
  },
};

export const CHIP_PERKS: ChipPerkId[] = ['dodge_heal', 'start_shield', 'auto_bolt', 'boss_slayer'];

export type TacticalChip = {
  id: string;
  rarity: ChipRarity;
  stat: ChipStatId;
  value: number;
  perk?: ChipPerkId;
};

export type PreRunSupplyId = 'full_ult' | 'revive_kit' | 'starter_gadget' | 'double_supply';
export type ContractId = 'elite_swarm' | 'frenzy' | 'no_medkit' | 'twin_boss';
export type BlackMarketItemId = 'heal' | 'full_ult' | 'turret_drop' | 'revive_kit' | 'shield_surge';
export type AimPriority = 'nearest' | 'boss' | 'manual';
export type JoystickMode = 'dynamic' | 'fixed';
export type CoopPinId = 'sos' | 'supply' | 'portal' | 'gg';
export type WaveEventId = 'blood_moon' | 'bomber_feast' | 'gold_goblin' | 'double_supply';

export type LoadoutPreset = {
  id: string;
  name: string;
  weapon: WeaponId;
  outfit: OutfitId;
  aura: AuraId;
  starPower?: StarPowerId;
  chipIds: string[];
};

export type CoopPinSpec = {
  id: CoopPinId;
  labelZh: string;
  labelEn: string;
  bubbleZh: string;
  bubbleEn: string;
  color: string;
  accent: string;
};

export const COOP_PINS: CoopPinSpec[] = [
  { id: 'sos', labelZh: '救我', labelEn: 'SOS', bubbleZh: '🆘 救救我！', bubbleEn: '🆘 HELP!', color: '#EF4444', accent: '#FCA5A5' },
  { id: 'supply', labelZh: '空投', labelEn: 'DROP', bubbleZh: '📦 来占空投！', bubbleEn: '📦 SUPPLY!', color: '#22C55E', accent: '#86EFAC' },
  { id: 'portal', labelZh: '进门', labelEn: 'PORTAL', bubbleZh: '🌀 集合进门！', bubbleEn: '🌀 PORTAL!', color: '#A855F7', accent: '#E9D5FF' },
  { id: 'gg', labelZh: '点赞', labelEn: 'NICE', bubbleZh: '👍 漂亮！', bubbleEn: '👍 NICE!', color: '#FACC15', accent: '#FEF08A' },
];

export const COOP_PIN_MAP: Record<CoopPinId, CoopPinSpec> = Object.fromEntries(
  COOP_PINS.map((p) => [p.id, p]),
) as Record<CoopPinId, CoopPinSpec>;

export type StarPowerId =
  | 'agent_missile'
  | 'agent_pierce'
  | 'hazmat_acid'
  | 'hazmat_regen'
  | 'cowboy_quickdraw'
  | 'cowboy_bounty'
  | 'ninja_slash'
  | 'ninja_decoy'
  | 'riot_emp'
  | 'riot_fortress'
  | 'marine_overdrive'
  | 'marine_napalm';

export type StarPowerSpec = {
  id: StarPowerId;
  outfitId: OutfitId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  color: string;
};

export const STAR_POWERS: StarPowerSpec[] = [
  {
    id: 'agent_missile',
    outfitId: 'agent',
    nameZh: '战术微导联动',
    nameEn: 'Tactical Salvo',
    descZh: '每累计击杀 12 只丧尸，自动发射 2 枚高爆追踪微导',
    descEn: 'Every 12 kills auto-fires 2 homing micro-missiles',
    cost: 650,
    color: '#38BDF8',
  },
  {
    id: 'agent_pierce',
    outfitId: 'agent',
    nameZh: '精密贯穿弹道',
    nameEn: 'Precision Optics',
    descZh: '主武器穿透 +1、射程 +22%，命中精英伤害额外 +15%',
    descEn: '+1 Pierce, +22% range, +15% dmg vs Elites/Boss',
    cost: 750,
    color: '#60A5FA',
  },
  {
    id: 'hazmat_acid',
    outfitId: 'hazmat',
    nameZh: '剧毒连锁爆发',
    nameEn: 'Toxic Cascade',
    descZh: '带有灼烧或冰缓效果的丧尸死亡时引发剧毒酸爆，波及周围尸群',
    descEn: 'Burning/chilled zombies erupt in toxic AoE blasts on death',
    cost: 700,
    color: '#84CC16',
  },
  {
    id: 'hazmat_regen',
    outfitId: 'hazmat',
    nameZh: '生化肾上腺素',
    nameEn: 'Bio Adrenaline',
    descZh: '拾取血包与治疗效果额外 +40%，并获得 3 秒 +25% 移速爆发',
    descEn: '+40% healing received & +25% speed surge for 3s on heal',
    cost: 700,
    color: '#22C55E',
  },
  {
    id: 'cowboy_quickdraw',
    outfitId: 'cowboy',
    nameZh: '拔枪必暴',
    nameEn: 'Deadeye Roll',
    descZh: '冲刺翻滚后的接下来 4 次主武器射击必定触发 100% 金色暴击',
    descEn: 'Next 4 primary shots after Dash are guaranteed 100% Crits',
    cost: 780,
    color: '#F59E0B',
  },
  {
    id: 'cowboy_bounty',
    outfitId: 'cowboy',
    nameZh: '赏金左轮',
    nameEn: 'Bounty Hunter',
    descZh: '每次暴击额外充能超级技能，且击杀精英/Boss 金币 +30%',
    descEn: 'Crits boost Ult charge; +30% Gold from Elites & Bosses',
    cost: 820,
    color: '#FACC15',
  },
  {
    id: 'ninja_slash',
    outfitId: 'ninja',
    nameZh: '影袭居合斩',
    nameEn: 'Shadow Draw',
    descZh: '冲刺穿过丧尸路径时释放霓虹居合斩，造成巨额范围流血伤害',
    descEn: 'Dashing through zombies cleaves them with heavy neon slash AoE',
    cost: 850,
    color: '#EC4899',
  },
  {
    id: 'ninja_decoy',
    outfitId: 'ninja',
    nameZh: '忍法·替身术',
    nameEn: 'Shadow Decoy',
    descZh: '触发极限闪避时释放震荡影爆，且常驻 18% 概率完全闪避伤害',
    descEn: 'Perfect Dodge triggers shock blast; passive 18% dodge chance',
    cost: 900,
    color: '#F472B6',
  },
  {
    id: 'riot_emp',
    outfitId: 'riot',
    nameZh: '反伤电磁脉冲',
    nameEn: 'Reactive EMP',
    descZh: '能量护盾破碎或受击时释放 360° 电磁震荡，击退并重创周围尸群',
    descEn: 'Shield break or taking damage triggers 360° EMP shockwave',
    cost: 920,
    color: '#F59E0B',
  },
  {
    id: 'riot_fortress',
    outfitId: 'riot',
    nameZh: '堡垒架枪姿态',
    nameEn: 'Bastion Stance',
    descZh: '站定超过 0.7 秒进入堡垒模式：射速 +32% 且受伤减免 28%',
    descEn: 'Stand still >0.7s for +32% fire rate & -28% damage taken',
    cost: 960,
    color: '#FB923C',
  },
  {
    id: 'marine_overdrive',
    outfitId: 'marine',
    nameZh: '星际弹幕狂潮',
    nameEn: 'Overdrive Core',
    descZh: '每击杀 18 只丧尸自动进入 4 秒超频狂潮（射速 +30%、移速 +15%）',
    descEn: 'Every 18 kills triggers 4s Overdrive (+30% RoF & +15% Speed)',
    cost: 1100,
    color: '#38BDF8',
  },
  {
    id: 'marine_napalm',
    outfitId: 'marine',
    nameZh: '轨道焦土余烬',
    nameEn: 'Orbital Napalm',
    descZh: '超级技能与爆炸类技能额外提升 +28% 范围与伤害，并留下焦土火海',
    descEn: '+28% Ultimate & explosion radius/damage leaving burning pools',
    cost: 1150,
    color: '#FB7185',
  },
];

export const STAR_POWER_MAP: Record<StarPowerId, StarPowerSpec> = Object.fromEntries(
  STAR_POWERS.map((s) => [s.id, s]),
) as Record<StarPowerId, StarPowerSpec>;

export type DailyBountyKind = 'kills' | 'bosses' | 'dodges' | 'combo' | 'stages' | 'ult';

export type DailyBountyItem = {
  id: string;
  kind: DailyBountyKind;
  titleZh: string;
  titleEn: string;
  target: number;
  progress: number;
  rewardGold: number;
  claimed: boolean;
};

export type DailyBountyState = {
  dateKey: string;
  items: DailyBountyItem[];
};

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const DAILY_BOUNTY_TEMPLATES: Omit<DailyBountyItem, 'progress' | 'claimed'>[] = [
  { id: 'b_kill_150', kind: 'kills', titleZh: '单日累计击杀 150 只丧尸', titleEn: 'Eliminate 150 zombies today', target: 150, rewardGold: 220 },
  { id: 'b_kill_400', kind: 'kills', titleZh: '单日累计击杀 400 只丧尸', titleEn: 'Eliminate 400 zombies today', target: 400, rewardGold: 420 },
  { id: 'b_boss_2', kind: 'bosses', titleZh: '击败 2 只尸潮领主 Boss', titleEn: 'Defeat 2 Zombie Bosses', target: 2, rewardGold: 360 },
  { id: 'b_dodge_3', kind: 'dodges', titleZh: '触发 3 次冲刺极限闪避', titleEn: 'Trigger 3 Perfect Dodges', target: 3, rewardGold: 320 },
  { id: 'b_combo_60', kind: 'combo', titleZh: '单局达成 60 连杀狂潮', titleEn: 'Reach a 60 Kill Streak', target: 60, rewardGold: 300 },
  { id: 'b_stage_2', kind: 'stages', titleZh: '闯关模式推进 2 层关卡', titleEn: 'Clear 2 Stage Mode floors', target: 2, rewardGold: 380 },
  { id: 'b_ult_3', kind: 'ult', titleZh: '战斗中释放 3 次超级技能', titleEn: 'Cast Ultimate 3 times', target: 3, rewardGold: 260 },
];

export function generateDailyBounties(dateKey = getTodayDateKey()): DailyBountyState {
  let seed = 0;
  for (let i = 0; i < dateKey.length; i += 1) seed = (seed * 31 + dateKey.charCodeAt(i)) >>> 0;
  const pool = [...DAILY_BOUNTY_TEMPLATES];
  const picked: DailyBountyItem[] = [];
  for (let i = 0; i < 3 && pool.length > 0; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const idx = seed % pool.length;
    const tpl = pool.splice(idx, 1)[0];
    picked.push({ ...tpl, progress: 0, claimed: false });
  }
  return { dateKey, items: picked };
}

export type ZombieCodexEntry = {
  kind:
    | 'walker'
    | 'runner'
    | 'brute'
    | 'bloater'
    | 'shielder'
    | 'bomber'
    | 'shaman'
    | 'sniper'
    | 'cryo_mage'
    | 'phantom'
    | 'pyro_juggernaut'
    | 'boss';
  nameZh: string;
  nameEn: string;
  tagZh: string;
  tagEn: string;
  skillNameZh: string;
  skillNameEn: string;
  spawnRuleZh: string;
  spawnRuleEn: string;
  descZh: string;
  descEn: string;
  tipZh: string;
  tipEn: string;
  color: string;
  stats: { hp: number; speed: number; threat: number };
};

export const ZOMBIE_CODEX: ZombieCodexEntry[] = [
  {
    kind: 'walker',
    nameZh: '感染行尸',
    nameEn: 'Walker',
    tagZh: '基础集群',
    tagEn: 'Swarm',
    skillNameZh: '尸潮扑咬',
    skillNameEn: 'Infection Lunge',
    spawnRuleZh: '第 1 波起 · 全难度 / 全章节',
    spawnRuleEn: 'Wave 1+ · All Modes',
    descZh: '成群结队涌来的都市感染者，单只脆弱但成潮后极易封死走位。',
    descEn: 'Relentless city horde; weak alone but dangerous in swarms.',
    tipZh: '保持绕圈走位，利用穿透或锯刃轻松收割。',
    tipEn: 'Kite in circles; pierce and sawblades shred packs.',
    color: '#84CC16',
    stats: { hp: 1, speed: 2, threat: 1 },
  },
  {
    kind: 'runner',
    nameZh: '狂暴疾跑尸',
    nameEn: 'Crimson Runner',
    tagZh: '高速突进',
    tagEn: 'Fast',
    skillNameZh: '血红狂奔',
    skillNameEn: 'Frenzy Sprint',
    spawnRuleZh: '第 1 波 10 秒后 · 困难起立即出场',
    spawnRuleEn: 'Wave 1 (10s+) · Immediate on Hard+',
    descZh: '红衣高速变异体，移动迅捷，专门追咬走位失误的幸存者。',
    descEn: 'Blazing-fast sprinter that hunts slow survivors.',
    tipZh: '冰霜雷减速或击退霰弹能有效打断扑咬。',
    tipEn: 'Cryo freeze or shotgun knockback stops rushes.',
    color: '#EF4444',
    stats: { hp: 1, speed: 5, threat: 2 },
  },
  {
    kind: 'bloater',
    nameZh: '酸液喷吐胖子',
    nameEn: 'Acid Bloater',
    tagZh: '酸液池 · 毒弹',
    tagEn: 'Acid Pool',
    skillNameZh: '剧毒酸液喷射',
    skillNameEn: 'Corrosive Acid Glob',
    spawnRuleZh: '第 2 波起 · 困难/噩梦第 1 波起',
    spawnRuleEn: 'Wave 2+ · Wave 1 on Hard/Nightmare',
    descZh: '浑身挂满荧光绿毒囊，中距离喷射剧毒酸球；落地与死亡均会炸开冒泡的荧光绿腐蚀酸液池！',
    descEn: 'Spits glowing neon-green acid orbs that burst into bubbling corrosive puddles!',
    tipZh: '切勿站在绿色酸液池中；冲刺穿过毒球可触发极限闪避。',
    tipEn: 'Avoid glowing acid puddles; Dash through orbs for Perfect Dodge.',
    color: '#84CC16',
    stats: { hp: 3, speed: 2, threat: 3 },
  },
  {
    kind: 'brute',
    nameZh: '重甲巨尸',
    nameEn: 'Armored Brute',
    tagZh: '震地坦克',
    tagEn: 'Tank',
    skillNameZh: '重装震地冲击',
    skillNameEn: 'Heavy Ground Stomp',
    spawnRuleZh: '第 2 波起 · 噩梦第 1 波起',
    spawnRuleEn: 'Wave 2+ · Wave 1 on Nightmare',
    descZh: '身披厚重肩甲的精英巨尸，生命极高，贴近时会猛踏地面放出震荡波。',
    descEn: 'Heavily armored elite juggernaut with heavy ground-stomp shockwaves.',
    tipZh: '切换「锁首领」优先集火，或用轨道光束定点秒杀。',
    tipEn: 'Switch aim to Boss/Elite priority or Orbital Strike.',
    color: '#6366F1',
    stats: { hp: 4, speed: 2, threat: 3 },
  },
  {
    kind: 'shielder',
    nameZh: '防暴重盾尸',
    nameEn: 'Riot Shielder',
    tagZh: '正面减伤 75%',
    tagEn: 'Front Shield',
    skillNameZh: '能量重盾格挡',
    skillNameEn: 'Energy Shield Deflect',
    spawnRuleZh: '第 2 波起 / 闯关 1-3 起 / 困难+',
    spawnRuleEn: 'Wave 2+ / Stage 1-3+ / Hard+',
    descZh: '手持发光防暴重盾推进，正面普通子弹伤害大幅削减 75% 并迸射蓝光火花！',
    descEn: 'Front energy riot shield deflects 75% of frontal bullet damage!',
    tipZh: '使用穿透武器、闪电链、燃烧瓶、爆炸溅射或绕背击破！',
    tipEn: 'Counter with Pierce, Tesla, Molotov, AoE splash, or flank.',
    color: '#38BDF8',
    stats: { hp: 4, speed: 2, threat: 3 },
  },
  {
    kind: 'bomber',
    nameZh: '自爆油桶怪',
    nameEn: 'Volatile Bomber',
    tagZh: '连锁自爆',
    tagEn: 'Explosive',
    skillNameZh: '高爆油桶引爆',
    skillNameEn: 'Volatile Detonation',
    spawnRuleZh: '第 2 波起 / 闯关 1-3 起 / 困难+',
    spawnRuleEn: 'Wave 2+ / Stage 1-3+ / Hard+',
    descZh: '背负不稳定赤红油桶狂奔，死亡或贴近时引爆巨型火球与燃烧区！',
    descEn: 'Carries volatile fuel drum; detonates violently on death!',
    tipZh: '在尸潮密集处提前打爆它，可引发连锁轰炸清场！',
    tipEn: 'Shoot it inside dense hordes to chain-blast nearby zombies!',
    color: '#F97316',
    stats: { hp: 2, speed: 4, threat: 4 },
  },
  {
    kind: 'shaman',
    nameZh: '血月治疗萨满',
    nameEn: 'Blood Shaman',
    tagZh: '群体回血',
    tagEn: 'Healer',
    skillNameZh: '血月生机脉动',
    skillNameEn: 'Crimson Mend Pulse',
    spawnRuleZh: '第 3 波起 / 闯关第 2 章起',
    spawnRuleEn: 'Wave 3+ / Stage Chapter 2+',
    descZh: '手握暗紫法杖的变异萨满，周期性释放双色治疗脉冲与光链为周围丧尸大幅回血！',
    descEn: 'Channels violet-green pulses & healing beams for nearby zombies!',
    tipZh: '超高威胁目标！务必第一时间切入或用轨道/闪电秒杀。',
    tipEn: 'Top priority target! Snipe or burst down immediately.',
    color: '#C084FC',
    stats: { hp: 3, speed: 2, threat: 4 },
  },
  {
    kind: 'sniper',
    nameZh: '激光狙击尸',
    nameEn: 'Cyber Sniper',
    tagZh: '红线狙杀',
    tagEn: 'Laser Snipe',
    skillNameZh: '猩红激光锁定',
    skillNameEn: 'Crimson Rail Snipe',
    spawnRuleZh: '第 3 波起 / 闯关第 2 章起',
    spawnRuleEn: 'Wave 3+ / Stage Chapter 2+',
    descZh: '佩戴红外瞄具，远距离拉出 1.1 秒猩红激光瞄准线后瞬发超高速穿甲狙击束！',
    descEn: 'Locks onto you with a 1.1s red laser sight before firing a high-speed rail bolt!',
    tipZh: '红线亮起时立刻侧向冲刺，轻松触发「极限闪避」反打！',
    tipEn: 'Dash sideways before the beam fires to trigger Perfect Dodge!',
    color: '#F43F5E',
    stats: { hp: 2, speed: 2, threat: 4 },
  },
  {
    kind: 'phantom',
    nameZh: '暗影闪现刺客',
    nameEn: 'Phantom Stalker',
    tagZh: '瞬移突袭 · 新',
    tagEn: 'Shadow Blink',
    skillNameZh: '暗影裂隙闪现',
    skillNameEn: 'Shadow Rift Blink',
    spawnRuleZh: '无尽第 4 波起 / 困难第 2 波 / 闯关第 2 章起',
    spawnRuleEn: 'Wave 4+ / Hard W2+ / Stage Ch.2+',
    descZh: '双持紫晶光刃的虚空刺客，周期性发动「暗影闪现」留下紫色残影与电弧瞬间切近！',
    descEn: 'Dual-clawed shadow assassin that blinks forward with violet afterimages!',
    tipZh: '看到紫光闪现立刻反方向走位或开锯刃/力场护体！',
    tipEn: 'React to the purple warp flash and keep saws/forcefield active!',
    color: '#E879F9',
    stats: { hp: 2, speed: 5, threat: 4 },
  },
  {
    kind: 'cryo_mage',
    nameZh: '极寒冰霜巫师',
    nameEn: 'Cryo Weaver',
    tagZh: '冰锥减速 · 新',
    tagEn: 'Frost Zone',
    skillNameZh: '极寒冰晶领域',
    skillNameEn: 'Glacial Spike Nova',
    spawnRuleZh: '无尽第 5 波起 / 困难第 3 波 / 闯关第 3 章',
    spawnRuleEn: 'Wave 5+ / Hard W3+ / Stage Ch.3',
    descZh: '头戴冰晶王冠的寒霜施法者，远程抛射冰晶魔球并爆裂成 3D 冰锥寒域，踏入会被减速冰冻！',
    descEn: 'Casts crystalline frost orbs that erupt into jagged 3D ice-spike slow zones!',
    tipZh: '不要被寒域与尸潮夹击，用冲刺快速脱离冰区并集火秒掉它！',
    tipEn: 'Dash out of icy spike fields immediately and burst the mage down!',
    color: '#38BDF8',
    stats: { hp: 3, speed: 2, threat: 4 },
  },
  {
    kind: 'pyro_juggernaut',
    nameZh: '熔岩重装火魔',
    nameEn: 'Magma Juggernaut',
    tagZh: '熔岩火炮 · 新',
    tagEn: 'Magma Mortar',
    skillNameZh: '熔核迫击火雨',
    skillNameEn: 'Molten Mortar Barrage',
    spawnRuleZh: '无尽第 6 波起 / 噩梦第 4 波 / 闯关第 2 章',
    spawnRuleEn: 'Wave 6+ / Nightmare W4+ / Stage Ch.2',
    descZh: '背负双联熔岩炮管的重装火魔，高抛熔岩迫击炮弹，落地炸开持续灼烧的熔岩火海！',
    descEn: 'Volcanic colossus that lobs arcing magma shells leaving blazing lava pools!',
    tipZh: '躲开地面红色落点圈，拉扯风筝并用穿甲/黑洞武器破甲！',
    tipEn: 'Evade red mortar circles and melt its armor with Pierce/Void guns!',
    color: '#FB923C',
    stats: { hp: 5, speed: 2, threat: 5 },
  },
  {
    kind: 'boss',
    nameZh: '尸潮机甲领主',
    nameEn: 'Mech Overlord',
    tagZh: '7 技能 · 狂暴',
    tagEn: '7 Skills · Boss',
    skillNameZh: '核熔震地 · 螺旋弹幕 · 激光扫射',
    skillNameEn: 'Slam · Spiral Barrage · Laser Sweep',
    spawnRuleZh: '每 3 波首领战 / 闯关每关压轴',
    spawnRuleEn: 'Every 3rd Wave / Every Stage Boss',
    descZh: '三章各具招牌技能（熔核火海 / 极寒冰暴 / 十字天基炮），半血进入狂暴二阶段！',
    descEn: 'Chapter-unique signature attacks & enraged Phase 2 at 50% HP!',
    tipZh: '留意红圈与激光预警，善用冲刺极限闪避与超级技能爆发。',
    tipEn: 'Watch telegraphs; chain Perfect Dodges & Ultimates in Phase 2.',
    color: '#FACC15',
    stats: { hp: 5, speed: 4, threat: 5 },
  },
];

export type ZombieLifetimeStats = {
  totalKills: number;
  bossesKilled: number;
  stagesCleared: number;
  campaignsWon: number;
  coopRevives: number;
  evolutionsUnlocked: number;
  totalGoldEarned: number;
  weaponsMaxed: number;
  perfectDodges: number;
  bestCombo: number;
};

export type AchievementSpec = {
  id: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  rewardGold: number;
  badgeColor: string;
  check: (p: ZombieMetaProgress) => { done: boolean; current: number; target: number };
};

export const MAX_WEAPON_LEVEL = 5;

export type WeaponSpec = {
  id: WeaponId;
  nameZh: string;
  nameEn: string;
  tagZh: string;
  tagEn: string;
  descZh: string;
  descEn: string;
  modLv3Zh: string;
  modLv3En: string;
  cost: number;
  upgradeBaseCost: number;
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
  isArc?: boolean;
  isHoming?: boolean;
  isVoid?: boolean;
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
  kind: 'weapon' | 'gadget' | 'passive' | 'evolution' | 'overclock';
  nameZh: string;
  nameEn: string;
  descZh: (nextLv: number) => string;
  descEn: (nextLv: number) => string;
  maxLevel: number;
  color: string;
  badgeZh: string;
  badgeEn: string;
  isEvolution?: boolean;
  isOverclock?: boolean;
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
  growthFactor: number;
  color: string;
};

export function getMetaUpgradeCost(spec: MetaUpgradeSpec, currentLv: number): number {
  const linear = spec.baseCost + currentLv * spec.costStep;
  const exp = Math.pow(spec.growthFactor, currentLv);
  return Math.round((linear * exp) / 5) * 5;
}

export function getWeaponUpgradeCost(spec: WeaponSpec, currentLv: number): number {
  const mults = [1, 2.1, 3.8, 6.2, 9.8];
  const m = mults[Math.max(0, Math.min(mults.length - 1, currentLv))] ?? 10;
  return Math.round((spec.upgradeBaseCost * m) / 10) * 10;
}

export type DailyChallengeRecord = {
  score: number;
  kills: number;
  timeSec: number;
  cleared: boolean;
};

export type DailyChallengeSpec = {
  dateKey: string;
  titleZh: string;
  titleEn: string;
  descZh: string;
  descEn: string;
  weapon: WeaponId;
  weather: 'storm' | 'blizzard' | 'blood_moon' | 'clear';
  zombieHpMult: number;
  zombieSpeedMult: number;
  eliteMult: number;
  dashCdMult: number;
  playerDmgMult: number;
  targetSec: number;
  rewardGold: number;
  color: string;
};

const DAILY_CHALLENGE_TEMPLATES: Omit<DailyChallengeSpec, 'dateKey'>[] = [
  {
    titleZh: '雷暴双枪狂飙',
    titleEn: 'Storm Dual-SMG Blitz',
    descZh: '雷暴天气 · 冲刺冷却减半 · 疾跑尸与精英倍增 · 存活 150 秒通关！',
    descEn: 'Thunderstorm · 50% Dash CD · 2x Elites · Survive 150s!',
    weapon: 'dual_smg',
    weather: 'storm',
    zombieHpMult: 1.25,
    zombieSpeedMult: 1.18,
    eliteMult: 1.9,
    dashCdMult: 0.5,
    playerDmgMult: 1.25,
    targetSec: 150,
    rewardGold: 550,
    color: '#38BDF8',
  },
  {
    titleZh: '极寒烈焰突围',
    titleEn: 'Frostfire Breakout',
    descZh: '暴雪天气 · 重型喷火器主武 · 触发冰火融化双倍清潮 · 存活 150 秒！',
    descEn: 'Blizzard · Heavy Flamethrower · Melt reactions · Survive 150s!',
    weapon: 'flamethrower',
    weather: 'blizzard',
    zombieHpMult: 1.35,
    zombieSpeedMult: 1.1,
    eliteMult: 1.7,
    dashCdMult: 0.75,
    playerDmgMult: 1.35,
    targetSec: 150,
    rewardGold: 580,
    color: '#FB923C',
  },
  {
    titleZh: '血月电磁狙杀',
    titleEn: 'Blood Moon Rail-Snipe',
    descZh: '血月降临 · 电磁脉冲狙击 · 全伤害 +45% · 击退高频尸潮 150 秒！',
    descEn: 'Blood Moon · Pulse Railgun · +45% DMG · Hold 150s!',
    weapon: 'railgun',
    weather: 'blood_moon',
    zombieHpMult: 1.45,
    zombieSpeedMult: 1.2,
    eliteMult: 2.0,
    dashCdMult: 0.7,
    playerDmgMult: 1.45,
    targetSec: 150,
    rewardGold: 620,
    color: '#F43F5E',
  },
  {
    titleZh: '特斯拉雷域收割',
    titleEn: 'Tesla Storm Harvest',
    descZh: '雷暴天气 · 特斯拉电弧裂变枪 · 超导/过载连锁清场 150 秒！',
    descEn: 'Storm · Arc Storm Cannon · Elemental chain combos · 150s!',
    weapon: 'arc_chainsaw',
    weather: 'storm',
    zombieHpMult: 1.35,
    zombieSpeedMult: 1.15,
    eliteMult: 1.85,
    dashCdMult: 0.65,
    playerDmgMult: 1.3,
    targetSec: 150,
    rewardGold: 600,
    color: '#22D3EE',
  },
  {
    titleZh: '蜂群火力压制',
    titleEn: 'Swarm Salvo Siege',
    descZh: '血月围城 · 蜂群追踪导弹巢 · 巨尸暴增 · 火力全开撑过 150 秒！',
    descEn: 'Blood Moon · Swarm Missile Pod · Heavy Brutes · Hold 150s!',
    weapon: 'swarm_missile',
    weather: 'blood_moon',
    zombieHpMult: 1.5,
    zombieSpeedMult: 1.12,
    eliteMult: 2.1,
    dashCdMult: 0.8,
    playerDmgMult: 1.35,
    targetSec: 150,
    rewardGold: 650,
    color: '#FB7185',
  },
  {
    titleZh: '暗物质奇点演习',
    titleEn: 'Singularity Protocol',
    descZh: '暴雪封锁 · 暗物质黑洞炮 · 聚怪坍缩连杀狂潮 · 存活 150 秒！',
    descEn: 'Blizzard · Singularity Cannon · Gravity collapse horde · 150s!',
    weapon: 'singularity',
    weather: 'blizzard',
    zombieHpMult: 1.45,
    zombieSpeedMult: 1.16,
    eliteMult: 1.9,
    dashCdMult: 0.65,
    playerDmgMult: 1.4,
    targetSec: 150,
    rewardGold: 680,
    color: '#A855F7',
  },
];

export function getTodayDailyChallenge(dateKey = getTodayDateKey()): DailyChallengeSpec {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash = (hash * 131 + dateKey.charCodeAt(i)) >>> 0;
  }
  const tpl = DAILY_CHALLENGE_TEMPLATES[hash % DAILY_CHALLENGE_TEMPLATES.length];
  return { dateKey, ...tpl };
}

export const BESTIARY_MASTERY_TIERS = [25, 100, 300] as const;
export const BOSS_MASTERY_TIERS = [3, 10, 25] as const;
export const BESTIARY_MASTERY_REWARDS = [120, 280, 600] as const;
export const BESTIARY_MASTERY_DMG_BONUSES = [0.03, 0.06, 0.1] as const;

export function getBestiaryMasteryInfo(
  kind: ZombieCodexEntry['kind'],
  kills: number,
  claimedTier: number,
) {
  const thresholds = kind === 'boss' ? BOSS_MASTERY_TIERS : BESTIARY_MASTERY_TIERS;
  let unlockedTier = 0;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (kills >= thresholds[i]) unlockedTier = i + 1;
  }
  const safeClaimed = Math.max(0, Math.min(3, Math.floor(claimedTier || 0)));
  const currentBonus = safeClaimed > 0 ? BESTIARY_MASTERY_DMG_BONUSES[safeClaimed - 1] : 0;
  const claimableTier = unlockedTier > safeClaimed ? safeClaimed + 1 : null;
  const claimableReward = claimableTier ? BESTIARY_MASTERY_REWARDS[claimableTier - 1] : 0;
  const nextTarget = safeClaimed < 3 ? thresholds[safeClaimed] : thresholds[2];
  return {
    thresholds,
    rewards: BESTIARY_MASTERY_REWARDS,
    dmgBonuses: BESTIARY_MASTERY_DMG_BONUSES,
    unlockedTier,
    claimedTier: safeClaimed,
    currentBonus,
    claimableTier,
    claimableReward,
    nextTarget,
  };
}

export type ZombieMetaProgress = {
  gold: number;
  unlockedWeapons: WeaponId[];
  unlockedOutfits: OutfitId[];
  selectedWeapon: WeaponId;
  secondaryWeapon?: WeaponId;
  selectedOutfit: OutfitId;
  weaponLevels: Partial<Record<WeaponId, number>>;
  weaponKills: Partial<Record<WeaponId, number>>;
  unlockedWeaponSkins: WeaponSkinId[];
  selectedWeaponSkins: Partial<Record<WeaponId, WeaponSkinId>>;
  seasonXp: number;
  claimedPassLevels: number[];
  equippedTitle: string;
  bestBuildSnapshot?: ZombieBuildSnapshot;
  runHistory: ZombieRunHistoryItem[];
  defenseClears: number;
  unlockedAuras: AuraId[];
  selectedAura: AuraId;
  unlockedStarPowers: StarPowerId[];
  selectedStarPowers: Partial<Record<OutfitId, StarPowerId>>;
  dailyBounties: DailyBountyState;
  stageStars: Partial<Record<string, number>>; // e.g. "ch1": 3, "ch2": 2, "ch3": 3
  chips: TacticalChip[];
  equippedChipIds: string[];
  claimedAchievements: string[];
  loadoutPresets: LoadoutPreset[];
  bestStage: number; // 1..9 (1-1=1 ... 3-3=9)
  bestiaryKills: Partial<Record<string, number>>;
  bestiaryClaimedTier: Partial<Record<string, number>>;
  bossRushBestSec: number;
  bossRushClears: number;
  dailyChallengeBest: Record<string, DailyChallengeRecord>;
  stats: ZombieLifetimeStats;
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

const GAME_MODE_KEY = 'anton-zombie-survivor-mode-v1';

export function loadZombieGameMode(): GameModeId {
  try {
    const raw = localStorage.getItem(GAME_MODE_KEY);
    if (
      raw === 'endless' ||
      raw === 'stage' ||
      raw === 'boss_rush' ||
      raw === 'daily' ||
      raw === 'training' ||
      raw === 'defense'
    ) {
      return raw;
    }
  } catch {
    /* ignore */
  }
  return 'endless';
}

export function saveZombieGameMode(mode: GameModeId) {
  try {
    localStorage.setItem(GAME_MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

export type StageChapterSpec = {
  chapter: number; // 1..3
  nameZh: string;
  nameEn: string;
  themeColor: string;
  fogColor: string;
  skyColor: string;
  keyLightColor: string;
  hemiSkyColor: string;
  bossNameZh: string;
  bossNameEn: string;
  hpMult: number;
  speedMult: number;
  clearBonusGold: number;
};

export const STAGE_CHAPTERS: StageChapterSpec[] = [
  {
    chapter: 1,
    nameZh: '霓虹废都',
    nameEn: 'Neon Ruins',
    themeColor: '#38BDF8',
    fogColor: '#131C2B',
    skyColor: '#131C2B',
    keyLightColor: '#BFDBFE',
    hemiSkyColor: '#60A5FA',
    bossNameZh: '铁甲粉碎者',
    bossNameEn: 'Mech Crusher',
    hpMult: 1.0,
    speedMult: 1.0,
    clearBonusGold: 85,
  },
  {
    chapter: 2,
    nameZh: '绯红熔炉',
    nameEn: 'Crimson Forge',
    themeColor: '#F97316',
    fogColor: '#2B1418',
    skyColor: '#2B1418',
    keyLightColor: '#FDBA74',
    hemiSkyColor: '#FB923C',
    bossNameZh: '熔核暴君',
    bossNameEn: 'Inferno Tyrant',
    hpMult: 1.85,
    speedMult: 1.12,
    clearBonusGold: 160,
  },
  {
    chapter: 3,
    nameZh: '极寒核心',
    nameEn: 'Cryo Citadel',
    themeColor: '#A855F7',
    fogColor: '#141933',
    skyColor: '#141933',
    keyLightColor: '#DDD6FE',
    hemiSkyColor: '#818CF8',
    bossNameZh: '零度终结者',
    bossNameEn: 'Zero-Point Omega',
    hpMult: 3.1,
    speedMult: 1.24,
    clearBonusGold: 300,
  },
];

export const STAGE_FLOORS_PER_CHAPTER = 3;
export const TOTAL_STAGE_FLOORS = STAGE_CHAPTERS.length * STAGE_FLOORS_PER_CHAPTER; // 9 (1-1 to 3-3)

export function stageIndexToCoord(stageIndex: number): { chapter: number; floor: number } {
  const clamped = Math.max(1, Math.min(TOTAL_STAGE_FLOORS, Math.floor(stageIndex)));
  const chapter = Math.floor((clamped - 1) / STAGE_FLOORS_PER_CHAPTER) + 1;
  const floor = ((clamped - 1) % STAGE_FLOORS_PER_CHAPTER) + 1;
  return { chapter, floor };
}

export function formatStageCode(chapter: number, floor: number): string {
  return `${chapter}-${floor}`;
}

export type AuraSpec = {
  id: AuraId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  color: string;
  accent: string;
};

export const AURAS: AuraSpec[] = [
  {
    id: 'none',
    nameZh: '无光环',
    nameEn: 'None',
    descZh: '默认干净战术地面投影',
    descEn: 'Clean default tactical shadow',
    cost: 0,
    color: '#64748B',
    accent: '#94A3B8',
  },
  {
    id: 'gold_halo',
    nameZh: '鎏金星环',
    nameEn: 'Gilded Halo',
    descZh: '脚下环绕旋转的黄金几何星轨与金芒粒子',
    descEn: 'Rotating gilded orbital rings beneath your survivor',
    cost: 800,
    color: '#F59E0B',
    accent: '#FEF08A',
  },
  {
    id: 'cyber_ring',
    nameZh: '赛博脉冲阵',
    nameEn: 'Cyber Pulse',
    descZh: '霓虹青蓝全息扫描环，科幻感拉满',
    descEn: 'Holographic cyan scanning rings with neon energy arcs',
    cost: 1200,
    color: '#06B6D4',
    accent: '#67E8F9',
  },
  {
    id: 'crimson_flame',
    nameZh: '炼狱赤焰阵',
    nameEn: 'Inferno Sigil',
    descZh: '炽热红橙双环与跳动火环光晕',
    descEn: 'Blazing crimson rings with flickering ember aura',
    cost: 1800,
    color: '#EF4444',
    accent: '#FB923C',
  },
  {
    id: 'frost_crown',
    nameZh: '极寒冰晶环',
    nameEn: 'Frost Crown',
    descZh: '冰蓝六芒星霜环与旋转寒晶棱柱',
    descEn: 'Crystalline frost ring with orbiting ice prisms',
    cost: 2200,
    color: '#38BDF8',
    accent: '#E0F2FE',
  },
  {
    id: 'void_galaxy',
    nameZh: '暗物质星璇',
    nameEn: 'Void Galaxy',
    descZh: '尊贵紫金双轨引力星环，终极收藏光环',
    descEn: 'Prestige violet-gold gravitational vortex aura',
    cost: 3200,
    color: '#A855F7',
    accent: '#FACC15',
  },
];

export const AURA_MAP: Record<AuraId, AuraSpec> = Object.fromEntries(AURAS.map((a) => [a.id, a])) as Record<
  AuraId,
  AuraSpec
>;

export type PreRunSupplySpec = {
  id: PreRunSupplyId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  color: string;
};

export const PRE_RUN_SUPPLIES: PreRunSupplySpec[] = [
  {
    id: 'full_ult',
    nameZh: '聚变启动电池',
    nameEn: 'Fusion Cell',
    descZh: '开局超级技能直接 100% 满充能',
    descEn: 'Start run with Ultimate 100% charged',
    cost: 120,
    color: '#38BDF8',
  },
  {
    id: 'double_supply',
    nameZh: '双倍空投信标',
    nameEn: 'Supply Beacon',
    descZh: '空投刷新速度翻倍，开启获双倍金币',
    descEn: '2x Supply Drop frequency & double drop gold',
    cost: 180,
    color: '#22C55E',
  },
  {
    id: 'starter_gadget',
    nameZh: '战术先遣箱',
    nameEn: 'Starter Gadget',
    descZh: '开局随机自带 1 个强力副武器（Lv.1）',
    descEn: 'Begin with a random Lv.1 tactical gadget',
    cost: 220,
    color: '#F59E0B',
  },
  {
    id: 'revive_kit',
    nameZh: '纳米复活针',
    nameEn: 'Nano Revive Kit',
    descZh: '濒死时原地无敌复活并震退尸潮（本局 1 次）',
    descEn: 'Auto-revive once on fatal hit with knockback blast',
    cost: 280,
    color: '#EC4899',
  },
];

export const PRE_RUN_SUPPLY_MAP: Record<PreRunSupplyId, PreRunSupplySpec> = Object.fromEntries(
  PRE_RUN_SUPPLIES.map((s) => [s.id, s]),
) as Record<PreRunSupplyId, PreRunSupplySpec>;

export type ContractSpec = {
  id: ContractId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  goldBonus: number; // e.g. 0.35 = +35%
  color: string;
};

export const CHALLENGE_CONTRACTS: ContractSpec[] = [
  {
    id: 'elite_swarm',
    nameZh: '精英潮汐',
    nameEn: 'Elite Tide',
    descZh: '精英巨尸与酸液胖子刷新概率翻倍',
    descEn: '2x Brute & Bloater elite spawn rate',
    goldBonus: 0.35,
    color: '#F97316',
  },
  {
    id: 'frenzy',
    nameZh: '狂暴行尸',
    nameEn: 'Frenzy Horde',
    descZh: '全体丧尸移动速度 +25%',
    descEn: 'All zombies move +25% faster',
    goldBonus: 0.3,
    color: '#EF4444',
  },
  {
    id: 'no_medkit',
    nameZh: '断绝补给',
    nameEn: 'No Medkits',
    descZh: '小怪与精英不再掉落随机血包',
    descEn: 'Disable random zombie medkit drops',
    goldBonus: 0.4,
    color: '#A855F7',
  },
  {
    id: 'twin_boss',
    nameZh: '双生领主',
    nameEn: 'Twin Bosses',
    descZh: '每次 Boss 战同时降临 2 只尸潮领主！',
    descEn: 'Boss encounters spawn TWO Bosses simultaneously!',
    goldBonus: 0.55,
    color: '#FACC15',
  },
];

export const CONTRACT_MAP: Record<ContractId, ContractSpec> = Object.fromEntries(
  CHALLENGE_CONTRACTS.map((c) => [c.id, c]),
) as Record<ContractId, ContractSpec>;

export function computeContractGoldMult(contracts: ContractId[]): number {
  let bonus = 0;
  for (const id of contracts) {
    bonus += CONTRACT_MAP[id]?.goldBonus ?? 0;
  }
  return 1 + bonus;
}

export type BlackMarketItemSpec = {
  id: BlackMarketItemId;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  cost: number;
  maxPerRun: number;
  cooldownSec: number;
  color: string;
};

export function getBlackMarketItemCost(item: BlackMarketItemSpec, boughtCount: number): number {
  return Math.round((item.cost * (1 + boughtCount * 0.85)) / 10) * 10;
}

export const BLACK_MARKET_ITEMS: BlackMarketItemSpec[] = [
  {
    id: 'heal',
    nameZh: '战地急救包',
    nameEn: 'Combat Medkit',
    descZh: '立刻回复 50% 最大生命并清除附近敌弹',
    descEn: 'Restore 50% Max HP & clear nearby enemy shots',
    cost: 160,
    maxPerRun: 3,
    cooldownSec: 24,
    color: '#4ADE80',
  },
  {
    id: 'full_ult',
    nameZh: '核能过载电池',
    nameEn: 'Instant Ult Cell',
    descZh: '立刻将超级技能充能至 100%',
    descEn: 'Instantly fill Ultimate charge to 100%',
    cost: 260,
    maxPerRun: 2,
    cooldownSec: 36,
    color: '#38BDF8',
  },
  {
    id: 'turret_drop',
    nameZh: '空降哨戒炮阵',
    nameEn: 'Turret Airdrop',
    descZh: '在身边立刻部署 2 座强力双管机枪塔',
    descEn: 'Immediately deploy 2 heavy sentry turrets beside you',
    cost: 240,
    maxPerRun: 2,
    cooldownSec: 30,
    color: '#22D3EE',
  },
  {
    id: 'shield_surge',
    nameZh: '神盾震荡脉冲',
    nameEn: 'Aegis Surge',
    descZh: '立刻获得能量护盾 + 3 秒无敌震退波',
    descEn: 'Instant Energy Shield + 3s invuln knockback pulse',
    cost: 200,
    maxPerRun: 3,
    cooldownSec: 26,
    color: '#F59E0B',
  },
  {
    id: 'revive_kit',
    nameZh: '紧急复活针',
    nameEn: 'Revive Injector',
    descZh: '增加 1 次致命伤自动复活次数（每局限购 1 次）',
    descEn: 'Gain +1 auto-revive charge (max 1 per run)',
    cost: 480,
    maxPerRun: 1,
    cooldownSec: 60,
    color: '#EC4899',
  },
];

export const CHIP_DRAW_COST = 300;
export const CHIP_DRAW5_COST = 1350;

export const CHIP_RARITY_META: Record<
  ChipRarity,
  { nameZh: string; nameEn: string; color: string; bg: string; mult: number; next?: ChipRarity }
> = {
  common: { nameZh: '精良', nameEn: 'Common', color: '#4ADE80', bg: 'rgba(34,197,94,0.16)', mult: 1.0, next: 'rare' },
  rare: { nameZh: '稀有', nameEn: 'Rare', color: '#38BDF8', bg: 'rgba(56,189,248,0.18)', mult: 1.75, next: 'epic' },
  epic: { nameZh: '史诗', nameEn: 'Epic', color: '#C084FC', bg: 'rgba(192,132,252,0.2)', mult: 2.7, next: 'legendary' },
  legendary: { nameZh: '传说', nameEn: 'Legendary', color: '#FACC15', bg: 'rgba(250,204,21,0.22)', mult: 4.0 },
};

export const CHIP_STAT_META: Record<
  ChipStatId,
  { nameZh: string; nameEn: string; unit: string; base: number; fmt: (v: number) => string }
> = {
  damage: { nameZh: '火力增幅', nameEn: 'Firepower', unit: '%', base: 5, fmt: (v) => `+${v}% 伤害` },
  crit: { nameZh: '致命校准', nameEn: 'Crit Core', unit: '%', base: 3, fmt: (v) => `+${v}% 暴击` },
  ult: { nameZh: '聚变充能', nameEn: 'Ult Charge', unit: '%', base: 8, fmt: (v) => `+${v}% 充能` },
  gadget: { nameZh: '副武超频', nameEn: 'Gadget CDR', unit: '%', base: 4, fmt: (v) => `-${v}% 副武冷却` },
  hp: { nameZh: '纳米装甲', nameEn: 'Nano Armor', unit: '', base: 14, fmt: (v) => `+${v} 生命上限` },
  vamp: { nameZh: '嗜血纳米', nameEn: 'Life Leech', unit: '', base: 1, fmt: (v) => `每 25 杀回 ${v} HP` },
};

const CHIP_STATS: ChipStatId[] = ['damage', 'crit', 'ult', 'gadget', 'hp', 'vamp'];

export function rollRandomChip(forcedRarity?: ChipRarity): TacticalChip {
  let rarity: ChipRarity = forcedRarity ?? 'common';
  if (!forcedRarity) {
    const r = Math.random();
    if (r < 0.06) rarity = 'legendary';
    else if (r < 0.24) rarity = 'epic';
    else if (r < 0.58) rarity = 'rare';
    else rarity = 'common';
  }
  const stat = CHIP_STATS[Math.floor(Math.random() * CHIP_STATS.length)];
  const meta = CHIP_STAT_META[stat];
  const rMult = CHIP_RARITY_META[rarity].mult;
  const jitter = 0.9 + Math.random() * 0.25;
  const value = Math.max(1, Math.round(meta.base * rMult * jitter));
  const perk = rarity === 'legendary' ? CHIP_PERKS[Math.floor(Math.random() * CHIP_PERKS.length)] : undefined;
  return {
    id: `chip_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    rarity,
    stat,
    value,
    ...(perk ? { perk } : {}),
  };
}

export type EquippedChipBonuses = {
  damagePct: number;
  critPct: number;
  ultPct: number;
  gadgetCdrPct: number;
  hpFlat: number;
  vampHeal: number;
  perks: ChipPerkId[];
};

export function computeEquippedChipBonuses(progress: ZombieMetaProgress): EquippedChipBonuses {
  const out: EquippedChipBonuses = {
    damagePct: 0,
    critPct: 0,
    ultPct: 0,
    gadgetCdrPct: 0,
    hpFlat: 0,
    vampHeal: 0,
    perks: [],
  };
  const perkSet = new Set<ChipPerkId>();
  const set = new Set(progress.equippedChipIds.slice(0, 3));
  for (const c of progress.chips) {
    if (!set.has(c.id)) continue;
    if (c.stat === 'damage') out.damagePct += c.value / 100;
    else if (c.stat === 'crit') out.critPct += c.value / 100;
    else if (c.stat === 'ult') out.ultPct += c.value / 100;
    else if (c.stat === 'gadget') out.gadgetCdrPct += c.value / 100;
    else if (c.stat === 'hp') out.hpFlat += c.value;
    else if (c.stat === 'vamp') out.vampHeal += c.value;
    if (c.perk && CHIP_PERKS.includes(c.perk)) perkSet.add(c.perk);
  }
  out.gadgetCdrPct = Math.min(0.45, out.gadgetCdrPct);
  out.perks = [...perkSet];
  return out;
}

export const ACHIEVEMENTS: AchievementSpec[] = [
  {
    id: 'kill_500',
    titleZh: '尸潮清道夫',
    titleEn: 'Horde Sweeper',
    descZh: '累计击杀 500 只丧尸',
    descEn: 'Eliminate 500 total zombies',
    rewardGold: 250,
    badgeColor: '#22C55E',
    check: (p) => ({ done: p.stats.totalKills >= 500, current: p.stats.totalKills, target: 500 }),
  },
  {
    id: 'kill_3000',
    titleZh: '末日收割者',
    titleEn: 'Apocalypse Reaper',
    descZh: '累计击杀 3,000 只丧尸',
    descEn: 'Eliminate 3,000 total zombies',
    rewardGold: 800,
    badgeColor: '#EF4444',
    check: (p) => ({ done: p.stats.totalKills >= 3000, current: p.stats.totalKills, target: 3000 }),
  },
  {
    id: 'boss_5',
    titleZh: '领主猎手',
    titleEn: 'Boss Hunter',
    descZh: '累计击杀 5 只尸潮领主',
    descEn: 'Defeat 5 Zombie Bosses',
    rewardGold: 450,
    badgeColor: '#F59E0B',
    check: (p) => ({ done: p.stats.bossesKilled >= 5, current: p.stats.bossesKilled, target: 5 }),
  },
  {
    id: 'stage_ch1',
    titleZh: '突破霓虹废都',
    titleEn: 'Neon Ruins Clear',
    descZh: '闯关模式通关第 1-3 关',
    descEn: 'Clear Stage 1-3 in Stage Mode',
    rewardGold: 400,
    badgeColor: '#38BDF8',
    check: (p) => ({ done: p.bestStage >= 3, current: Math.min(3, p.bestStage), target: 3 }),
  },
  {
    id: 'stage_win',
    titleZh: '元气破晓指挥官',
    titleEn: 'Campaign Victor',
    descZh: '闯关模式通关最终 3-3 关',
    descEn: 'Complete the full 3-3 Stage Campaign',
    rewardGold: 1500,
    badgeColor: '#FACC15',
    check: (p) => ({ done: p.stats.campaignsWon >= 1 || p.bestStage >= TOTAL_STAGE_FLOORS, current: p.bestStage, target: TOTAL_STAGE_FLOORS }),
  },
  {
    id: 'evo_3',
    titleZh: '超武大师',
    titleEn: 'Evolution Master',
    descZh: '累计触发 3 次超武进化',
    descEn: 'Unlock 3 Super-Weapon Evolutions',
    rewardGold: 600,
    badgeColor: '#A855F7',
    check: (p) => ({ done: p.stats.evolutionsUnlocked >= 3, current: p.stats.evolutionsUnlocked, target: 3 }),
  },
  {
    id: 'arsenal_5',
    titleZh: '军火大亨',
    titleEn: 'Arms Baron',
    descZh: '解锁 5 把不同的主武器',
    descEn: 'Unlock 5 different primary weapons',
    rewardGold: 500,
    badgeColor: '#FB923C',
    check: (p) => ({ done: p.unlockedWeapons.length >= 5, current: p.unlockedWeapons.length, target: 5 }),
  },
  {
    id: 'weapon_max',
    titleZh: '宗师镀金工坊',
    titleEn: 'Masterwork Smith',
    descZh: '将任意 1 把武器强化至 Lv.5 宗师级',
    descEn: 'Upgrade any weapon to Lv.5 Masterwork',
    rewardGold: 1000,
    badgeColor: '#FACC15',
    check: (p) => {
      const cnt = Object.values(p.weaponLevels).filter((lv) => (lv ?? 0) >= MAX_WEAPON_LEVEL).length;
      return { done: cnt >= 1, current: cnt, target: 1 };
    },
  },
  {
    id: 'chip_legend',
    titleZh: '金色核心持有者',
    titleEn: 'Golden Core',
    descZh: '拥有至少 1 枚传说（金色）战术芯片',
    descEn: 'Obtain at least 1 Legendary Tactical Chip',
    rewardGold: 750,
    badgeColor: '#FACC15',
    check: (p) => {
      const cnt = p.chips.filter((c) => c.rarity === 'legendary').length;
      return { done: cnt >= 1, current: cnt, target: 1 };
    },
  },
  {
    id: 'coop_revive',
    titleZh: '战地天使',
    titleEn: 'Combat Medic',
    descZh: '联机模式累计救援队友 3 次',
    descEn: 'Revive downed co-op teammates 3 times',
    rewardGold: 500,
    badgeColor: '#4ADE80',
    check: (p) => ({ done: p.stats.coopRevives >= 3, current: p.stats.coopRevives, target: 3 }),
  },
];

export type ZombieRunCheckpoint = {
  savedAt: string;
  difficulty?: DifficultyId;
  gameMode?: GameModeId;
  stageIndex?: number;
  contracts?: ContractId[];
  revivesLeft?: number;
  shrineDmgBonus?: number;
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
    modLv3Zh: 'Lv.3 改装：每第 4 发附带高爆曳光弹（小范围爆炸）',
    modLv3En: 'Lv.3 Mod: Every 4th shot fires an explosive tracer round',
    cost: 0,
    upgradeBaseCost: 180,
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
    modLv3Zh: 'Lv.3 改装：龙息燃烧弹，弹丸 +2 并点燃命中丧尸',
    modLv3En: 'Lv.3 Mod: Dragon Breath shells (+2 pellets & ignite)',
    cost: 120,
    upgradeBaseCost: 210,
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
    modLv3Zh: 'Lv.3 改装：双枪超频，额外 +14% 暴击与穿透 +1',
    modLv3En: 'Lv.3 Mod: Overclocked twins (+14% crit & +1 pierce)',
    cost: 200,
    upgradeBaseCost: 230,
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
    modLv3Zh: 'Lv.3 改装：贫铀穿甲弹链，穿透 +1 且射速 +18%',
    modLv3En: 'Lv.3 Mod: Depleted ammo belt (+1 pierce & +18% fire rate)',
    cost: 280,
    upgradeBaseCost: 260,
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
    modLv3Zh: 'Lv.3 改装：蓝焰凝固汽油，射程 +30% 并概率生成火海',
    modLv3En: 'Lv.3 Mod: Blue napalm (+30% range & spawns fire pools)',
    cost: 360,
    upgradeBaseCost: 280,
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
    modLv3Zh: 'Lv.3 改装：超导电容，命中首目标释放 3.2m 电磁爆裂',
    modLv3En: 'Lv.3 Mod: Superconductor triggers 3.2m EMP blast on hit',
    cost: 460,
    upgradeBaseCost: 310,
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
    modLv3Zh: 'Lv.3 改装：集束裂变弹头，爆破范围 +35% 并生成灼烧焦土',
    modLv3En: 'Lv.3 Mod: Cluster warhead (+35% blast radius & scorched pool)',
    cost: 680,
    upgradeBaseCost: 360,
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
  {
    id: 'arc_chainsaw',
    nameZh: '特斯拉电弧裂变枪',
    nameEn: 'Arc Storm Cannon',
    tagZh: '连锁雷弧',
    tagEn: 'Chain Lightning',
    descZh: '毕业特种武器：发射高压聚能电球，命中自动跳跃连锁电弧劈穿周边尸群！',
    descEn: 'Endgame special: fires volatile arc bolts chaining lightning to nearby zombies.',
    modLv3Zh: 'Lv.3 改装：高压过载，连锁弹跳 +2 目标且附带减速电麻',
    modLv3En: 'Lv.3 Mod: High-voltage +2 chain jumps & shock slow',
    cost: 1800,
    upgradeBaseCost: 480,
    damage: 54,
    fireRate: 3.1,
    pellets: 1,
    spread: 0.05,
    bulletSpeed: 34,
    pierce: 1,
    knockback: 4.6,
    range: 22,
    splashRadius: 0,
    isArc: true,
    color: '#22D3EE',
    muzzleColor: '#CFFAFE',
    bodyColor: '#0F172A',
    accentColor: '#06B6D4',
  },
  {
    id: 'swarm_missile',
    nameZh: '蜂群追踪导弹巢',
    nameEn: 'Swarm Missile Pod',
    tagZh: '追踪齐射',
    tagEn: 'Homing Swarm',
    descZh: '毕业特种武器：肩扛多联装微导发射巢，齐射 4 枚智能追踪导弹范围轰炸！',
    descEn: 'Endgame special: launches 4 curving homing micro-missiles with AoE blasts.',
    modLv3Zh: 'Lv.3 改装：扩充弹舱，每次齐射导弹 +2 枚且爆破范围 +25%',
    modLv3En: 'Lv.3 Mod: Expanded pod (+2 homing missiles & +25% blast)',
    cost: 2600,
    upgradeBaseCost: 580,
    damage: 42,
    fireRate: 1.75,
    pellets: 4,
    spread: 0.72,
    bulletSpeed: 23,
    pierce: 0,
    knockback: 6.2,
    range: 24,
    splashRadius: 2.6,
    isHoming: true,
    color: '#FB7185',
    muzzleColor: '#FFE4E6',
    bodyColor: '#1E1B4B',
    accentColor: '#F43F5E',
  },
  {
    id: 'singularity',
    nameZh: '暗物质黑洞炮',
    nameEn: 'Singularity Cannon',
    tagZh: '引力坍缩',
    tagEn: 'Gravity Vortex',
    descZh: '终极黑科技：发射缓行暗物质奇点，沿途强力牵引聚拢尸群并引发引力坍缩爆破！',
    descEn: 'Ultimate tech: fires gravity orbs that pull hordes inward before collapsing.',
    modLv3Zh: 'Lv.3 改装：事件视界扩张，牵引半径 +40% 且坍缩双倍暴击',
    modLv3En: 'Lv.3 Mod: Event Horizon (+40% pull radius & guaranteed collapse crit)',
    cost: 3500,
    upgradeBaseCost: 700,
    damage: 118,
    fireRate: 1.05,
    pellets: 1,
    spread: 0.02,
    bulletSpeed: 13.5,
    pierce: 6,
    knockback: -4.0,
    range: 23,
    splashRadius: 5.2,
    isVoid: true,
    color: '#A855F7',
    muzzleColor: '#F3E8FF',
    bodyColor: '#1E1B4B',
    accentColor: '#FACC15',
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
    descZh: '每级永久提升 +8% 全部伤害',
    descEn: '+8% total damage per level',
    maxLevel: 10,
    baseCost: 60,
    costStep: 75,
    growthFactor: 1.24,
    color: '#EF4444',
  },
  {
    id: 'armor',
    nameZh: '复合防弹衣',
    nameEn: 'Kevlar Armor',
    descZh: '每级永久提升 +18 生命上限',
    descEn: '+18 max HP per level',
    maxLevel: 10,
    baseCost: 55,
    costStep: 70,
    growthFactor: 1.24,
    color: '#10B981',
  },
  {
    id: 'agility',
    nameZh: '战术推进靴',
    nameEn: 'Sprint Rig',
    descZh: '每级永久提升 +4.5% 移动速度',
    descEn: '+4.5% move speed per level',
    maxLevel: 10,
    baseCost: 50,
    costStep: 65,
    growthFactor: 1.23,
    color: '#3B82F6',
  },
  {
    id: 'greed',
    nameZh: '战利品雷达',
    nameEn: 'Loot Radar',
    descZh: '每级永久提升 +8% 金币收益与 +15% 磁吸范围',
    descEn: '+8% Gold gain & +15% pickup radius per level',
    maxLevel: 10,
    baseCost: 50,
    costStep: 65,
    growthFactor: 1.24,
    color: '#F59E0B',
  },
  {
    id: 'crit_dmg',
    nameZh: '穿甲暴击核心',
    nameEn: 'Crit Core',
    descZh: '每级永久提升 +14% 暴击伤害与 +1.5% 暴击率',
    descEn: '+14% crit damage & +1.5% crit chance per level',
    maxLevel: 10,
    baseCost: 90,
    costStep: 95,
    growthFactor: 1.26,
    color: '#F97316',
  },
  {
    id: 'ult_charge',
    nameZh: '聚变充能模组',
    nameEn: 'Fusion Reactor',
    descZh: '每级永久提升 +11% 超级技能充能速度',
    descEn: '+11% Ultimate charge speed per level',
    maxLevel: 10,
    baseCost: 95,
    costStep: 95,
    growthFactor: 1.25,
    color: '#38BDF8',
  },
  {
    id: 'gadget_cd',
    nameZh: '战术协处理器',
    nameEn: 'Tactical CPU',
    descZh: '每级永久缩短 4% 副武器冷却与冲刺冷却',
    descEn: '-4% gadget & dash cooldown per level',
    maxLevel: 10,
    baseCost: 100,
    costStep: 100,
    growthFactor: 1.26,
    color: '#A855F7',
  },
  {
    id: 'medic',
    nameZh: '战地纳米医疗',
    nameEn: 'Field Medic',
    descZh: '每级永久提升 +12% 血包/回血量，Lv.5 起开局自带能量护盾',
    descEn: '+12% healing power per level; start with shield at Lv.5+',
    maxLevel: 10,
    baseCost: 85,
    costStep: 90,
    growthFactor: 1.25,
    color: '#4ADE80',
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
  {
    id: 'evo_molotov',
    kind: 'evolution',
    nameZh: '地狱熔岩灾变',
    nameEn: 'Hellfire Cataclysm',
    descZh: () => '超武进化：投掷 4 枚巨型熔岩弹，形成超大焦土炼狱火海并持续喷发火浪！',
    descEn: () => 'EVOLUTION: Toss 4 giant magma bombs creating massive erupting fire pools!',
    maxLevel: 1,
    color: '#FB923C',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['molotov', 'damage'],
  },
  {
    id: 'evo_turret',
    kind: 'evolution',
    nameZh: '轨道机甲堡垒',
    nameEn: 'Aegis Fortress',
    descZh: () => '超武进化：同时部署最多 4 座超频激光炮堡垒，高射速爆破弹幕全面封锁！',
    descEn: () => 'EVOLUTION: Up to 4 rapid-fire laser/blast fortress turrets!',
    maxLevel: 1,
    color: '#22D3EE',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['turret', 'crit'],
  },
  {
    id: 'evo_cryo',
    kind: 'evolution',
    nameZh: '绝对零度风暴',
    nameEn: 'Absolute Blizzard',
    descZh: () => '超武进化：召唤双发巨型极寒暴风雪，深度冻结并碎冰震伤范围内一切尸群！',
    descEn: () => 'EVOLUTION: Dual giant blizzards deep-freezing & shattering entire hordes!',
    maxLevel: 1,
    color: '#60A5FA',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['cryo', 'vitality'],
  },
  {
    id: 'evo_orbital',
    kind: 'evolution',
    nameZh: '歼星轨道炮',
    nameEn: 'Star-Breaker',
    descZh: () => '超武进化：每 2.4 秒连续降下 3 道超巨型天基歼星光柱，毁天灭地！',
    descEn: () => 'EVOLUTION: Triple colossal orbital sky-beams every 2.4s!',
    maxLevel: 1,
    color: '#38BDF8',
    badgeZh: '超武进化',
    badgeEn: 'EVOLUTION',
    isEvolution: true,
    requires: ['orbital', 'pierce'],
  },
  // Endless Late-Game Infinitely Stackable Overclock Breakthrough Cards
  {
    id: 'oc_rof',
    kind: 'overclock',
    nameZh: '超限突破 · 狂怒射速',
    nameEn: 'Overclock · Fire Rate',
    descZh: (lv) => `无尽超限（第 ${lv} 层）：全武器攻速额外 +10% & 伤害 +8%`,
    descEn: (lv) => `Overclock Stack ${lv}: +10% Fire Rate & +8% DMG`,
    maxLevel: 99,
    color: '#FACC15',
    badgeZh: '超限突破',
    badgeEn: 'OVERCLOCK',
    isOverclock: true,
  },
  {
    id: 'oc_crit',
    kind: 'overclock',
    nameZh: '超限突破 · 处决暴伤',
    nameEn: 'Overclock · Execution',
    descZh: (lv) => `无尽超限（第 ${lv} 层）：暴击伤害 +22% & 暴击率 +5%`,
    descEn: (lv) => `Overclock Stack ${lv}: +22% Crit DMG & +5% Crit Rate`,
    maxLevel: 99,
    color: '#F43F5E',
    badgeZh: '超限突破',
    badgeEn: 'OVERCLOCK',
    isOverclock: true,
  },
  {
    id: 'oc_area',
    kind: 'overclock',
    nameZh: '超限突破 · 范围扩张',
    nameEn: 'Overclock · Blast Area',
    descZh: (lv) => `无尽超限（第 ${lv} 层）：技能与爆炸伤害 +15% & 回复 25 HP`,
    descEn: (lv) => `Overclock Stack ${lv}: +15% AoE/Total DMG & heal 25 HP`,
    maxLevel: 99,
    color: '#A855F7',
    badgeZh: '超限突破',
    badgeEn: 'OVERCLOCK',
    isOverclock: true,
  },
  {
    id: 'oc_cd',
    kind: 'overclock',
    nameZh: '超限突破 · 极速冷却',
    nameEn: 'Overclock · Cooldown',
    descZh: (lv) => `无尽超限（第 ${lv} 层）：副武器与冲刺冷却 -6% & 充能 +12%`,
    descEn: (lv) => `Overclock Stack ${lv}: -6% Gadget/Dash CD & +12% Ult Charge`,
    maxLevel: 99,
    color: '#22D3EE',
    badgeZh: '超限突破',
    badgeEn: 'OVERCLOCK',
    isOverclock: true,
  },
];

export const RUN_SKILL_MAP: Record<RunSkillId, RunSkillSpec> = Object.fromEntries(
  RUN_SKILLS.map((s) => [s.id, s]),
) as Record<RunSkillId, RunSkillSpec>;

export const EVOLUTION_SKILLS: RunSkillSpec[] = RUN_SKILLS.filter((s) => s.isEvolution && s.requires);

/** Ultra-concise stat summary for the compact non-blocking Skill Strip (zero truncation on mobile!). */
export function getSkillShortSummary(id: RunSkillId, lv: number, isEn: boolean): string {
  switch (id) {
    case 'multishot':
      return isEn ? `+${lv} Shot` : `主武 +${lv} 弹道`;
    case 'rapidfire':
      return isEn ? `RoF +${lv * 22}%` : `射速 +${lv * 22}%`;
    case 'pierce':
      return isEn ? `Pierce +${lv}` : `穿透 +${lv} 目标`;
    case 'damage':
      return isEn ? `DMG +${lv * 24}%` : `全伤 +${lv * 24}%`;
    case 'crit':
      return isEn ? `Crit +${lv * 12}%` : `暴击 +${lv * 12}%`;
    case 'drone': {
      const c = Math.min(3, Math.ceil(lv / 1.5));
      return isEn ? `${c} Auto Drone` : `${c} 无人机点射`;
    }
    case 'sawblade':
      return isEn ? `${lv + 1} Sawblades` : `${lv + 1} 光锯护体`;
    case 'molotov': {
      const c = Math.min(3, Math.ceil(lv / 2));
      return isEn ? `${c} Firebombs` : `${c} 燃烧火海`;
    }
    case 'tesla':
      return isEn ? `Chain ×${lv + 2}` : `电链跳 ${lv + 2} 怪`;
    case 'turret': {
      const c = Math.min(3, 1 + Math.floor(lv / 2));
      return isEn ? `Turret (max ${c})` : `机枪塔(上限${c})`;
    }
    case 'cryo':
      return isEn ? `Slow·+${20 + lv * 6}%` : `减速·易伤+${20 + lv * 6}%`;
    case 'orbital': {
      const cd = Math.max(2.6, 5.6 - lv * 0.55).toFixed(1);
      return isEn ? `Sky Beam ${cd}s` : `天基炮 ${cd}s`;
    }
    case 'shield': {
      const cd = Math.max(6, 16 - lv * 2.5);
      return isEn ? `Shield ${cd}s` : `${cd}s 挡1次伤`;
    }
    case 'boots':
      return isEn ? `Speed +${lv * 14}%` : `移速 +${lv * 14}%`;
    case 'magnet':
      return isEn ? `Magnet +${lv * 45}%` : `吸取 +${lv * 45}%`;
    case 'vitality':
      return isEn ? `+35HP·+${lv * 25}Max` : `回35·上限+${lv * 25}`;
    case 'evo_sawblade':
      return isEn ? '6 Giant Saws' : '6巨型猩红光锯';
    case 'evo_tesla':
      return isEn ? '10-Arc Storm' : '高频10连天雷';
    case 'evo_drone':
      return isEn ? '3 Missile Drones' : '3战机追踪微导';
    case 'evo_molotov':
      return isEn ? '4 Magma Bombs' : '4巨型熔岩火海';
    case 'evo_turret':
      return isEn ? '4 Laser Turrets' : '4超频激光堡垒';
    case 'evo_cryo':
      return isEn ? 'Dual Blizzards' : '双发绝对零度';
    case 'evo_orbital':
      return isEn ? 'Triple Beams' : '3连发歼星光柱';
    case 'oc_rof':
      return isEn ? `OC RoF +${lv * 10}%` : `超限射速+${lv * 10}%`;
    case 'oc_crit':
      return isEn ? `OC CritDMG +${lv * 22}%` : `超限暴伤+${lv * 22}%`;
    case 'oc_area':
      return isEn ? `OC DMG +${lv * 15}%` : `超限全伤+${lv * 15}%`;
    case 'oc_cd':
      return isEn ? `OC CDR -${Math.min(45, lv * 6)}%` : `超限冷却-${Math.min(45, lv * 6)}%`;
  }
}

/** Returns the evolution pairing hint for any normal skill so cards highlight synthesis combos! */
export function getSkillEvolutionHint(
  skillId: RunSkillId,
  currentSkills: Partial<Record<RunSkillId, number>>,
): { evo: RunSkillSpec; partner: RunSkillSpec; hasPartner: boolean; partnerMaxed: boolean } | null {
  for (const evo of EVOLUTION_SKILLS) {
    if (!evo.requires) continue;
    if ((currentSkills[evo.id] ?? 0) >= evo.maxLevel) continue;
    const [reqGadget, reqPassive] = evo.requires;
    if (skillId === reqGadget) {
      const partner = RUN_SKILL_MAP[reqPassive];
      return {
        evo,
        partner,
        hasPartner: (currentSkills[reqPassive] ?? 0) >= 1,
        partnerMaxed: (currentSkills[reqPassive] ?? 0) >= 1,
      };
    }
    if (skillId === reqPassive) {
      const partner = RUN_SKILL_MAP[reqGadget];
      return {
        evo,
        partner,
        hasPartner: (currentSkills[reqGadget] ?? 0) >= 1,
        partnerMaxed: (currentSkills[reqGadget] ?? 0) >= partner.maxLevel,
      };
    }
  }
  return null;
}

export function triggerHaptic(pattern: number | number[], enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    /* ignore unsupported devices */
  }
}

const VALID_WEAPONS = new Set<string>(WEAPONS.map((w) => w.id));
const VALID_OUTFITS = new Set<string>(OUTFITS.map((o) => o.id));
const VALID_AURAS = new Set<string>(AURAS.map((a) => a.id));
const VALID_STAR_POWERS = new Set<string>(STAR_POWERS.map((s) => s.id));
const VALID_CHIP_RARITIES = new Set<string>(['common', 'rare', 'epic', 'legendary']);
const VALID_CHIP_STATS = new Set<string>(['damage', 'crit', 'ult', 'gadget', 'hp', 'vamp']);
const VALID_CHIP_PERKS = new Set<string>(CHIP_PERKS);
const VALID_WEAPON_SKINS = new Set<string>(WEAPON_SKINS.map((s) => s.id));

export function makeDefaultZombieProgress(): ZombieMetaProgress {
  return {
    gold: 0,
    unlockedWeapons: ['rifle'],
    unlockedOutfits: ['agent'],
    selectedWeapon: 'rifle',
    selectedOutfit: 'agent',
    weaponLevels: {},
    weaponKills: {},
    unlockedWeaponSkins: ['default'],
    selectedWeaponSkins: {},
    seasonXp: 0,
    claimedPassLevels: [],
    equippedTitle: '',
    runHistory: [],
    defenseClears: 0,
    unlockedAuras: ['none'],
    selectedAura: 'none',
    unlockedStarPowers: [],
    selectedStarPowers: {},
    dailyBounties: generateDailyBounties(),
    stageStars: {},
    chips: [],
    equippedChipIds: [],
    claimedAchievements: [],
    loadoutPresets: [],
    bestStage: 0,
    bestiaryKills: {},
    bestiaryClaimedTier: {},
    bossRushBestSec: 0,
    bossRushClears: 0,
    dailyChallengeBest: {},
    stats: {
      totalKills: 0,
      bossesKilled: 0,
      stagesCleared: 0,
      campaignsWon: 0,
      coopRevives: 0,
      evolutionsUnlocked: 0,
      totalGoldEarned: 0,
      weaponsMaxed: 0,
      perfectDodges: 0,
      bestCombo: 0,
    },
    metaLevels: {
      attack: 0,
      armor: 0,
      agility: 0,
      greed: 0,
      crit_dmg: 0,
      ult_charge: 0,
      gadget_cd: 0,
      medic: 0,
    },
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
  const unlockedAuras = Array.isArray(r.unlockedAuras)
    ? [...new Set(['none', ...r.unlockedAuras.filter((x): x is AuraId => typeof x === 'string' && VALID_AURAS.has(x))])]
    : ['none'];

  const selectedWeapon =
    typeof r.selectedWeapon === 'string' && unlockedWeapons.includes(r.selectedWeapon as WeaponId)
      ? (r.selectedWeapon as WeaponId)
      : 'rifle';
  const secondaryWeapon =
    typeof r.secondaryWeapon === 'string' &&
    unlockedWeapons.includes(r.secondaryWeapon as WeaponId) &&
    r.secondaryWeapon !== selectedWeapon
      ? (r.secondaryWeapon as WeaponId)
      : undefined;
  const selectedOutfit =
    typeof r.selectedOutfit === 'string' && unlockedOutfits.includes(r.selectedOutfit as OutfitId)
      ? (r.selectedOutfit as OutfitId)
      : 'agent';
  const selectedAura =
    typeof r.selectedAura === 'string' && unlockedAuras.includes(r.selectedAura as AuraId)
      ? (r.selectedAura as AuraId)
      : 'none';

  const wlRaw = (r.weaponLevels && typeof r.weaponLevels === 'object' ? r.weaponLevels : {}) as Record<string, unknown>;
  const weaponLevels: Partial<Record<WeaponId, number>> = {};
  for (const [k, v] of Object.entries(wlRaw)) {
    if (VALID_WEAPONS.has(k)) {
      const lv = Math.min(MAX_WEAPON_LEVEL, num(v, MAX_WEAPON_LEVEL));
      if (lv > 0) weaponLevels[k as WeaponId] = lv;
    }
  }

  const wkRaw = (r.weaponKills && typeof r.weaponKills === 'object' ? r.weaponKills : {}) as Record<string, unknown>;
  const weaponKills: Partial<Record<WeaponId, number>> = {};
  for (const [k, v] of Object.entries(wkRaw)) {
    if (VALID_WEAPONS.has(k)) {
      const cnt = num(v);
      if (cnt > 0) weaponKills[k as WeaponId] = cnt;
    }
  }
  const unlockedWeaponSkins: WeaponSkinId[] = Array.isArray(r.unlockedWeaponSkins)
    ? [...new Set(['default', ...r.unlockedWeaponSkins.filter((x): x is WeaponSkinId => typeof x === 'string' && VALID_WEAPON_SKINS.has(x))])] as WeaponSkinId[]
    : ['default'];
  const swsRaw = (r.selectedWeaponSkins && typeof r.selectedWeaponSkins === 'object' ? r.selectedWeaponSkins : {}) as Record<string, unknown>;
  const selectedWeaponSkins: Partial<Record<WeaponId, WeaponSkinId>> = {};
  for (const [k, v] of Object.entries(swsRaw)) {
    if (VALID_WEAPONS.has(k) && typeof v === 'string' && unlockedWeaponSkins.includes(v as WeaponSkinId)) {
      selectedWeaponSkins[k as WeaponId] = v as WeaponSkinId;
    }
  }
  const claimedPassLevels = Array.isArray(r.claimedPassLevels)
    ? [...new Set(r.claimedPassLevels.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= SEASON_PASS_MAX_LEVEL))].sort((a, b) => a - b)
    : [];
  const equippedTitle = typeof r.equippedTitle === 'string' ? r.equippedTitle.slice(0, 24) : '';
  const bestBuildSnapshot: ZombieBuildSnapshot | undefined =
    r.bestBuildSnapshot && typeof r.bestBuildSnapshot === 'object'
      ? (() => {
          const b = r.bestBuildSnapshot as Record<string, unknown>;
          if (typeof b.weapon !== 'string' || !VALID_WEAPONS.has(b.weapon)) return undefined;
          if (typeof b.outfit !== 'string' || !VALID_OUTFITS.has(b.outfit)) return undefined;
          const skObj = b.skills && typeof b.skills === 'object' ? (b.skills as Record<string, unknown>) : {};
          const cleanSkills: Partial<Record<RunSkillId, number>> = {};
          for (const [skKey, skVal] of Object.entries(skObj)) {
            if (typeof skVal === 'number' && skVal > 0) cleanSkills[skKey as RunSkillId] = Math.floor(skVal);
          }
          const cleanChips = Array.isArray(b.chips)
            ? b.chips
                .filter((c): c is { rarity: ChipRarity; stat: ChipStatId; value: number; perk?: ChipPerkId } =>
                  Boolean(c && typeof c === 'object' && VALID_CHIP_RARITIES.has((c as { rarity: string }).rarity) && VALID_CHIP_STATS.has((c as { stat: string }).stat)),
                )
                .slice(0, 3)
            : [];
          return {
            weapon: b.weapon as WeaponId,
            ...(typeof b.secondaryWeapon === 'string' && VALID_WEAPONS.has(b.secondaryWeapon) ? { secondaryWeapon: b.secondaryWeapon as WeaponId } : {}),
            outfit: b.outfit as OutfitId,
            ...(typeof b.aura === 'string' && VALID_AURAS.has(b.aura) ? { aura: b.aura as AuraId } : {}),
            ...(typeof b.starPower === 'string' && VALID_STAR_POWERS.has(b.starPower) ? { starPower: b.starPower as StarPowerId } : {}),
            skills: cleanSkills,
            chips: cleanChips,
            mode: (typeof b.mode === 'string' ? b.mode : 'endless') as GameModeId,
            difficulty: (b.difficulty === 'hard' || b.difficulty === 'nightmare' ? b.difficulty : 'normal') as DifficultyId,
            timeSec: num(b.timeSec, 86400),
            kills: num(b.kills),
            wave: num(b.wave, 999),
          };
        })()
      : undefined;
  const runHistory: ZombieRunHistoryItem[] = Array.isArray(r.runHistory)
    ? r.runHistory
        .filter((it): it is ZombieRunHistoryItem => Boolean(it && typeof it === 'object' && typeof (it as ZombieRunHistoryItem).at === 'string'))
        .slice(0, 20)
        .map((it) => ({
          at: it.at,
          mode: (it.mode || 'endless') as GameModeId,
          difficulty: (it.difficulty === 'hard' || it.difficulty === 'nightmare' ? it.difficulty : 'normal') as DifficultyId,
          ...(it.mapId === 'city' || it.mapId === 'subway' || it.mapId === 'harbor' ? { mapId: it.mapId } : {}),
          weapon: VALID_WEAPONS.has(it.weapon) ? it.weapon : 'rifle',
          outfit: VALID_OUTFITS.has(it.outfit) ? it.outfit : 'agent',
          timeSec: num(it.timeSec, 86400),
          kills: num(it.kills),
          wave: num(it.wave, 999),
          gold: num(it.gold),
          victory: Boolean(it.victory),
          ...(typeof it.peakDps === 'number' && it.peakDps > 0 ? { peakDps: Math.floor(it.peakDps) } : {}),
        }))
    : [];

  const chips: TacticalChip[] = Array.isArray(r.chips)
    ? r.chips
        .filter((c): c is TacticalChip => {
          if (!c || typeof c !== 'object') return false;
          const o = c as Record<string, unknown>;
          return (
            typeof o.id === 'string' &&
            typeof o.rarity === 'string' &&
            VALID_CHIP_RARITIES.has(o.rarity) &&
            typeof o.stat === 'string' &&
            VALID_CHIP_STATS.has(o.stat) &&
            typeof o.value === 'number' &&
            Number.isFinite(o.value) &&
            o.value > 0
          );
        })
        .slice(0, 60)
        .map((c) => ({
          id: c.id,
          rarity: c.rarity,
          stat: c.stat,
          value: c.value,
          ...(typeof c.perk === 'string' && VALID_CHIP_PERKS.has(c.perk) ? { perk: c.perk as ChipPerkId } : {}),
        }))
    : [];
  const validChipIds = new Set(chips.map((c) => c.id));
  const equippedChipIds = Array.isArray(r.equippedChipIds)
    ? [...new Set(r.equippedChipIds.filter((id): id is string => typeof id === 'string' && validChipIds.has(id)))].slice(0, 3)
    : [];

  const claimedAchievements = Array.isArray(r.claimedAchievements)
    ? [...new Set(r.claimedAchievements.filter((id): id is string => typeof id === 'string'))]
    : [];

  const loadoutPresets: LoadoutPreset[] = Array.isArray(r.loadoutPresets)
    ? r.loadoutPresets
        .filter((p): p is LoadoutPreset => {
          if (!p || typeof p !== 'object') return false;
          const o = p as Record<string, unknown>;
          return (
            typeof o.id === 'string' &&
            typeof o.name === 'string' &&
            typeof o.weapon === 'string' &&
            VALID_WEAPONS.has(o.weapon) &&
            typeof o.outfit === 'string' &&
            VALID_OUTFITS.has(o.outfit)
          );
        })
        .slice(0, 3)
        .map((p) => ({
          id: p.id.slice(0, 16),
          name: p.name.slice(0, 20),
          weapon: p.weapon,
          outfit: p.outfit,
          aura: typeof p.aura === 'string' && VALID_AURAS.has(p.aura) ? p.aura : 'none',
          ...(typeof p.starPower === 'string' && VALID_STAR_POWERS.has(p.starPower) ? { starPower: p.starPower } : {}),
          chipIds: Array.isArray(p.chipIds)
            ? p.chipIds.filter((cid): cid is string => typeof cid === 'string' && validChipIds.has(cid)).slice(0, 3)
            : [],
        }))
    : [];

  const unlockedStarPowers = Array.isArray(r.unlockedStarPowers)
    ? [...new Set(r.unlockedStarPowers.filter((x): x is StarPowerId => typeof x === 'string' && VALID_STAR_POWERS.has(x)))]
    : [];
  const spRaw = (r.selectedStarPowers && typeof r.selectedStarPowers === 'object' ? r.selectedStarPowers : {}) as Record<string, unknown>;
  const selectedStarPowers: Partial<Record<OutfitId, StarPowerId>> = {};
  for (const [k, v] of Object.entries(spRaw)) {
    if (VALID_OUTFITS.has(k) && typeof v === 'string' && unlockedStarPowers.includes(v as StarPowerId)) {
      selectedStarPowers[k as OutfitId] = v as StarPowerId;
    }
  }

  const todayKey = getTodayDateKey();
  let dailyBounties = generateDailyBounties(todayKey);
  if (r.dailyBounties && typeof r.dailyBounties === 'object') {
    const db = r.dailyBounties as Record<string, unknown>;
    if (db.dateKey === todayKey && Array.isArray(db.items) && db.items.length > 0) {
      const validItems: DailyBountyItem[] = db.items
        .filter((it): it is DailyBountyItem => Boolean(it && typeof it === 'object' && typeof (it as DailyBountyItem).id === 'string'))
        .map((it) => ({
          id: it.id,
          kind: it.kind,
          titleZh: it.titleZh,
          titleEn: it.titleEn,
          target: Math.max(1, num(it.target, 10000)),
          progress: num(it.progress, 100000),
          rewardGold: num(it.rewardGold, 10000),
          claimed: Boolean(it.claimed),
        }))
        .slice(0, 3);
      if (validItems.length === 3) dailyBounties = { dateKey: todayKey, items: validItems };
    }
  }

  const starsRaw = (r.stageStars && typeof r.stageStars === 'object' ? r.stageStars : {}) as Record<string, unknown>;
  const stageStars: Partial<Record<string, number>> = {};
  for (const [k, v] of Object.entries(starsRaw)) {
    const sv = Math.min(3, num(v, 3));
    if (sv > 0) stageStars[k] = sv;
  }

  const bkRaw = (r.bestiaryKills && typeof r.bestiaryKills === 'object' ? r.bestiaryKills : {}) as Record<string, unknown>;
  const bestiaryKills: Partial<Record<string, number>> = {};
  for (const [k, v] of Object.entries(bkRaw)) {
    const val = num(v);
    if (val > 0) bestiaryKills[k] = val;
  }
  const btRaw = (r.bestiaryClaimedTier && typeof r.bestiaryClaimedTier === 'object' ? r.bestiaryClaimedTier : {}) as Record<string, unknown>;
  const bestiaryClaimedTier: Partial<Record<string, number>> = {};
  for (const [k, v] of Object.entries(btRaw)) {
    const val = Math.min(3, num(v, 3));
    if (val > 0) bestiaryClaimedTier[k] = val;
  }
  const dcRaw = (r.dailyChallengeBest && typeof r.dailyChallengeBest === 'object' ? r.dailyChallengeBest : {}) as Record<string, unknown>;
  const dailyChallengeBest: Record<string, DailyChallengeRecord> = {};
  for (const [dateKey, v] of Object.entries(dcRaw)) {
    if (!v || typeof v !== 'object' || dateKey.length > 16) continue;
    const o = v as Record<string, unknown>;
    dailyChallengeBest[dateKey] = {
      score: num(o.score),
      kills: num(o.kills),
      timeSec: num(o.timeSec, 86400),
      cleared: Boolean(o.cleared),
    };
  }

  const stRaw = (r.stats && typeof r.stats === 'object' ? r.stats : {}) as Record<string, unknown>;
  const ml = (r.metaLevels && typeof r.metaLevels === 'object' ? r.metaLevels : {}) as Record<string, unknown>;
  return {
    gold: num(r.gold),
    unlockedWeapons: unlockedWeapons as WeaponId[],
    unlockedOutfits: unlockedOutfits as OutfitId[],
    selectedWeapon,
    ...(secondaryWeapon ? { secondaryWeapon } : {}),
    selectedOutfit,
    weaponLevels,
    weaponKills,
    unlockedWeaponSkins,
    selectedWeaponSkins,
    seasonXp: num(r.seasonXp),
    claimedPassLevels,
    equippedTitle,
    ...(bestBuildSnapshot ? { bestBuildSnapshot } : {}),
    runHistory,
    defenseClears: num(r.defenseClears, 100000),
    unlockedAuras: unlockedAuras as AuraId[],
    selectedAura,
    unlockedStarPowers,
    selectedStarPowers,
    dailyBounties,
    stageStars,
    chips,
    equippedChipIds,
    claimedAchievements,
    loadoutPresets,
    bestStage: Math.min(TOTAL_STAGE_FLOORS, num(r.bestStage, TOTAL_STAGE_FLOORS)),
    bestiaryKills,
    bestiaryClaimedTier,
    bossRushBestSec: num(r.bossRushBestSec, 86400),
    bossRushClears: num(r.bossRushClears, 100000),
    dailyChallengeBest,
    stats: {
      totalKills: num(stRaw.totalKills),
      bossesKilled: num(stRaw.bossesKilled),
      stagesCleared: num(stRaw.stagesCleared),
      campaignsWon: num(stRaw.campaignsWon),
      coopRevives: num(stRaw.coopRevives),
      evolutionsUnlocked: num(stRaw.evolutionsUnlocked),
      totalGoldEarned: num(stRaw.totalGoldEarned),
      weaponsMaxed: num(stRaw.weaponsMaxed),
      perfectDodges: num(stRaw.perfectDodges),
      bestCombo: num(stRaw.bestCombo),
    },
    metaLevels: {
      attack: Math.min(10, num(ml.attack, 10)),
      armor: Math.min(10, num(ml.armor, 10)),
      agility: Math.min(10, num(ml.agility, 10)),
      greed: Math.min(10, num(ml.greed, 10)),
      crit_dmg: Math.min(10, num(ml.crit_dmg, 10)),
      ult_charge: Math.min(10, num(ml.ult_charge, 10)),
      gadget_cd: Math.min(10, num(ml.gadget_cd, 10)),
      medic: Math.min(10, num(ml.medic, 10)),
    },
    bestTimeSec: num(r.bestTimeSec, 86400),
    bestKills: num(r.bestKills),
    bestWave: num(r.bestWave, 999),
  };
}

export function rollThreeSkills(
  current: Partial<Record<RunSkillId, number>>,
  banished?: ReadonlySet<RunSkillId>,
): RunSkillSpec[] {
  // 1. Check if any Super-Weapon Evolution is ready (Gadget Lv.5 + Paired Passive >= 1)
  const readyEvos = RUN_SKILLS.filter((s) => {
    if (!s.isEvolution || !s.requires) return false;
    if ((current[s.id] ?? 0) >= s.maxLevel) return false;
    const [reqGadget, reqPassive] = s.requires;
    return (current[reqGadget] ?? 0) >= RUN_SKILL_MAP[reqGadget].maxLevel && (current[reqPassive] ?? 0) >= 1;
  });

  // 2. Normal skill pool (exclude evolutions, overclocks & banished skills)
  const pool = RUN_SKILLS.filter(
    (s) => !s.isEvolution && !s.isOverclock && !banished?.has(s.id) && (current[s.id] ?? 0) < s.maxLevel,
  );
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
  // 3. Endless Overclock Breakthrough cards when normal pool is exhausted!
  if (picked.length < 3) {
    const ocPool = RUN_SKILLS.filter((s) => s.isOverclock);
    for (let i = ocPool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ocPool[i], ocPool[j]] = [ocPool[j], ocPool[i]];
    }
    for (const s of ocPool) {
      if (picked.length >= 3) break;
      if (!picked.some((p) => p.id === s.id)) picked.push(s);
    }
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
  hitIndicator: boolean;
  statusVignette: boolean;
  autoAvoid: boolean;
  autoUlt: boolean;
  showMinimap: boolean;
  bgmEnabled: boolean;
  hapticsEnabled: boolean;
  aimPriority: AimPriority;
  joystickMode: JoystickMode;
  keybinds: ZombieKeybinds;
  mobileBtnScale: number; // 0.8 .. 1.3
  mobileBtnOpacity: number; // 0.45 .. 1.0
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
    hitIndicator: prev?.hitIndicator ?? true,
    statusVignette: prev?.statusVignette ?? true,
    autoAvoid: prev?.autoAvoid ?? true,
    autoUlt: prev?.autoUlt ?? false,
    showMinimap: prev?.showMinimap ?? true,
    bgmEnabled: prev?.bgmEnabled ?? true,
    hapticsEnabled: prev?.hapticsEnabled ?? true,
    aimPriority: prev?.aimPriority ?? ('nearest' as AimPriority),
    joystickMode: prev?.joystickMode ?? ('dynamic' as JoystickMode),
    keybinds: prev?.keybinds ?? { ...DEFAULT_KEYBINDS },
    mobileBtnScale: prev?.mobileBtnScale ?? 1.0,
    mobileBtnOpacity: prev?.mobileBtnOpacity ?? 0.95,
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
        hitIndicator: typeof parsed.hitIndicator === 'boolean' ? parsed.hitIndicator : true,
        statusVignette: typeof parsed.statusVignette === 'boolean' ? parsed.statusVignette : true,
        autoAvoid: typeof parsed.autoAvoid === 'boolean' ? parsed.autoAvoid : true,
        autoUlt: typeof parsed.autoUlt === 'boolean' ? parsed.autoUlt : false,
        showMinimap: typeof parsed.showMinimap === 'boolean' ? parsed.showMinimap : true,
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
        hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
        aimPriority: parsed.aimPriority === 'nearest' || parsed.aimPriority === 'boss' || parsed.aimPriority === 'manual' ? parsed.aimPriority : 'nearest',
        joystickMode: parsed.joystickMode === 'fixed' ? 'fixed' : 'dynamic',
        keybinds: {
          dash: typeof parsed.keybinds?.dash === 'string' ? parsed.keybinds.dash : DEFAULT_KEYBINDS.dash,
          ult: typeof parsed.keybinds?.ult === 'string' ? parsed.keybinds.ult : DEFAULT_KEYBINDS.ult,
          swap: typeof parsed.keybinds?.swap === 'string' ? parsed.keybinds.swap : DEFAULT_KEYBINDS.swap,
          shop: typeof parsed.keybinds?.shop === 'string' ? parsed.keybinds.shop : DEFAULT_KEYBINDS.shop,
        },
        mobileBtnScale: typeof parsed.mobileBtnScale === 'number' && parsed.mobileBtnScale >= 0.75 && parsed.mobileBtnScale <= 1.35 ? parsed.mobileBtnScale : 1.0,
        mobileBtnOpacity: typeof parsed.mobileBtnOpacity === 'number' && parsed.mobileBtnOpacity >= 0.4 && parsed.mobileBtnOpacity <= 1.0 ? parsed.mobileBtnOpacity : 0.95,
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
        hitIndicator: true,
        statusVignette: true,
        autoAvoid: true,
        autoUlt: false,
        showMinimap: true,
        bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
        hapticsEnabled: true,
        aimPriority: 'nearest',
        joystickMode: 'dynamic',
        keybinds: { ...DEFAULT_KEYBINDS },
        mobileBtnScale: 1.0,
        mobileBtnOpacity: 0.95,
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
