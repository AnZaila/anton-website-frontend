import { useEffect, useRef, useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';

import { mediaSrc } from '../api/client';
import { useI18n } from '../i18n';

export type PlaceMarker = {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  image?: string;
};

const CHINA = { lng: 108.939174, lat: 34.341568 };

function round6(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

function clampLat(value: number) {
  return Math.min(85, Math.max(-85, value));
}

function clampLng(value: number) {
  let next = value;
  while (next > 180) next -= 360;
  while (next < -180) next += 360;
  return next;
}

function project(lng: number, lat: number, level: number): [number, number] {
  const scale = 256 * 2 ** level;
  const safeLat = clampLat(lat);
  const x = ((lng + 180) / 360) * scale;
  const sine = Math.sin((safeLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * scale;
  return [x, y];
}

function unproject(x: number, y: number, level: number): [number, number] {
  const scale = 256 * 2 ** level;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return [lng, lat];
}

function tileUrl(x: number, y: number, level: number) {
  const host = (Math.abs(x + y) % 4) + 1;
  return `https://webrd0${host}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${level}`;
}

export function PlaceMap({
  markers,
  pick = false,
  latitude = null,
  longitude = null,
  activeId = null,
  height = 'min(70vh, 640px)',
  fill = false,
  onPick,
  onOpen,
}: {
  markers: PlaceMarker[];
  pick?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  activeId?: string | null;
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
  }, [markerKey, size.w, size.h]);

  useEffect(() => {
    const host = frame.current;
    if (!host) return;
    const element = host;
    function onWheel(event: WheelEvent) {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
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
    const next = Math.min(17, Math.max(3, zoom + delta));
    if (next === zoom) return;
    moved.current = true;
    const shifted = rebase(center, zoom, view);
    setCenter(shifted.center);
    setZoom(next);
    setView({ x: 0, y: 0, scale: 1 });
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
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
          const selected = activeId === marker.id;
          return (
            <Box
              key={marker.id}
              component="button"
              type="button"
              onClick={() => onOpen?.(marker.id)}
              sx={{
                position: 'absolute',
                zIndex: selected ? 4 : 3,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.5,
                width: marker.image ? 128 : 'auto',
                maxWidth: marker.image ? 128 : 160,
                p: marker.image ? 0.5 : undefined,
                px: marker.image ? 0.5 : 1,
                py: marker.image ? 0.5 : 0.25,
                border: selected ? 2 : 0,
                borderColor: 'primary.main',
                borderRadius: marker.image ? 1.5 : 10,
                bgcolor: marker.image || !selected ? 'background.paper' : 'primary.main',
                color: marker.image || !selected ? 'text.primary' : 'primary.contrastText',
                font: 'inherit',
                fontSize: 12,
                lineHeight: 1.4,
                boxShadow: 2,
                cursor: 'pointer',
                transform: 'translate(-50%, calc(-100% - 10px))',
              }}
              style={pointStyle(marker.latitude, marker.longitude)}
            >
              {marker.image ? (
                <Box
                  component="img"
                  src={mediaSrc(marker.image)}
                  alt=""
                  draggable={false}
                  sx={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 1, pointerEvents: 'none' }}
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
      <Box sx={{ position: 'absolute', top: 12, right: 12, zIndex: 4, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <IconButton aria-label={t.zoomIn} size="small" disabled={zoom >= 17} onClick={() => changeZoom(1)} sx={{ bgcolor: 'background.paper' }}>
          <AddIcon fontSize="small" />
        </IconButton>
        <IconButton aria-label={t.zoomOut} size="small" disabled={zoom <= 3} onClick={() => changeZoom(-1)} sx={{ bgcolor: 'background.paper' }}>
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
