import { useEffect, useRef } from 'react';
import Box from '@mui/material/Box';

import type { BackgroundProps } from './types';

export default function AuroraBg({ cursorGlow, reducedMotion }: BackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (reducedMotion || !cursorGlow || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      host.style.setProperty('--aurora-px', '0px');
      host.style.setProperty('--aurora-py', '0px');
      return;
    }

    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    function tick() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      host?.style.setProperty('--aurora-px', `${cx.toFixed(1)}px`);
      host?.style.setProperty('--aurora-py', `${cy.toFixed(1)}px`);
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        raf = window.requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === 'touch') return;
      const nx = event.clientX / window.innerWidth - 0.5;
      const ny = event.clientY / window.innerHeight - 0.5;
      tx = nx * 36;
      ty = ny * 26;
      if (!raf) raf = window.requestAnimationFrame(tick);
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [cursorGlow, reducedMotion]);

  return (
    <Box
      ref={hostRef}
      className={reducedMotion ? 'aurora-stage aurora-static' : 'aurora-stage'}
      aria-hidden="true"
    >
      <div className="aurora-blob aurora-blob-1" />
      <div className="aurora-blob aurora-blob-2" />
      <div className="aurora-blob aurora-blob-3" />
    </Box>
  );
}
