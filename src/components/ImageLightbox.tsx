import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import OpenInNewOutlinedIcon from '@mui/icons-material/OpenInNewOutlined';
import ZoomInRoundedIcon from '@mui/icons-material/ZoomInRounded';
import ZoomOutRoundedIcon from '@mui/icons-material/ZoomOutRounded';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Portal from '@mui/material/Portal';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { useI18n } from '../i18n';
import { isReducedMotion } from '../store/appearance';
import { useLightboxStore, type LightboxItem } from '../store/lightbox';

type BoxRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type Phase = 'opening' | 'open' | 'closing';

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function computeFitBox(natW: number, natH: number, vw: number, vh: number): BoxRect {
  const padX = vw < 640 ? 16 : 64;
  const padY = vw < 640 ? 74 : 78;
  const maxW = Math.max(120, vw - padX * 2);
  const maxH = Math.max(120, vh - padY * 2);

  if (natW > 0 && natH > 0) {
    const scale = Math.min(maxW / natW, maxH / natH, 2);
    const width = natW * scale;
    const height = natH * scale;
    return {
      left: (vw - width) / 2,
      top: (vh - height) / 2,
      width,
      height,
    };
  }

  const width = Math.min(maxW, maxH * (16 / 9));
  const height = width / (16 / 9);
  return {
    left: (vw - width) / 2,
    top: (vh - height) / 2,
    width,
    height,
  };
}

function initialFitBox(item: LightboxItem): BoxRect {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const el = item.sourceEl;
  if (el) {
    if (el.naturalWidth > 0 && el.naturalHeight > 0) {
      return computeFitBox(el.naturalWidth, el.naturalHeight, vw, vh);
    }
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return computeFitBox(rect.width, rect.height, vw, vh);
    }
  }
  return computeFitBox(0, 0, vw, vh);
}

function setSourceHidden(el: HTMLImageElement | null, hidden: boolean) {
  if (!el) return;
  el.style.visibility = hidden ? 'hidden' : '';
}

