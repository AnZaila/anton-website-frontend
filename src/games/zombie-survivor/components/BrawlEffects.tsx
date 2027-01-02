import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import {
  CHIP_DRAW5_COST,
  CHIP_DRAW_COST,
  CHIP_PERK_META,
  CHIP_RARITY_META,
  CHIP_STAT_META,
  type ChipRarity,
  type TacticalChip,
} from '../data/config';
import { playGachaCharge, playGachaReveal } from '../engine/AudioSynth';

// ============================================================================
// BRAWL STARS MOBILE GAME DESIGN TOKENS (Chunky Outlines, Beveled 3D Lips, Gloss)
// ============================================================================
export const BRAWL_INK = '#0B1221';
export const BRAWL_PANEL_BG = 'linear-gradient(180deg, #1E3A8A 0%, #172554 55%, #0F172A 100%)';
export const BRAWL_SURFACE_BG = 'linear-gradient(180deg, #1E2D52 0%, #131D38 100%)';
export const BRAWL_HUD_BG = 'rgba(13, 24, 52, 0.88)';
export const BRAWL_YELLOW = '#FFD028';
export const BRAWL_YELLOW_LIP = '#B45309';
export const BRAWL_CYAN = '#22D3EE';
export const BRAWL_CYAN_LIP = '#0E7490';
export const BRAWL_MAGENTA = '#F43F5E';
export const BRAWL_MAGENTA_LIP = '#9F1239';
export const BRAWL_GREEN = '#22C55E';
export const BRAWL_GREEN_LIP = '#15803D';

export const BRAWL_TEXT_OUTLINE =
  '0 2px 0 #0B1221, -1.5px -1.5px 0 #0B1221, 1.5px -1.5px 0 #0B1221, -1.5px 1.5px 0 #0B1221, 1.5px 1.5px 0 #0B1221';
export const BRAWL_TEXT_OUTLINE_SM =
  '0 1.5px 0 #0B1221, -1px -1px 0 #0B1221, 1px -1px 0 #0B1221, -1px 1px 0 #0B1221, 1px 1px 0 #0B1221';

export function brawlBtnSx(
  topColor: string,
  botColor: string,
  lipColor: string,
  textColor = '#FFFFFF',
  skew = 0,
) {
  return {
    background: `linear-gradient(180deg, ${topColor} 0%, ${botColor} 100%)`,
    color: textColor,
    fontWeight: 900,
    border: `2.5px solid ${BRAWL_INK}`,
    borderRadius: 1.5,
    boxShadow: `inset 0 3px 0 rgba(255,255,255,0.36), 0 4px 0 ${lipColor}, 0 6px 14px rgba(0,0,0,0.45)`,
    textShadow: textColor === BRAWL_INK ? '0 1px 0 rgba(255,255,255,0.45)' : BRAWL_TEXT_OUTLINE_SM,
    transform: skew ? `skewX(${skew}deg)` : undefined,
    transition: 'transform 0.08s ease, box-shadow 0.08s ease, filter 0.12s ease',
    '&:hover': {
      filter: 'brightness(1.08)',
      background: `linear-gradient(180deg, ${topColor} 0%, ${botColor} 100%)`,
    },
    '&:active': {
      transform: skew ? `skewX(${skew}deg) translateY(3px) scale(0.97)` : 'translateY(3px) scale(0.97)',
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.22), 0 1px 0 ${lipColor}, 0 2px 6px rgba(0,0,0,0.45)`,
    },
    '&.Mui-disabled': {
      background: 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
      color: '#64748B',
      textShadow: 'none',
      boxShadow: `inset 0 2px 0 rgba(255,255,255,0.08), 0 3px 0 #0F172A`,
      borderColor: '#0F172A',
    },
  };
}

export type BrawlCelebrationEvent = {
  id: number;
  title: string;
  subtitle?: string;
  color: string;
  major?: boolean;
};

export type GachaRevealState = {
  id: number;
  mode: 'draw1' | 'draw5' | 'synth';
  chips: TacticalChip[];
  topRarity: ChipRarity;
};

// Precomputed radial confetti vectors (deterministic, zero runtime alloc jitter)
const BURST_PARTICLES = Array.from({ length: 26 }, (_, i) => {
  const angle = (i / 26) * Math.PI * 2 + (i % 3) * 0.08;
  const dist = 78 + (i % 5) * 32;
  const size = 6 + (i % 4) * 3;
  const isStar = i % 2 === 0;
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist),
    rot: (i * 47) % 360,
    size,
    isStar,
    delay: (i % 4) * 0.025,
  };
});

