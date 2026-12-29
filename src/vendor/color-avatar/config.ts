export const Gender = {
  Male: 'male',
  Female: 'female',
  NotSet: 'notSet',
} as const;
export type GenderValue = (typeof Gender)[keyof typeof Gender];

export const WidgetType = {
  Face: 'face',
  Tops: 'tops',
  Ear: 'ear',
  Earrings: 'earrings',
  Eyebrows: 'eyebrows',
  Eyes: 'eyes',
  Nose: 'nose',
  Glasses: 'glasses',
  Mouth: 'mouth',
  Beard: 'beard',
  Clothes: 'clothes',
} as const;
export type WidgetTypeValue = (typeof WidgetType)[keyof typeof WidgetType];

export const WrapperShape = {
  Circle: 'circle',
  Square: 'square',
  Squircle: 'squircle',
} as const;
export type WrapperShapeValue = (typeof WrapperShape)[keyof typeof WrapperShape];

export const NONE = 'none';

export type WidgetLayer = {
  shape: string;
  zIndex?: number;
  fillColor?: string;
  strokeColor?: string;
};

export type AvatarOption = {
  gender?: GenderValue;
  wrapperShape?: WrapperShapeValue;
  background: {
    color: string;
    borderColor: string;
  };
  widgets: Partial<Record<WidgetTypeValue, WidgetLayer>>;
};

export const AVATAR_LAYER: Record<WidgetTypeValue, { zIndex: number }> = {
  face: { zIndex: 10 },
  eyes: { zIndex: 50 },
  nose: { zIndex: 60 },
  eyebrows: { zIndex: 70 },
  tops: { zIndex: 80 },
  glasses: { zIndex: 90 },
  mouth: { zIndex: 100 },
  ear: { zIndex: 102 },
  earrings: { zIndex: 103 },
  beard: { zIndex: 105 },
  clothes: { zIndex: 110 },
};

export const SETTINGS = {
  gender: [Gender.Male, Gender.Female] as GenderValue[],
  wrapperShape: [WrapperShape.Circle, WrapperShape.Square, WrapperShape.Squircle] as WrapperShapeValue[],
  faceShape: ['base'],
  topsShape: ['fonze', 'funny', 'clean', 'punk', 'danny', 'wave', 'turban', 'pixie', 'beanie'],
  earShape: ['attached', 'detached'],
  earringsShape: ['hoop', 'stud', 'none'],
  eyebrowsShape: ['up', 'down', 'eyelashesup', 'eyelashesdown'],
  eyesShape: ['ellipse', 'smiling', 'eyeshadow', 'round'],
  noseShape: ['curve', 'round', 'pointed'],
  glassesShape: ['round', 'square', 'none'],
  mouthShape: ['frown', 'laughing', 'nervous', 'pucker', 'sad', 'smile', 'smirk', 'surprised'],
  beardShape: ['scruff', 'none'],
  clothesShape: ['crew', 'collared', 'open'],
  commonColors: [
    '#6BD9E9',
    '#FC909F',
    '#F4D150',
    '#E0DDFF',
    '#D2EFF3',
    '#FFEDEF',
    '#FFEBA4',
    '#506AF4',
    '#F48150',
    '#48A99A',
    '#C09FFF',
    '#FD6F5D',
  ],
  skinColors: ['#F8D9CE', '#F9C9B6', '#DEB3A3', '#C89583', '#9C6458'],
  backgroundColor: [
    '#6BD9E9',
    '#FC909F',
    '#F4D150',
    '#E0DDFF',
    '#D2EFF3',
    '#FFEDEF',
    '#FFEBA4',
    '#506AF4',
    '#F48150',
    '#48A99A',
    '#C09FFF',
    '#FD6F5D',
    'linear-gradient(45deg, #E3648C, #D97567)',
    'linear-gradient(62deg, #8EC5FC, #E0C3FC)',
    'linear-gradient(90deg, #ffecd2, #fcb69f)',
    'linear-gradient(120deg, #a1c4fd, #c2e9fb)',
    'linear-gradient(-135deg, #fccb90, #d57eeb)',
    '#FFFFFF',
  ],
} as const;

export const SHAPE_LIST_BY_TYPE: Record<WidgetTypeValue, readonly string[]> = {
  face: SETTINGS.faceShape,
  tops: SETTINGS.topsShape,
  ear: SETTINGS.earShape,
  earrings: SETTINGS.earringsShape,
  eyebrows: SETTINGS.eyebrowsShape,
  eyes: SETTINGS.eyesShape,
  nose: SETTINGS.noseShape,
  glasses: SETTINGS.glassesShape,
  mouth: SETTINGS.mouthShape,
  beard: SETTINGS.beardShape,
  clothes: SETTINGS.clothesShape,
};

