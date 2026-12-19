import { useEffect, useRef, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';

import { mediaSrc } from '../api/client';
import { useI18n } from '../i18n';
import { clampLat, clampLng, project, round6, tileUrl, unproject } from '../utils/geo';

export type PlaceMarker = {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  image?: string;
};

const CHINA = { lng: 108.939174, lat: 34.341568 };

export function PlaceMap({
  markers,
  pick = false,
  latitude = null,
  longitude = null,
  focusId = null,
  height = 'min(70vh, 640px)',
  fill = false,
  onPick,
  onOpen,
}: {
  markers: PlaceMarker[];
  pick?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  focusId?: string | null;
  height?: string;
  fill?: boolean;
  onPick?: (latitude: number, longitude: number) => void;
  onOpen?: (id: string) => void;
}) {
  const { t } = useI18n();
  const frame = useRef<HTMLDivElement>(null);
  const moved = useRef(latitude != null && longitude != null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [center, setCenter] = useState({
    lng: longitude ?? CHINA.lng,
    lat: latitude ?? CHINA.lat,
  });
  const [zoom, setZoom] = useState(latitude != null && longitude != null ? 12 : 4);
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const viewRef = useRef(view);
  const centerRef = useRef(center);
  const zoomRef = useRef(zoom);
  const flyToken = useRef(0);
  viewRef.current = view;
  centerRef.current = center;
  zoomRef.current = zoom;

  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    const observer = new ResizeObserver(() => {
      setSize({ w: host.clientWidth, h: host.clientHeight });
    });
    observer.observe(host);
    setSize({ w: host.clientWidth, h: host.clientHeight });
    return () => observer.disconnect();
  }, []);

  const markerKey = markers.map((item) => `${item.id}:${item.latitude}:${item.longitude}`).join('|');
  const markerList = useRef(markers);
  markerList.current = markers;

  useEffect(() => {
    const list = markerList.current;
    if (moved.current || list.length === 0 || size.w < 1) return;
    if (focusId && list.some((item) => item.id === focusId)) return;
    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;
    for (const item of list) {
      minLat = Math.min(minLat, item.latitude);
      maxLat = Math.max(maxLat, item.latitude);
      minLng = Math.min(minLng, item.longitude);
      maxLng = Math.max(maxLng, item.longitude);
    }
    setCenter({ lng: round6((minLng + maxLng) / 2), lat: round6((minLat + maxLat) / 2) });
    setView({ x: 0, y: 0, scale: 1 });
    for (let level = 14; level >= 3; level -= 1) {
      const [x1, y1] = project(minLng, maxLat, level);
      const [x2, y2] = project(maxLng, minLat, level);
      if (Math.abs(x2 - x1) < size.w * 0.72 && Math.abs(y2 - y1) < size.h * 0.72) {
        setZoom(level);
        return;
      }
    }
    setZoom(3);
  }, [markerKey, size.w, size.h, focusId]);

  useEffect(() => {
    if (!focusId) return;
    const marker = markerList.current.find((item) => item.id === focusId);
    if (!marker) return;
    const toLng = marker.longitude;
    const toLat = marker.latitude;

    let raf = 0;
    let cancelled = false;
    const token = flyToken.current + 1;
    flyToken.current = token;

    function markerOffset(
      level: number,
      point: { lng: number; lat: number },
      pan: { x: number; y: number; scale: number },
    ) {
      const [mx, my] = project(toLng, toLat, level);
      const [cx, cy] = project(point.lng, point.lat, level);
      return {
        x: (mx - cx) * pan.scale + pan.x,
        y: (my - cy) * pan.scale + pan.y,
      };
    }

    function cameraAt(level: number, point: { lng: number; lat: number }, screenX: number, screenY: number, z: number) {
      const scale = 2 ** (z - level);
      const [mx, my] = project(toLng, toLat, level);
      const [cx, cy] = project(point.lng, point.lat, level);
      let next = {
        x: screenX - (mx - cx) * scale,
        y: screenY - (my - cy) * scale,
        scale,
      };
      let nextZoom = level;
      let nextCenter = point;
      while (next.scale >= 2 && nextZoom < 17) {
        const shifted = rebase(nextCenter, nextZoom, next);
        nextZoom += 1;
        nextCenter = shifted.center;
        const nextScale = next.scale / 2;
        const [nx, ny] = project(toLng, toLat, nextZoom);
        const [ox, oy] = project(nextCenter.lng, nextCenter.lat, nextZoom);
        next = {
          x: screenX - (nx - ox) * nextScale,
          y: screenY - (ny - oy) * nextScale,
          scale: nextScale,
        };
      }
      while (next.scale <= 0.5 && nextZoom > 3) {
        const shifted = rebase(nextCenter, nextZoom, next);
        nextZoom -= 1;
        nextCenter = shifted.center;
        const nextScale = next.scale * 2;
        const [nx, ny] = project(toLng, toLat, nextZoom);
        const [ox, oy] = project(nextCenter.lng, nextCenter.lat, nextZoom);
        next = {
          x: screenX - (nx - ox) * nextScale,
          y: screenY - (ny - oy) * nextScale,
          scale: nextScale,
        };
      }
      return { center: nextCenter, zoom: nextZoom, view: next };
    }

    function applyCamera(next: { center: { lng: number; lat: number }; zoom: number; view: { x: number; y: number; scale: number } }) {
      centerRef.current = next.center;
      zoomRef.current = next.zoom;
      viewRef.current = next.view;
      setCenter(next.center);
      setZoom(next.zoom);
      setView(next.view);
    }

    function begin() {
      if (cancelled || flyToken.current !== token) return;
      const host = frame.current;
      if (!host || host.clientWidth < 1) {
        raf = requestAnimationFrame(begin);
        return;
      }

      moved.current = true;
      const fromZ = zoomRef.current + Math.log2(Math.max(viewRef.current.scale, 0.2));
      const toZ = 14;
      const start = markerOffset(zoomRef.current, centerRef.current, viewRef.current);
      const zoomDelta = Math.abs(toZ - fromZ);
      const dist = Math.hypot(start.x, start.y);
      if (zoomDelta < 0.05 && dist < 8) {
        applyCamera({
          center: { lng: round6(toLng), lat: round6(toLat) },
          zoom: toZ,
          view: { x: 0, y: 0, scale: 1 },
        });
        return;
      }

      const duration = Math.min(1800, 550 + zoomDelta * 90 + dist * 0.2);
      const origin = performance.now();

      function tick(now: number) {
        if (cancelled || flyToken.current !== token) return;
        const t = Math.min(1, (now - origin) / duration);
        const ease = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        const z = fromZ + (toZ - fromZ) * ease;
        const screenX = start.x * (1 - ease);
        const screenY = start.y * (1 - ease);
        applyCamera(cameraAt(zoomRef.current, centerRef.current, screenX, screenY, z));
        if (t < 1) {
          raf = requestAnimationFrame(tick);
          return;
        }
        applyCamera({
          center: { lng: round6(toLng), lat: round6(toLat) },
          zoom: toZ,
          view: { x: 0, y: 0, scale: 1 },
        });
      }

      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(begin);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [focusId, markerKey]);

  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    const element = host;
    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      flyToken.current += 1;
      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      let delta = event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= rect.height;
      const current = viewRef.current;
      const level = zoomRef.current;
      const cx = event.clientX - rect.left - rect.width / 2;
      const cy = event.clientY - rect.top - rect.height / 2;
      let factor = Math.exp(-delta * 0.0016);
      if (level >= 17) factor = Math.min(factor, 1 / current.scale);
      if (level <= 3) factor = Math.max(factor, 1 / current.scale);
      const nextScale = Math.min(8, Math.max(0.2, current.scale * factor));
      if (Math.abs(nextScale - current.scale) < 1e-4) return;
      moved.current = true;
      const applied = nextScale / current.scale;
      let next = {
        x: cx - (cx - current.x) * applied,
        y: cy - (cy - current.y) * applied,
        scale: nextScale,
      };
      let nextZoom = level;
      let nextCenter = centerRef.current;
      while (next.scale >= 2 && nextZoom < 17) {
        const shifted = rebase(nextCenter, nextZoom, next);
        nextCenter = shifted.center;
        nextZoom += 1;
        next = { x: 0, y: 0, scale: next.scale / 2 };
      }
      while (next.scale <= 0.5 && nextZoom > 3) {
        const shifted = rebase(nextCenter, nextZoom, next);
        nextCenter = shifted.center;
        nextZoom -= 1;
        next = { x: 0, y: 0, scale: next.scale * 2 };
      }
      setCenter(nextCenter);
      setZoom(nextZoom);
      setView(next);
    }
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);

  function rebase(
    point: { lng: number; lat: number },
    level: number,
    pan: { x: number; y: number; scale: number },
  ) {
    const x = -pan.x / pan.scale;
    const y = -pan.y / pan.scale;
    const [px, py] = project(point.lng, point.lat, level);
    const [lng, lat] = unproject(px + x, py + y, level);
    return { center: { lng: round6(clampLng(lng)), lat: round6(clampLat(lat)) } };
  }

  function tiles() {
    if (size.w < 1 || size.h < 1) return [];
    const scale = view.scale || 1;
    const [cx, cy] = project(center.lng, center.lat, zoom);
    const left = cx - size.w / 2;
    const top = cy - size.h / 2;
    const minX = Math.floor((cx + (-size.w / 2 - view.x) / scale) / 256);
    const maxX = Math.floor((cx + (size.w / 2 - view.x) / scale) / 256);
    const minY = Math.floor((cy + (-size.h / 2 - view.y) / scale) / 256);
    const maxY = Math.floor((cy + (size.h / 2 - view.y) / scale) / 256);
    const count = 2 ** zoom;
    const list: { key: string; src: string; left: number; top: number }[] = [];
    for (let x = minX; x <= maxX; x += 1) {
      for (let y = minY; y <= maxY; y += 1) {
        if (y < 0 || y >= count) continue;
        const wrapped = ((x % count) + count) % count;
        list.push({
          key: `${zoom}-${x}-${y}`,
          src: tileUrl(wrapped, y, zoom),
          left: x * 256 - left,
          top: y * 256 - top,
        });
      }
    }
    return list;
  }

  function pointStyle(lat: number, lng: number) {
    const [mx, my] = project(lng, lat, zoom);
    const [cx, cy] = project(center.lng, center.lat, zoom);
    return {
      left: `${mx - (cx - size.w / 2)}px`,
      top: `${my - (cy - size.h / 2)}px`,
    };
  }

  function changeZoom(delta: number) {
    flyToken.current += 1;
    const next = Math.min(17, Math.max(3, zoom + delta));
    if (next === zoom) return;
    moved.current = true;
    const shifted = rebase(center, zoom, view);
    setCenter(shifted.center);
    setZoom(next);
    setView({ x: 0, y: 0, scale: 1 });
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    flyToken.current += 1;
    if (event.button !== 0) return;
    const target = event.target;
    if (target instanceof Element && target.closest('button, a')) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* 有些事件拿不到指针 */
    }
    drag.current = { x: event.clientX, y: event.clientY, vx: view.x, vy: view.y, moved: false };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (Math.hypot(dx, dy) > 4) {
      current.moved = true;
      moved.current = true;
    }
    setView({ x: current.vx + dx, y: current.vy + dy, scale: view.scale });
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    drag.current = null;
    if (!current) return;
    if (current.moved) {
      const shifted = rebase(center, zoom, { x: current.vx + (event.clientX - current.x), y: current.vy + (event.clientY - current.y), scale: view.scale });
      setCenter(shifted.center);
      setView({ x: 0, y: 0, scale: view.scale });
      return;
    }
    if (!pick || !onPick) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const sx = event.clientX - rect.left - rect.width / 2;
    const sy = event.clientY - rect.top - rect.height / 2;
    const x = (sx - view.x) / view.scale;
    const y = (sy - view.y) / view.scale;
    const [cx, cy] = project(center.lng, center.lat, zoom);
    const [lng, lat] = unproject(cx + x, cy + y, zoom);
    const nextLat = round6(clampLat(lat));
    const nextLng = round6(clampLng(lng));
    moved.current = true;
    setCenter({ lng: nextLng, lat: nextLat });
    setView({ x: 0, y: 0, scale: 1 });
    if (zoom <= 5) setZoom(12);
    onPick(nextLat, nextLng);
  }

  return (
    <Box
      ref={frame}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
      }}
      sx={{
        position: 'relative',
        width: fill ? '100%' : undefined,
        height: fill ? '100%' : height,
        flex: fill ? 1 : undefined,
        minHeight: fill ? 0 : undefined,
        overflow: 'hidden',
        borderRadius: fill ? 0 : 1,
        bgcolor: 'action.hover',
        cursor: pick ? 'crosshair' : 'grab',
        userSelect: 'none',
        touchAction: 'none',
      }}
    >
      <Box
        sx={{ position: 'absolute', inset: 0, transformOrigin: 'center', willChange: 'transform' }}
        style={{ transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})` }}
      >
        <Box className="place-map-tiles" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {tiles().map((tile) => (
            <Box
              key={tile.key}
              component="img"
              src={tile.src}
              alt=""
              draggable={false}
              referrerPolicy="no-referrer"
              sx={{ position: 'absolute', width: 256, height: 256, maxWidth: 'none', pointerEvents: 'none' }}
              style={{ left: tile.left, top: tile.top }}
            />
          ))}
        </Box>
        {latitude != null && longitude != null ? (
          <Box
            sx={{
              position: 'absolute',
              zIndex: 2,
              width: 16,
              height: 16,
              border: 2,
              borderColor: 'common.white',
              borderRadius: '50%',
              bgcolor: 'primary.main',
              transform: 'translate(-50%, -50%)',
              pointerEvents: 'none',
            }}
            style={pointStyle(latitude, longitude)}
          />
        ) : null}
        {markers.map((marker) => {
          const focused = marker.id === focusId;
          return (
            <Box
              key={marker.id}
              className={focused ? 'place-marker place-marker-focused' : 'place-marker'}
              component="button"
              type="button"
              onClick={() => onOpen?.(marker.id)}
              sx={{
                position: 'absolute',
                zIndex: 3,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                width: marker.image ? 132 : 'auto',
                maxWidth: marker.image ? 132 : 168,
                p: marker.image ? 0.6 : undefined,
                px: marker.image ? 0.6 : 1.25,
                py: marker.image ? 0.6 : 0.4,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: marker.image ? 2 : 999,
                bgcolor: 'background.paper',
                color: 'text.primary',
                font: 'inherit',
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1.4,
                boxShadow: '0 6px 20px -6px rgba(0, 0, 0, 0.25)',
                cursor: 'pointer',
                transform: 'translate(-50%, calc(-100% - 10px))',
                '&:hover, &:active, &:focus, &:focus-visible': {
                  outline: 'none',
                  bgcolor: 'background.paper',
                  color: 'text.primary',
                },
              }}
              style={pointStyle(marker.latitude, marker.longitude)}
            >
              {marker.image ? (
                <Box
                  component="img"
                  src={mediaSrc(marker.image)}
                  alt=""
                  draggable={false}
                  sx={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 1.25, pointerEvents: 'none' }}
                />
              ) : null}
              <Box
                component="span"
                sx={{ px: marker.image ? 0.5 : 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {marker.label}
              </Box>
            </Box>
          );
        })}
      </Box>
      <Box
        sx={{
          position: 'absolute',
          top: 84,
          right: 14,
          zIndex: 4,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.75,
        }}
      >
        <IconButton
          aria-label={t.zoomIn}
          size="small"
          disabled={zoom >= 17}
          onClick={() => changeZoom(1)}
          sx={{
            bgcolor: 'var(--surface-elevated)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: 1,
            borderColor: 'divider',
            '&:hover': { bgcolor: 'background.paper' },
          }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
        <IconButton
          aria-label={t.zoomOut}
          size="small"
          disabled={zoom <= 3}
          onClick={() => changeZoom(-1)}
          sx={{
            bgcolor: 'var(--surface-elevated)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: 1,
            borderColor: 'divider',
            '&:hover': { bgcolor: 'background.paper' },
          }}
        >
          <RemoveIcon fontSize="small" />
        </IconButton>
      </Box>
      <Box
        component="a"
        href="https://www.amap.com/"
        target="_blank"
        rel="noreferrer"
        sx={{
          position: 'absolute',
          right: 12,
          bottom: 8,
          zIndex: 4,
          color: 'text.secondary',
          fontSize: 12,
          textDecoration: 'none',
          bgcolor: 'background.paper',
          px: 0.75,
          borderRadius: 0.5,
        }}
      >
        {t.amap}
      </Box>
    </Box>
  );
}
