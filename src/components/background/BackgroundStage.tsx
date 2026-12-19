import { lazy, Suspense } from 'react';

import { useAppearanceStore } from '../../store/appearance';

const WeatherSkyBg = lazy(() => import('./WeatherSkyBg'));
const ConstellationBg = lazy(() => import('./ConstellationBg'));
const DotGridBg = lazy(() => import('./DotGridBg'));
const AuroraBg = lazy(() => import('./AuroraBg'));
const FirefliesBg = lazy(() => import('./FirefliesBg'));

export function BackgroundStage() {
  const background = useAppearanceStore((state) => state.background);
  const cursorGlow = useAppearanceStore((state) => state.cursorGlow);
  const reducedMotion = useAppearanceStore((state) => state.reducedMotion);

  if (background === 'none') return null;

  return (
    <Suspense fallback={null}>
      {background === 'weather' ? (
        <WeatherSkyBg cursorGlow={cursorGlow} reducedMotion={reducedMotion} />
      ) : null}
      {background === 'constellation' ? (
        <ConstellationBg cursorGlow={cursorGlow} reducedMotion={reducedMotion} />
      ) : null}
      {background === 'dots' ? (
        <DotGridBg cursorGlow={cursorGlow} reducedMotion={reducedMotion} />
      ) : null}
      {background === 'aurora' ? (
        <AuroraBg cursorGlow={cursorGlow} reducedMotion={reducedMotion} />
      ) : null}
      {background === 'fireflies' ? (
        <FirefliesBg cursorGlow={cursorGlow} reducedMotion={reducedMotion} />
      ) : null}
    </Suspense>
  );
}
