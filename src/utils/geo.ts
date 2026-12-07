export function round6(value: number) {
  return Math.round(value * 1e6) / 1e6;
}

export function clampLat(value: number) {
  return Math.min(85, Math.max(-85, value));
}

export function clampLng(value: number) {
  let next = value;
  while (next > 180) next -= 360;
  while (next < -180) next += 360;
  return next;
}

export function project(lng: number, lat: number, level: number): [number, number] {
  const scale = 256 * 2 ** level;
  const safeLat = clampLat(lat);
  const x = ((lng + 180) / 360) * scale;
  const sine = Math.sin((safeLat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * scale;
  return [x, y];
}

export function unproject(x: number, y: number, level: number): [number, number] {
  const scale = 256 * 2 ** level;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return [lng, lat];
}

export function tileUrl(x: number, y: number, level: number) {
  const host = (Math.abs(x + y) % 4) + 1;
  return `https://webrd0${host}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${level}`;
}