export const SHAPE_LABELS: Record<string, { zh: string; en: string }> = {
  none: { zh: '无', en: 'None' },
  base: { zh: '默认', en: 'Base' },
  fonze: { zh: '短发', en: 'Fonze' },
  funny: { zh: '卷毛', en: 'Curly' },
  clean: { zh: '光头', en: 'Clean' },
  punk: { zh: '朋克', en: 'Punk' },
  danny: { zh: '中分', en: 'Parted' },
  wave: { zh: '波浪', en: 'Wave' },
  turban: { zh: '头巾', en: 'Turban' },
  pixie: { zh: '精灵短发', en: 'Pixie' },
  beanie: { zh: '毛线帽', en: 'Beanie' },
  attached: { zh: '贴耳', en: 'Attached' },
  detached: { zh: '招风耳', en: 'Detached' },
  hoop: { zh: '圆环', en: 'Hoop' },
  stud: { zh: '耳钉', en: 'Stud' },
  up: { zh: '上挑', en: 'Up' },
  down: { zh: '下垂', en: 'Down' },
  eyelashesup: { zh: '上睫毛', en: 'Lashes Up' },
  eyelashesdown: { zh: '下睫毛', en: 'Lashes Down' },
  ellipse: { zh: '椭圆', en: 'Ellipse' },
  smiling: { zh: '笑眼', en: 'Smiling' },
  eyeshadow: { zh: '眼影', en: 'Shadow' },
  round: { zh: '圆形', en: 'Round' },
  curve: { zh: '曲线', en: 'Curve' },
  pointed: { zh: '尖鼻', en: 'Pointed' },
  frown: { zh: '皱眉', en: 'Frown' },
  laughing: { zh: '大笑', en: 'Laughing' },
  nervous: { zh: '紧张', en: 'Nervous' },
  pucker: { zh: '嘟嘴', en: 'Pucker' },
  sad: { zh: '难过', en: 'Sad' },
  smile: { zh: '微笑', en: 'Smile' },
  smirk: { zh: '坏笑', en: 'Smirk' },
  surprised: { zh: '惊讶', en: 'Surprised' },
  scruff: { zh: '胡茬', en: 'Scruff' },
  crew: { zh: '圆领', en: 'Crew' },
  collared: { zh: '衬衫', en: 'Collared' },
  open: { zh: '开领', en: 'Open' },
  square: { zh: '方框', en: 'Square' },
};

export const WIDGET_LOADERS: Record<WidgetTypeValue, Record<string, () => Promise<{ default: string }>>> = {
  face: {
    base: () => import('./assets/widgets/face/base.svg?raw'),
  },
  ear: {
    attached: () => import('./assets/widgets/ear/attached.svg?raw'),
    detached: () => import('./assets/widgets/ear/detached.svg?raw'),
  },
  eyes: {
    ellipse: () => import('./assets/widgets/eyes/ellipse.svg?raw'),
    eyeshadow: () => import('./assets/widgets/eyes/eyeshadow.svg?raw'),
    round: () => import('./assets/widgets/eyes/round.svg?raw'),
    smiling: () => import('./assets/widgets/eyes/smiling.svg?raw'),
  },
  beard: {
    scruff: () => import('./assets/widgets/beard/scruff.svg?raw'),
  },
  clothes: {
    collared: () => import('./assets/widgets/clothes/collared.svg?raw'),
    crew: () => import('./assets/widgets/clothes/crew.svg?raw'),
    open: () => import('./assets/widgets/clothes/open.svg?raw'),
  },
  earrings: {
    hoop: () => import('./assets/widgets/earrings/hoop.svg?raw'),
    stud: () => import('./assets/widgets/earrings/stud.svg?raw'),
  },
  eyebrows: {
    down: () => import('./assets/widgets/eyebrows/down.svg?raw'),
    eyelashesdown: () => import('./assets/widgets/eyebrows/eyelashesdown.svg?raw'),
    eyelashesup: () => import('./assets/widgets/eyebrows/eyelashesup.svg?raw'),
    up: () => import('./assets/widgets/eyebrows/up.svg?raw'),
  },
  glasses: {
    round: () => import('./assets/widgets/glasses/round.svg?raw'),
    square: () => import('./assets/widgets/glasses/square.svg?raw'),
  },
  mouth: {
    frown: () => import('./assets/widgets/mouth/frown.svg?raw'),
    laughing: () => import('./assets/widgets/mouth/laughing.svg?raw'),
    nervous: () => import('./assets/widgets/mouth/nervous.svg?raw'),
    pucker: () => import('./assets/widgets/mouth/pucker.svg?raw'),
    sad: () => import('./assets/widgets/mouth/sad.svg?raw'),
    smile: () => import('./assets/widgets/mouth/smile.svg?raw'),
    smirk: () => import('./assets/widgets/mouth/smirk.svg?raw'),
    surprised: () => import('./assets/widgets/mouth/surprised.svg?raw'),
  },
  nose: {
    curve: () => import('./assets/widgets/nose/curve.svg?raw'),
    pointed: () => import('./assets/widgets/nose/pointed.svg?raw'),
    round: () => import('./assets/widgets/nose/round.svg?raw'),
  },
  tops: {
    beanie: () => import('./assets/widgets/tops/beanie.svg?raw'),
    clean: () => import('./assets/widgets/tops/clean.svg?raw'),
    danny: () => import('./assets/widgets/tops/danny.svg?raw'),
    fonze: () => import('./assets/widgets/tops/fonze.svg?raw'),
    funny: () => import('./assets/widgets/tops/funny.svg?raw'),
    pixie: () => import('./assets/widgets/tops/pixie.svg?raw'),
    punk: () => import('./assets/widgets/tops/punk.svg?raw'),
    turban: () => import('./assets/widgets/tops/turban.svg?raw'),
    wave: () => import('./assets/widgets/tops/wave.svg?raw'),
  },
};

