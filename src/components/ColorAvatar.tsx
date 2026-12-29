import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';

import {
  AVATAR_LAYER,
  NONE,
  parseAvatarConfig,
  WIDGET_LOADERS,
  WidgetType,
  WrapperShape,
  type AvatarOption,
  type WidgetLayer,
  type WidgetTypeValue,
} from '../vendor/color-avatar/config';

const rawSvgCache = new Map<string, string>();

async function loadWidgetRaw(type: WidgetTypeValue, shape: string): Promise<string> {
  if (!shape || shape === NONE) return '';
  const key = `${type}:${shape}`;
  const cached = rawSvgCache.get(key);
  if (cached !== undefined) return cached;
  const loader = WIDGET_LOADERS[type]?.[shape];
  if (!loader) return '';
  const mod = await loader();
  rawSvgCache.set(key, mod.default);
  return mod.default;
}

function shapeRadius(shape?: string): string {
  if (shape === WrapperShape.Circle) return '50%';
  if (shape === WrapperShape.Square) return '0';
  return '20%';
}

export function ColorAvatar({
  option,
  size = 40,
  circle = false,
}: {
  option: AvatarOption;
  size?: number;
  circle?: boolean;
}) {
  const [svgMarkup, setSvgMarkup] = useState('');
  const optionKey = useMemo(() => JSON.stringify(option), [option]);

  useEffect(() => {
    let active = true;
    const parsed = JSON.parse(optionKey) as AvatarOption;
    const entries = (Object.entries(parsed.widgets) as [WidgetTypeValue, WidgetLayer | undefined][])
      .filter((entry): entry is [WidgetTypeValue, WidgetLayer] => Boolean(entry[1]))
      .sort(([typeA, a], [typeB, b]) => {
        const za = a.zIndex ?? AVATAR_LAYER[typeA]?.zIndex ?? 0;
        const zb = b.zIndex ?? AVATAR_LAYER[typeB]?.zIndex ?? 0;
        return za - zb;
      });

    void Promise.all(entries.map(([type, layer]) => loadWidgetRaw(type, layer.shape))).then(
      (raws) => {
        if (!active) return;
        let skinColor: string | undefined;
        const groups = raws.map((svgRaw, i) => {
          const [widgetType, widget] = entries[i];
          let fill = widget.fillColor;
          if (widgetType === WidgetType.Face) skinColor = fill;
          if (skinColor && widgetType === WidgetType.Ear) fill = skinColor;

          const start = svgRaw.indexOf('<svg');
          const end = svgRaw.indexOf('>', start);
          const inner =
            start >= 0 && end >= 0
              ? svgRaw
                  .slice(end + 1)
                  .replace('</svg>', '')
                  .replaceAll('$fillColor', fill || 'transparent')
              : '';
          return `<g id="color-avatar-${widgetType}">${inner}</g>`;
        });

        setSvgMarkup(
          `<svg width="${size}" height="${size}" viewBox="0 0 400 400" preserveAspectRatio="xMidYMax meet" fill="none" xmlns="http://www.w3.org/2000/svg"><g transform="translate(100, 48)">${groups.join('')}</g></svg>`,
        );
      },
    );

    return () => {
      active = false;
    };
  }, [optionKey, size]);

  const radius = circle ? '50%' : shapeRadius(option.wrapperShape);
  const bg = option.background.color || '#D2EFF3';

  return (
    <Box
      aria-hidden="true"
      sx={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: radius,
        overflow: 'hidden',
        flexShrink: 0,
        background: bg,
        boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.06)',
        '& svg': {
          display: 'block',
          width: '100%',
          height: '100%',
        },
      }}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}

export function UserGeneratedAvatar({
  username,
  avatarConfig,
  size = 36,
  circle = true,
}: {
  username: string;
  avatarConfig?: string | null;
  size?: number;
  circle?: boolean;
}) {
  const option = useMemo(
    () => parseAvatarConfig(avatarConfig, username || 'guest'),
    [avatarConfig, username],
  );
  return <ColorAvatar option={option} size={size} circle={circle} />;
}