function flipTransformFromSource(sourceEl: HTMLImageElement | null | undefined, target: BoxRect): string | null {
  if (!sourceEl || !sourceEl.isConnected) return null;
  const rect = sourceEl.getBoundingClientRect();
  if (
    rect.width < 4 ||
    rect.height < 4 ||
    rect.bottom <= 0 ||
    rect.top >= window.innerHeight ||
    rect.right <= 0 ||
    rect.left >= window.innerWidth
  ) {
    return null;
  }
  const dx = rect.left + rect.width / 2 - (target.left + target.width / 2);
  const dy = rect.top + rect.height / 2 - (target.top + target.height / 2);
  const scale = Math.min(rect.width / target.width, rect.height / target.height);
  return `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
}

function LightboxStage({
  items,
  index,
  setIndex,
  clear,
}: {
  items: LightboxItem[];
  index: number;
  setIndex: (index: number) => void;
  clear: () => void;
}) {
  const { t } = useI18n();
  const current = items[index] ?? items[0];
  const hiddenElRef = useRef<HTMLImageElement | null>(null);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    panX: number;
    panY: number;
    moved: boolean;
  } | null>(null);

  const [fitBox, setFitBox] = useState<BoxRect>(() => initialFitBox(current));
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>(() => {
    const el = current.sourceEl;
    return el && el.naturalWidth > 0 && el.naturalHeight > 0
      ? { w: el.naturalWidth, h: el.naturalHeight }
      : { w: 0, h: 0 };
  });
  const [phase, setPhase] = useState<Phase>(() => (isReducedMotion() ? 'open' : 'opening'));
  const [flipTransform, setFlipTransform] = useState<string | null>(() =>
    isReducedMotion() ? null : flipTransformFromSource(current.sourceEl, initialFitBox(current)),
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [wheeling, setWheeling] = useState(false);
  const wheelTimerRef = useRef<number | null>(null);

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const fitBoxRef = useRef(fitBox);

  useEffect(() => {
    zoomRef.current = zoom;
    panRef.current = pan;
    fitBoxRef.current = fitBox;
  }, [zoom, pan, fitBox]);

  // Hide the currently active source thumbnail so there is never a double-image ghost
  useLayoutEffect(() => {
    const active = useLightboxStore.getState().items[index]?.sourceEl ?? null;
    const prev = hiddenElRef.current;
    const next = active && active.isConnected ? active : null;
    if (prev && prev !== next) {
      setSourceHidden(prev, false);
    }
    if (next) {
      setSourceHidden(next, true);
    }
    hiddenElRef.current = next;
  }, [index]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
      if (hiddenElRef.current) {
        setSourceHidden(hiddenElRef.current, false);
        hiddenElRef.current = null;
      }
    };
  }, []);

  // Trigger the FLIP open animation on the frame after mount
  useEffect(() => {
    if (phase !== 'opening') return;
    let frame2 = 0;
    const frame1 = window.requestAnimationFrame(() => {
      frame2 = window.requestAnimationFrame(() => {
        setPhase('open');
      });
    });
    return () => {
      window.cancelAnimationFrame(frame1);
      window.cancelAnimationFrame(frame2);
    };
  }, [phase]);

  // Keep fit box centered on window resize
  useEffect(() => {
    function onResize() {
      setFitBox(computeFitBox(naturalSize.w, naturalSize.h, window.innerWidth, window.innerHeight));
    }
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [naturalSize.w, naturalSize.h]);

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    const reduced = isReducedMotion();
    const backTransform = reduced ? null : flipTransformFromSource(current.sourceEl, fitBoxRef.current);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDragging(false);
    setFlipTransform(backTransform);
    setPhase('closing');

    const delay = reduced ? 120 : backTransform ? 270 : 190;
    closeTimerRef.current = window.setTimeout(() => {
      if (hiddenElRef.current) {
        setSourceHidden(hiddenElRef.current, false);
        hiddenElRef.current = null;
      }
      clear();
    }, delay);
  }, [clear, current.sourceEl]);

  const stepTo = useCallback(
    (delta: number) => {
      if (items.length <= 1 || closingRef.current) return;
      const nextIdx = (index + delta + items.length) % items.length;
      const nextItem = items[nextIdx];
      const nextEl = nextItem?.sourceEl;
      const nextW = nextEl && nextEl.naturalWidth > 0 ? nextEl.naturalWidth : 0;
      const nextH = nextEl && nextEl.naturalHeight > 0 ? nextEl.naturalHeight : 0;
      setZoom(1);
      setPan({ x: 0, y: 0 });
      setNaturalSize({ w: nextW, h: nextH });
      setFitBox(nextItem ? initialFitBox(nextItem) : computeFitBox(0, 0, window.innerWidth, window.innerHeight));
      setIndex(nextIdx);
    },
    [index, items, setIndex],
  );

  const adjustZoom = useCallback((factor: number, originX?: number, originY?: number) => {
    const prevZoom = zoomRef.current;
    const nextZoom = clamp(Number((prevZoom * factor).toFixed(3)), MIN_ZOOM, MAX_ZOOM);
    if (nextZoom <= 1.02) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }
    const box = fitBoxRef.current;
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    const ox = originX ?? cx;
    const oy = originY ?? cy;
    const ratio = nextZoom / prevZoom;
    const prevPan = panRef.current;
    setZoom(nextZoom);
    setPan({
      x: ox - cx - (ox - cx - prevPan.x) * ratio,
      y: oy - cy - (oy - cy - prevPan.y) * ratio,
    });
  }, []);

  // Intercept wheel on window (capture + non-passive) so Portal mount timing never drops the listener
  useEffect(() => {
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      if (closingRef.current) return;
      const delta = clamp(-event.deltaY, -160, 160);
      if (delta === 0) return;
      const factor = Math.exp(delta * 0.0022);
      setWheeling(true);
      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current);
      wheelTimerRef.current = window.setTimeout(() => setWheeling(false), 140);
      adjustZoom(factor, event.clientX, event.clientY);
    }
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    return () => window.removeEventListener('wheel', onWheel, true);
  }, [adjustZoom]);

  // Capture-phase keyboard shortcuts so Escape closes lightbox without closing underlying dialogs
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        requestClose();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepTo(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepTo(1);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        adjustZoom(1.25);
      } else if (event.key === '-') {
        event.preventDefault();
        adjustZoom(0.8);
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    }
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [adjustZoom, requestClose, stepTo]);

  function onImagePointerDown(event: ReactPointerEvent<HTMLImageElement>) {
    if (event.button !== 0 || closingRef.current) return;
    event.stopPropagation();
    dragRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
    if (zoom > 1) {
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
  }

  function onImagePointerMove(event: ReactPointerEvent<HTMLImageElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId || zoom <= 1) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) drag.moved = true;
    setPan({ x: drag.panX + dx, y: drag.panY + dy });
  }

  function onImagePointerUp(event: ReactPointerEvent<HTMLImageElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (drag.moved) return;
    if (zoom > 1.02) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      requestClose();
    }
  }

  const reduced = isReducedMotion();
  const isSettled = phase === 'open';
  const showChrome = isSettled;

  let imgTransform: string;
  if (phase === 'opening') {
    imgTransform = flipTransform ?? 'translate3d(0, 0, 0) scale(0.94)';
  } else if (phase === 'closing') {
    imgTransform = flipTransform ?? 'translate3d(0, 0, 0) scale(0.94)';
  } else {
    imgTransform = `translate3d(${pan.x.toFixed(1)}px, ${pan.y.toFixed(1)}px, 0) scale(${zoom})`;
  }

  const imgOpacity =
    phase === 'closing' && !flipTransform
      ? 0
      : phase === 'opening' && !flipTransform
        ? 0
        : 1;

  const imgTransition =
    dragging || phase === 'opening' || reduced
      ? 'none'
      : phase === 'closing'
        ? 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease'
        : wheeling
          ? 'transform 80ms ease-out, opacity 220ms ease'
          : 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease';

  const toolbarBtnSx = {
    color: 'rgba(255, 255, 255, 0.88)',
    '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.14)', color: '#fff' },
    '&.Mui-disabled': { color: 'rgba(255, 255, 255, 0.3)' },
  } as const;

  const navBtnSx = {
    position: 'fixed',
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 2,
    width: 44,
    height: 44,
    color: '#fff',
    bgcolor: 'rgba(15, 17, 21, 0.56)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    opacity: showChrome ? 1 : 0,
    transition: reduced ? 'none' : 'opacity 220ms ease, background-color 180ms ease, transform 200ms ease',
    '&:hover': {
      bgcolor: 'rgba(15, 17, 21, 0.82)',
      transform: 'translateY(-50%) scale(1.06)',
    },
  } as const;

  return (
    <Portal>
      <Box
        role="dialog"
        aria-modal="true"
        aria-label={current.alt || t.openOriginal}
        onClick={requestClose}
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 1600,
          touchAction: 'none',
          userSelect: 'none',
          cursor: zoom > 1 ? 'default' : 'zoom-out',
        }}
      >
        {/* Backdrop */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            bgcolor: 'rgba(10, 12, 16, 0.86)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            opacity: isSettled ? 1 : 0,
            transition: reduced
              ? 'none'
              : phase === 'closing'
                ? 'opacity 240ms ease'
                : 'opacity 300ms ease',
          }}
        />

        {/* FLIP Image */}
        <Box
          component="img"
          key={current.src}
          src={current.src}
          alt={current.alt ?? ''}
          draggable={false}
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
              setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
              setFitBox(computeFitBox(img.naturalWidth, img.naturalHeight, window.innerWidth, window.innerHeight));
            }
          }}
          onPointerDown={onImagePointerDown}
          onPointerMove={onImagePointerMove}
          onPointerUp={onImagePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          onClick={(event) => event.stopPropagation()}
          style={{
            left: fitBox.left,
            top: fitBox.top,
            width: fitBox.width,
            height: fitBox.height,
            transform: imgTransform,
            opacity: imgOpacity,
            transition: imgTransition,
          }}
          sx={{
            position: 'fixed',
            objectFit: 'contain',
            transformOrigin: 'center center',
            borderRadius: isSettled && zoom === 1 ? '6px' : '0px',
            boxShadow: isSettled ? '0 24px 64px -16px rgba(0, 0, 0, 0.65)' : 'none',
            cursor: zoom > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-out',
            willChange: 'transform, opacity',
          }}
        />

        {/* Prev / Next arrows for multi-image galleries */}
        {items.length > 1 ? (
          <>
            <IconButton
              aria-label={t.previousImage}
              onClick={(event) => {
                event.stopPropagation();
                stepTo(-1);
              }}
              sx={{ ...navBtnSx, left: { xs: 10, sm: 22 } }}
            >
              <ChevronLeftRoundedIcon />
            </IconButton>
            <IconButton
              aria-label={t.nextImage}
              onClick={(event) => {
                event.stopPropagation();
                stepTo(1);
              }}
              sx={{ ...navBtnSx, right: { xs: 10, sm: 22 } }}
            >
              <ChevronRightRoundedIcon />
            </IconButton>
          </>
        ) : null}

        {/* Bottom floating glass toolbar */}
        <Stack
          direction="row"
          spacing={0.5}
          onClick={(event) => event.stopPropagation()}
          sx={{
            position: 'fixed',
            left: '50%',
            bottom: { xs: 18, sm: 24 },
            transform: showChrome ? 'translateX(-50%) translateY(0)' : 'translateX(-50%) translateY(10px)',
            opacity: showChrome ? 1 : 0,
            transition: reduced ? 'none' : 'opacity 220ms ease, transform 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            zIndex: 2,
            px: 1.25,
            py: 0.5,
            borderRadius: 999,
            bgcolor: 'rgba(15, 17, 21, 0.72)',
            backdropFilter: 'blur(16px) saturate(160%)',
            WebkitBackdropFilter: 'blur(16px) saturate(160%)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            boxShadow: '0 12px 32px -8px rgba(0, 0, 0, 0.55)',
            alignItems: 'center',
          }}
        >
          {items.length > 1 ? (
            <Typography
              variant="caption"
              sx={{
                px: 1,
                color: 'rgba(255, 255, 255, 0.78)',
                fontFamily: 'var(--font-mono)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {index + 1} / {items.length}
            </Typography>
          ) : null}
          <IconButton
            size="small"
            aria-label={t.zoomOut}
            disabled={zoom <= MIN_ZOOM}
            onClick={() => adjustZoom(0.8)}
            sx={toolbarBtnSx}
          >
            <ZoomOutRoundedIcon fontSize="small" />
          </IconButton>
          <Box
            component="button"
            type="button"
            aria-label={t.zoomReset}
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            sx={{
              border: 0,
              bgcolor: 'transparent',
              color: 'rgba(255, 255, 255, 0.86)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.76rem',
              fontVariantNumeric: 'tabular-nums',
              px: 0.75,
              py: 0.35,
              borderRadius: 999,
              cursor: 'pointer',
              minWidth: 48,
              '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.12)', color: '#fff' },
            }}
          >
            {Math.round(zoom * 100)}%
          </Box>
          <IconButton
            size="small"
            aria-label={t.zoomIn}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => adjustZoom(1.25)}
            sx={toolbarBtnSx}
          >
            <ZoomInRoundedIcon fontSize="small" />
          </IconButton>
          <IconButton
            size="small"
            component="a"
            href={current.src}
            target="_blank"
            rel="noreferrer"
            aria-label={t.openOriginal}
            sx={toolbarBtnSx}
          >
            <OpenInNewOutlinedIcon sx={{ fontSize: 18 }} />
          </IconButton>
          <IconButton size="small" aria-label={t.close} onClick={requestClose} sx={toolbarBtnSx}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
    </Portal>
  );
}

export function ImageLightbox() {
  const open = useLightboxStore((state) => state.open);
  const items = useLightboxStore((state) => state.items);
  const index = useLightboxStore((state) => state.index);
  const setIndex = useLightboxStore((state) => state.setIndex);
  const clear = useLightboxStore((state) => state.clear);

  if (!open || items.length === 0) return null;

  return <LightboxStage items={items} index={index} setIndex={setIndex} clear={clear} />;
}