function seededRng(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom<T>(
  arr: readonly T[],
  rand: () => number,
  options: { avoid?: unknown[]; usually?: T[] } = {},
): T {
  const avoid = (options.avoid ?? []).filter(Boolean);
  const filtered = arr.filter((item) => !avoid.includes(item));
  const weighted = (options.usually ?? []).reduce<T[]>(
    (acc, item) => acc.concat(Array(10).fill(item) as T[]),
    [],
  );
  const pool = [...filtered, ...weighted];
  return pool[Math.floor(rand() * Math.max(1, pool.length))] ?? arr[0];
}

export function getRandomAvatarOption(
  preset: { gender?: GenderValue; wrapperShape?: WrapperShapeValue; seed?: string } = {},
  previous?: AvatarOption,
): AvatarOption {
  const rand = preset.seed ? seededRng(preset.seed) : Math.random;
  const gender =
    preset.gender === Gender.Male || preset.gender === Gender.Female
      ? preset.gender
      : pickFrom(SETTINGS.gender, rand);

  const femaleTops = ['danny', 'wave', 'pixie'];
  const topList =
    gender === Gender.Male
      ? SETTINGS.topsShape.filter((s) => !femaleTops.includes(s))
      : femaleTops;

  const beardShape =
    gender === Gender.Male
      ? pickFrom(['scruff', NONE], rand, { usually: [NONE] })
      : NONE;
  const hairShape = pickFrom(topList, rand, { avoid: [previous?.widgets.tops?.shape] });
  const hairColor = pickFrom(SETTINGS.commonColors, rand);
  const bgColor = pickFrom(SETTINGS.backgroundColor, rand, {
    avoid: [previous?.background.color, hairColor, '#FFFFFF'],
  });

  return {
    gender,
    wrapperShape: preset.wrapperShape ?? WrapperShape.Squircle,
    background: {
      color: bgColor,
      borderColor: 'transparent',
    },
    widgets: {
      face: {
        shape: 'base',
        fillColor: pickFrom(SETTINGS.skinColors, rand),
      },
      tops: {
        shape: hairShape,
        fillColor: hairColor,
      },
      ear: {
        shape: pickFrom(SETTINGS.earShape, rand, { avoid: [previous?.widgets.ear?.shape] }),
      },
      earrings: {
        shape: pickFrom(SETTINGS.earringsShape, rand, { usually: [NONE] }),
      },
      eyebrows: {
        shape: pickFrom(SETTINGS.eyebrowsShape, rand, { avoid: [previous?.widgets.eyebrows?.shape] }),
      },
      eyes: {
        shape: pickFrom(SETTINGS.eyesShape, rand, { avoid: [previous?.widgets.eyes?.shape] }),
      },
      nose: {
        shape: pickFrom(SETTINGS.noseShape, rand, { avoid: [previous?.widgets.nose?.shape] }),
      },
      glasses: {
        shape: pickFrom(SETTINGS.glassesShape, rand, { usually: [NONE] }),
      },
      mouth: {
        shape: pickFrom(SETTINGS.mouthShape, rand, { avoid: [previous?.widgets.mouth?.shape] }),
      },
      beard: {
        shape: beardShape,
        ...(beardShape === 'scruff' ? { zIndex: AVATAR_LAYER.mouth.zIndex - 1 } : undefined),
      },
      clothes: {
        shape: pickFrom(SETTINGS.clothesShape, rand, { avoid: [previous?.widgets.clothes?.shape] }),
        fillColor: pickFrom(SETTINGS.commonColors, rand, { avoid: [bgColor] }),
      },
    },
  };
}

export function parseAvatarConfig(raw: string | undefined | null, fallbackSeed = 'user'): AvatarOption {
  if (raw && raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Partial<AvatarOption>;
      if (parsed && typeof parsed === 'object' && parsed.widgets && parsed.background) {
        return {
          gender: parsed.gender,
          wrapperShape: parsed.wrapperShape ?? WrapperShape.Squircle,
          background: {
            color: parsed.background.color || '#D2EFF3',
            borderColor: parsed.background.borderColor || 'transparent',
          },
          widgets: parsed.widgets,
        };
      }
    } catch {
      // fall through to deterministic default
    }
  }
  return getRandomAvatarOption({ seed: fallbackSeed, wrapperShape: WrapperShape.Squircle });
}
