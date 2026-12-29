import type { ReactNode } from 'react';
import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

const popAnim = keyframes`
  0% { transform: scale(1) rotate(0deg); }
  28% { transform: scale(1.42) rotate(-12deg); }
  56% { transform: scale(0.86) rotate(6deg); }
  80% { transform: scale(1.1) rotate(-2deg); }
  100% { transform: scale(1) rotate(0deg); }
`;

const ringAnim = keyframes`
  0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.9; }
  100% { transform: translate(-50%, -50%) scale(2.25); opacity: 0; }
`;

const sparkAnim = keyframes`
  0% { transform: translate(-50%, -50%) rotate(var(--deg)) translateY(0px) scale(1); opacity: 1; }
  65% { opacity: 0.95; }
  100% { transform: translate(-50%, -50%) rotate(var(--deg)) translateY(var(--dist)) scale(0.15); opacity: 0; }
`;

const floatPlusAnim = keyframes`
  0% { transform: translate(-50%, 0px) scale(0.75); opacity: 0; }
  22% { transform: translate(-50%, -10px) scale(1.08); opacity: 1; }
  100% { transform: translate(-50%, -24px) scale(0.95); opacity: 0; }
`;

const HEART_COLORS = ['#fe2c55', '#ff6b81', '#ffd166', '#ff8fab', '#fe2c55', '#ff9f1c', '#ff6b81', '#ffd166'];
const THUMB_COLORS = ['#2563eb', '#38bdf8', '#fbbf24', '#f43f5e', '#3b82f6', '#22d3ee', '#fbbf24', '#60a5fa'];

export function LikeBurst({
  burstKey,
  variant = 'heart',
  children,
}: {
  burstKey: number;
  variant?: 'heart' | 'thumb';
  children: ReactNode;
}) {
  const colors = variant === 'heart' ? HEART_COLORS : THUMB_COLORS;
  const accent = variant === 'heart' ? '#fe2c55' : '#2563eb';
  const dist = variant === 'heart' ? '-22px' : '-18px';

  return (
    <Box
      component="span"
      sx={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Box
        key={burstKey > 0 ? `icon-${burstKey}` : 'icon-idle'}
        component="span"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          animation: burstKey > 0 ? `${popAnim} 480ms cubic-bezier(0.22, 1, 0.36, 1)` : 'none',
          '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
        }}
      >
        {children}
      </Box>

      {burstKey > 0 ? (
        <Box
          key={`fx-${burstKey}`}
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'visible',
            '@media (prefers-reduced-motion: reduce)': { display: 'none' },
          }}
        >
          {/* Expanding ring */}
          <Box
            component="span"
            sx={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              width: 18,
              height: 18,
              borderRadius: '50%',
              border: '2px solid',
              borderColor: accent,
              animation: `${ringAnim} 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
            }}
          />
          {/* 8 radial particles */}
          {colors.map((color, idx) => (
            <Box
              key={idx}
              component="span"
              style={{
                ['--deg' as string]: `${idx * 45}deg`,
                ['--dist' as string]: dist,
              }}
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                width: idx % 2 === 0 ? 5 : 4,
                height: idx % 2 === 0 ? 5 : 4,
                borderRadius: '50%',
                bgcolor: color,
                animation: `${sparkAnim} 520ms cubic-bezier(0.16, 1, 0.3, 1) forwards`,
              }}
            />
          ))}
          {/* Floating +1 */}
          <Box
            component="span"
            sx={{
              position: 'absolute',
              top: -2,
              left: '50%',
              fontSize: '0.68rem',
              fontWeight: 800,
              fontFamily: 'var(--font-mono)',
              color: accent,
              lineHeight: 1,
              whiteSpace: 'nowrap',
              animation: `${floatPlusAnim} 560ms ease-out forwards`,
            }}
          >
            +1
          </Box>
        </Box>
      ) : null}
    </Box>
  );
}