/**
 * Non-blocking Brawl Stars–style Celebration Banner + Radial Starburst & Confetti Shower!
 * Fires on Weapon Star-Up, Unlock, Talent Upgrade, Achievement Claim, Skill Evo, Stage Clear!
 */
export function BrawlCelebrationOverlay({ event }: { event: BrawlCelebrationEvent | null }) {
  if (!event) return null;
  const major = Boolean(event.major);

  return (
    <Box
      key={event.id}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 45,
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {/* Screen-wide radial celebratory flash */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 50% 48%, ${event.color}44 0%, transparent 62%)`,
          animation: 'brawlFlashFade 0.85s ease-out forwards',
          '@keyframes brawlFlashFade': {
            '0%': { opacity: 0.95, transform: 'scale(0.85)' },
            '100%': { opacity: 0, transform: 'scale(1.25)' },
          },
        }}
      />

      {/* Rotating Sunburst Rays (for major unlocks / Lv.5 Masterwork / Evolutions / Claims) */}
      {major ? (
        <Box
          sx={{
            position: 'absolute',
            width: 440,
            height: 440,
            borderRadius: '50%',
            background: `repeating-conic-gradient(from 0deg, ${event.color}38 0deg 14deg, transparent 14deg 28deg)`,
            maskImage: 'radial-gradient(circle, rgba(0,0,0,0.95) 0%, transparent 70%)',
            WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,0.95) 0%, transparent 70%)',
            animation: 'brawlSunSpin 1.65s ease-out forwards',
            '@keyframes brawlSunSpin': {
              '0%': { opacity: 0, transform: 'scale(0.3) rotate(0deg)' },
              '20%': { opacity: 1, transform: 'scale(1.05) rotate(25deg)' },
              '80%': { opacity: 0.85, transform: 'scale(1.0) rotate(70deg)' },
              '100%': { opacity: 0, transform: 'scale(1.15) rotate(95deg)' },
            },
          }}
        />
      ) : null}

      {/* Expanding Shockwave Ring */}
      <Box
        sx={{
          position: 'absolute',
          width: major ? 260 : 180,
          height: major ? 260 : 180,
          borderRadius: '50%',
          border: `5px solid ${event.color}`,
          boxShadow: `0 0 24px ${event.color}`,
          animation: 'brawlRingPop 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          '@keyframes brawlRingPop': {
            '0%': { opacity: 1, transform: 'scale(0.25)' },
            '100%': { opacity: 0, transform: 'scale(1.65)' },
          },
        }}
      />

      {/* Exploding Star & Confetti Sparks */}
      {BURST_PARTICLES.slice(0, major ? 26 : 16).map((p, idx) => (
        <Box
          key={idx}
          sx={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            bgcolor: idx % 3 === 0 ? '#FFFFFF' : idx % 3 === 1 ? event.color : '#FFD028',
            borderRadius: p.isStar ? '2px' : '50%',
            border: '1.5px solid #0B1221',
            boxShadow: `0 0 8px ${event.color}`,
            '--dx': `${p.dx * (major ? 1.25 : 0.85)}px`,
            '--dy': `${p.dy * (major ? 1.25 : 0.85)}px`,
            '--rot': `${p.rot}deg`,
            animation: `brawlParticleFly 0.85s cubic-bezier(0.16, 1, 0.3, 1) ${p.delay}s forwards`,
            '@keyframes brawlParticleFly': {
              '0%': { opacity: 1, transform: 'translate(0, 0) scale(0.4) rotate(0deg)' },
              '70%': { opacity: 1 },
              '100%': { opacity: 0, transform: 'translate(var(--dx), var(--dy)) scale(1.1) rotate(var(--rot))' },
            },
          }}
        />
      ))}

      {/* Bouncy Skewed Comic Banner */}
      <Box
        sx={{
          position: 'relative',
          px: major ? 3.2 : 2.4,
          py: major ? 1.2 : 0.85,
          borderRadius: 2,
          background: `linear-gradient(180deg, #1E3A8A 0%, #0F172A 100%)`,
          border: `3px solid ${BRAWL_INK}`,
          boxShadow: `inset 0 3px 0 rgba(255,255,255,0.28), 0 6px 0 ${BRAWL_INK}, 0 0 28px ${event.color}99`,
          textAlign: 'center',
          animation: 'brawlBannerPop 1.45s cubic-bezier(0.22, 1, 0.36, 1) forwards',
          '@keyframes brawlBannerPop': {
            '0%': { opacity: 0, transform: 'skewX(-10deg) scale(0.35) translateY(24px)' },
            '18%': { opacity: 1, transform: 'skewX(-10deg) scale(1.12) translateY(-6px)' },
            '30%': { opacity: 1, transform: 'skewX(-10deg) scale(1.0) translateY(0)' },
            '80%': { opacity: 1, transform: 'skewX(-10deg) scale(1.0) translateY(-4px)' },
            '100%': { opacity: 0, transform: 'skewX(-10deg) scale(0.92) translateY(-28px)' },
          },
        }}
      >
        <Typography
          sx={{
            fontWeight: 900,
            fontSize: major ? { xs: '1.15rem', sm: '1.45rem' } : { xs: '0.96rem', sm: '1.15rem' },
            color: event.color,
            letterSpacing: '0.04em',
            textShadow: BRAWL_TEXT_OUTLINE,
            lineHeight: 1.15,
          }}
        >
          ★ {event.title} ★
        </Typography>
        {event.subtitle ? (
          <Typography
            sx={{
              fontWeight: 800,
              fontSize: { xs: '0.72rem', sm: '0.82rem' },
              color: '#F8FAFC',
              textShadow: BRAWL_TEXT_OUTLINE_SM,
              mt: 0.25,
            }}
          >
            {event.subtitle}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}

/**
 * Brawl Stars Starr-Drop / Mega-Box Interactive Chip Gacha & 3-to-1 Synthesis Reveal Modal!
 * Stage 1: Shaking glowing Star Core (tap to speed up or auto-bursts in 0.55s!)
 * Stage 2: Explosive Sunburst Rays + Confetti + Glossy Rarity Chip Cards + Quick Redraw!
 */
export function BrawlGachaRevealModal({
  state,
  isEn,
  gold,
  onClose,
  onRedraw,
}: {
  state: GachaRevealState | null;
  isEn: boolean;
  gold: number;
  onClose: () => void;
  onRedraw: (count: 1 | 5) => void;
}) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!state) return;
    setRevealed(false);
    playGachaCharge();
    const timer = window.setTimeout(() => {
      setRevealed(true);
      playGachaReveal(state.topRarity);
    }, 540);
    return () => window.clearTimeout(timer);
  }, [state]);

  if (!state) return null;
  const topMeta = CHIP_RARITY_META[state.topRarity];

  const forceRevealNow = () => {
    if (!revealed) {
      setRevealed(true);
      playGachaReveal(state.topRarity);
    }
  };

  return (
    <Box
      onPointerDown={(e) => e.stopPropagation()}
      onClick={revealed ? onClose : forceRevealNow}
      sx={{
        position: 'absolute',
        inset: 0,
        zIndex: 42,
        pointerEvents: 'auto',
        bgcolor: 'rgba(6, 11, 24, 0.86)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        overflow: 'hidden',
      }}
    >
      {/* Dramatic Rotating Sunburst Backdrop */}
      <Box
        sx={{
          position: 'absolute',
          width: 680,
          height: 680,
          borderRadius: '50%',
          background: `repeating-conic-gradient(from 0deg, ${revealed ? topMeta.color : '#FFD028'}2E 0deg 12deg, transparent 12deg 24deg)`,
          maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, transparent 68%)',
          WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, transparent 68%)',
          animation: 'brawlGachaRays 9s linear infinite',
          '@keyframes brawlGachaRays': {
            '0%': { transform: 'rotate(0deg)' },
            '100%': { transform: 'rotate(360deg)' },
          },
          pointerEvents: 'none',
        }}
      />

      {!revealed ? (
        /* STAGE 1: Shaking, charging Starr-Drop Core! */
        <Stack spacing={2} sx={{ position: 'relative', alignItems: 'center', cursor: 'pointer' }}>
          <Box
            sx={{
              width: 124,
              height: 124,
              borderRadius: '28px',
              background: `radial-gradient(circle at 35% 30%, #FFFBEB 0%, ${topMeta.color} 45%, #1E3A8A 100%)`,
              border: `4px solid ${BRAWL_INK}`,
              boxShadow: `0 0 42px ${topMeta.color}, 0 8px 0 ${BRAWL_INK}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'brawlCoreShake 0.45s ease-in-out infinite',
              '@keyframes brawlCoreShake': {
                '0%': { transform: 'scale(0.95) rotate(-8deg)' },
                '25%': { transform: 'scale(1.12) rotate(9deg)' },
                '50%': { transform: 'scale(0.94) rotate(-9deg)' },
                '75%': { transform: 'scale(1.18) rotate(7deg)' },
                '100%': { transform: 'scale(0.95) rotate(-8deg)' },
              },
            }}
          >
            <Typography sx={{ fontSize: '3.2rem', fontWeight: 900, color: '#FFFFFF', textShadow: BRAWL_TEXT_OUTLINE }}>
              ★
            </Typography>
          </Box>
          <Typography
            sx={{
              fontWeight: 900,
              fontSize: '1.15rem',
              color: '#FFD028',
              textShadow: BRAWL_TEXT_OUTLINE,
              letterSpacing: '0.06em',
            }}
          >
            {state.mode === 'synth'
              ? isEn ? 'SYNTHESIZING CORE...' : '三合一高能聚合中...'
              : isEn ? 'OPENING CHIP DROP...' : '开启战术芯片盲盒...'}
          </Typography>
        </Stack>
      ) : (
        /* STAGE 2: Explosive Burst Reveal! */
        <Stack
          spacing={2}
          onClick={(e) => e.stopPropagation()}
          sx={{ position: 'relative', alignItems: 'center', width: '100%', maxWidth: 620 }}
        >
          {/* Confetti explosion on reveal */}
          {BURST_PARTICLES.map((p, idx) => (
            <Box
              key={idx}
              sx={{
                position: 'absolute',
                top: '45%',
                left: '50%',
                width: p.size + 1,
                height: p.size + 1,
                bgcolor: idx % 3 === 0 ? '#FFFFFF' : idx % 3 === 1 ? topMeta.color : '#FFD028',
                borderRadius: p.isStar ? '2px' : '50%',
                border: '1.5px solid #0B1221',
                pointerEvents: 'none',
                '--dx': `${p.dx * 1.65}px`,
                '--dy': `${p.dy * 1.45}px`,
                '--rot': `${p.rot}deg`,
                animation: `brawlGachaConfetti 0.95s cubic-bezier(0.16, 1, 0.3, 1) ${p.delay}s forwards`,
                '@keyframes brawlGachaConfetti': {
                  '0%': { opacity: 1, transform: 'translate(0, 0) scale(0.3) rotate(0deg)' },
                  '70%': { opacity: 1 },
                  '100%': { opacity: 0, transform: 'translate(var(--dx), var(--dy)) scale(1.1) rotate(var(--rot))' },
                },
              }}
            />
          ))}

          {/* Top Rarity Banner */}
          <Box
            sx={{
              px: 3,
              py: 0.75,
              borderRadius: 2,
              background: `linear-gradient(180deg, ${topMeta.color} 0%, #1E293B 140%)`,
              border: `3px solid ${BRAWL_INK}`,
              boxShadow: `0 5px 0 ${BRAWL_INK}, 0 0 28px ${topMeta.color}`,
              transform: 'skewX(-10deg)',
              animation: 'brawlTitleSlam 0.38s cubic-bezier(0.22, 1, 0.36, 1)',
              '@keyframes brawlTitleSlam': {
                '0%': { transform: 'skewX(-10deg) scale(2.0)', opacity: 0 },
                '100%': { transform: 'skewX(-10deg) scale(1)', opacity: 1 },
              },
            }}
          >
            <Typography
              sx={{
                transform: 'skewX(10deg)',
                fontWeight: 900,
                fontSize: { xs: '1.1rem', sm: '1.4rem' },
                color: '#FFFFFF',
                textShadow: BRAWL_TEXT_OUTLINE,
              }}
            >
              {state.mode === 'synth'
                ? isEn ? `UPGRADED TO ${topMeta.nameEn.toUpperCase()}!` : `升品成功 · 【${topMeta.nameZh}】芯片！`
                : state.topRarity === 'legendary'
                  ? isEn ? '★ LEGENDARY DROP! ★' : '★ 金光传说降临！★'
                  : isEn
                    ? `${topMeta.nameEn.toUpperCase()} CHIP DROP!`
                    : `获得【${topMeta.nameZh}】战术芯片！`}
            </Typography>
          </Box>

          {/* Revealed Chip Cards Grid */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: { xs: 1, sm: 1.35 },
              width: '100%',
            }}
          >
            {state.chips.map((c, idx) => {
              const rMeta = CHIP_RARITY_META[c.rarity];
              const sMeta = CHIP_STAT_META[c.stat];
              const isLeg = c.rarity === 'legendary';
              return (
                <Box
                  key={c.id}
                  sx={{
                    width: state.chips.length === 1 ? 186 : { xs: 108, sm: 112 },
                    p: state.chips.length === 1 ? 1.8 : 1.15,
                    borderRadius: 2,
                    textAlign: 'center',
                    background: `linear-gradient(180deg, ${rMeta.color}44 0%, #172554 55%, #0B1221 100%)`,
                    border: `3px solid ${isLeg ? '#FFD028' : rMeta.color}`,
                    boxShadow: isLeg
                      ? `0 6px 0 ${BRAWL_INK}, 0 0 26px #FFD028CC`
                      : `0 6px 0 ${BRAWL_INK}, 0 0 16px ${rMeta.color}66`,
                    animation: `brawlCardBounce 0.42s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 0.06}s both`,
                    '@keyframes brawlCardBounce': {
                      '0%': { opacity: 0, transform: 'scale(0.3) translateY(34px) rotate(-8deg)' },
                      '70%': { opacity: 1, transform: 'scale(1.08) translateY(-6px) rotate(2deg)' },
                      '100%': { opacity: 1, transform: 'scale(1) translateY(0) rotate(0deg)' },
                    },
                  }}
                >
                  <Box
                    sx={{
                      display: 'inline-block',
                      px: 0.9,
                      py: 0.15,
                      mb: 0.65,
                      borderRadius: 99,
                      bgcolor: rMeta.color,
                      border: `2px solid ${BRAWL_INK}`,
                      fontSize: '0.62rem',
                      fontWeight: 900,
                      color: BRAWL_INK,
                    }}
                  >
                    {isEn ? rMeta.nameEn : rMeta.nameZh}
                  </Box>
                  <Box
                    sx={{
                      width: state.chips.length === 1 ? 56 : 42,
                      height: state.chips.length === 1 ? 56 : 42,
                      mx: 'auto',
                      mb: 0.75,
                      borderRadius: '14px',
                      background: `radial-gradient(circle at 30% 30%, #FFFFFF 0%, ${rMeta.color} 70%)`,
                      border: `2.5px solid ${BRAWL_INK}`,
                      boxShadow: `0 0 14px ${rMeta.color}`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: state.chips.length === 1 ? '1.6rem' : '1.2rem',
                      color: BRAWL_INK,
                    }}
                  >
                    {isLeg ? '★' : '◆'}
                  </Box>
                  <Typography
                    sx={{
                      fontWeight: 900,
                      fontSize: state.chips.length === 1 ? '0.96rem' : '0.74rem',
                      color: '#FFFFFF',
                      textShadow: BRAWL_TEXT_OUTLINE_SM,
                      lineHeight: 1.2,
                    }}
                  >
                    {isEn ? `${sMeta.nameEn} +${c.value}${sMeta.unit}` : sMeta.fmt(c.value)}
                  </Typography>
                  {c.perk && CHIP_PERK_META[c.perk] ? (
                    <Box
                      sx={{
                        mt: 0.55,
                        px: 0.6,
                        py: 0.2,
                        borderRadius: 0.85,
                        bgcolor: 'rgba(250, 204, 21, 0.2)',
                        border: '1.5px solid #FACC15',
                      }}
                    >
                      <Typography sx={{ fontSize: '0.58rem', fontWeight: 900, color: '#FEF08A', lineHeight: 1.2 }}>
                        ✨ {isEn ? CHIP_PERK_META[c.perk].nameEn : CHIP_PERK_META[c.perk].nameZh}
                      </Typography>
                    </Box>
                  ) : null}
                </Box>
              );
            })}
          </Box>

          {/* Action Buttons */}
          <Stack direction="row" spacing={1.25} sx={{ mt: 0.5 }}>
            {state.mode !== 'synth' ? (
              <Button
                disabled={gold < (state.mode === 'draw5' ? CHIP_DRAW5_COST : CHIP_DRAW_COST)}
                onClick={() => onRedraw(state.mode === 'draw5' ? 5 : 1)}
                sx={{
                  ...brawlBtnSx('#C084FC', '#7C3AED', '#4C1D95', '#FFFFFF'),
                  px: 2.2,
                  height: 42,
                  fontSize: '0.84rem',
                }}
              >
                {state.mode === 'draw5'
                  ? isEn ? `5× Again (${CHIP_DRAW5_COST}G)` : `再抽五连 ${CHIP_DRAW5_COST}G`
                  : isEn ? `Draw Again (${CHIP_DRAW_COST}G)` : `再抽一次 ${CHIP_DRAW_COST}G`}
              </Button>
            ) : null}
            <Button
              onClick={onClose}
              sx={{
                ...brawlBtnSx('#FFE14D', '#FFB800', '#B45309', BRAWL_INK),
                px: 3.2,
                height: 42,
                fontSize: '0.88rem',
              }}
            >
              {isEn ? 'AWESOME!' : '收下！'}
            </Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
