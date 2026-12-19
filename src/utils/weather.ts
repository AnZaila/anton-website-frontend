import type { Locale } from '../i18n';

export type DailyForecast = {
  date: string;
  code: number;
  high: number;
  low: number;
};

export type WeatherNow = {
  city: string;
  code: number;
  temperature: number;
  high: number;
  low: number;
  sunrise?: string;
  sunset?: string;
  daily: DailyForecast[];
};

const chaoyang = { latitude: 39.9219, longitude: 116.4435 };

type AdminPlace = {
  name?: string;
  description?: string;
  adminLevel?: number;
};

type GeoPayload = {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  localityInfo?: { administrative?: AdminPlace[] };
};

function roundTemp(value: number) {
  return Math.round(value);
}

function placeName(payload: GeoPayload, locale: Locale) {
  const admins = payload.localityInfo?.administrative ?? [];
  const district =
    admins.find((item) => /区$/.test(item.name ?? '')) ??
    admins.find((item) => /District$/i.test(item.name ?? '')) ??
    admins.find((item) => item.adminLevel === 6);
  const city = payload.city || admins.find((item) => /市$/.test(item.name ?? ''))?.name || '';
  const districtName = district?.name || payload.locality || '';
  if (locale === 'en') {
    const cityEn = city.replace(/ Shi$/i, '').replace(/市$/, '');
    const distEn = districtName.replace(/ District$/i, '');
    if (distEn && cityEn && distEn !== cityEn) return `${distEn}, ${cityEn}`;
    return distEn || cityEn;
  }
  const cityZh = city.replace(/市$/, '');
  if (districtName && cityZh) {
    if (districtName.includes(cityZh) || cityZh.includes(districtName)) return districtName;
    return `${cityZh}${districtName}`;
  }
  return districtName || cityZh;
}

async function locationGranted() {
  if (!navigator.geolocation || !navigator.permissions?.query) return false;
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state === 'granted';
  } catch {
    return false;
  }
}

function readGrantedPosition(fresh: boolean): Promise<{ latitude: number; longitude: number } | null> {
  const limit = fresh ? 8000 : 4000;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: { latitude: number; longitude: number } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };
    const timer = window.setTimeout(() => finish(null), limit);
    navigator.geolocation.getCurrentPosition(
      (position) =>
        finish({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      () => finish(null),
      { timeout: limit, maximumAge: fresh ? 0 : 30 * 60 * 1000 },
    );
  });
}

async function readCity(latitude: number, longitude: number, locale: Locale) {
  const language = locale === 'en' ? 'en' : 'zh-Hans';
  const response = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=${language}`,
  );
  if (!response.ok) return '';
  return placeName((await response.json()) as GeoPayload, locale);
}

export async function loadWeather(
  locale: Locale,
  fallbackCity: string,
  fresh = false,
): Promise<WeatherNow> {
  const granted = await locationGranted();
  const located = granted ? await readGrantedPosition(fresh) : null;
  if (granted && !located) throw new Error('weather');
  const { latitude, longitude } = located ?? chaoyang;
  const search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '7',
  });
  const [forecastRes, city] = await Promise.all([
    fetch(`https://api.open-meteo.com/v1/forecast?${search}`),
    located ? readCity(latitude, longitude, locale).catch(() => '') : Promise.resolve(fallbackCity),
  ]);
  if (!forecastRes.ok) throw new Error('weather');
  const forecast = (await forecastRes.json()) as {
    current?: { temperature_2m?: number; weather_code?: number };
    daily?: {
      time?: string[];
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      weather_code?: number[];
      sunrise?: string[];
      sunset?: string[];
    };
  };
  const temperature = forecast.current?.temperature_2m;
  const code = forecast.current?.weather_code ?? forecast.daily?.weather_code?.[0];
  const high = forecast.daily?.temperature_2m_max?.[0];
  const low = forecast.daily?.temperature_2m_min?.[0];
  if (temperature == null || code == null || high == null || low == null) throw new Error('weather');

  const times = forecast.daily?.time ?? [];
  const highs = forecast.daily?.temperature_2m_max ?? [];
  const lows = forecast.daily?.temperature_2m_min ?? [];
  const codes = forecast.daily?.weather_code ?? [];
  const daily: DailyForecast[] = [];
  for (let i = 0; i < Math.min(7, times.length, highs.length, lows.length); i += 1) {
    daily.push({
      date: times[i],
      code: codes[i] ?? code,
      high: roundTemp(highs[i]),
      low: roundTemp(lows[i]),
    });
  }

  return {
    city: city || fallbackCity,
    code,
    temperature: roundTemp(temperature),
    high: roundTemp(high),
    low: roundTemp(low),
    sunrise: forecast.daily?.sunrise?.[0],
    sunset: forecast.daily?.sunset?.[0],
    daily,
  };
}

export type WeatherKind = 'clear' | 'partly' | 'cloudy' | 'overcast' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm' | 'unknown';

export function weatherTint(kind: WeatherKind) {
  if (kind === 'clear' || kind === 'partly') return 'warning';
  if (kind === 'rain' || kind === 'drizzle' || kind === 'storm' || kind === 'snow') return 'info';
  return 'primary';
}

export function weatherKind(code: number): WeatherKind {
  if (code === 0) return 'clear';
  if (code === 1) return 'partly';
  if (code === 2) return 'cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code === 95 || code === 96 || code === 99) return 'storm';
  return 'unknown';
}

export type SkyPhase = {
  isDay: boolean;
  progress: number;
  warmth: number;
  elevation: number;
};

export const SUN_TIMES_STORAGE_KEY = 'anton-sun-times';

export function parseSolarMinutes(iso: string | undefined, fallbackMin: number): number {
  if (!iso) return fallbackMin;
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  if (!match) return fallbackMin;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function readCachedSunTimes(): { sunrise: number; sunset: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(SUN_TIMES_STORAGE_KEY) || 'null') as
      | { sunrise?: number; sunset?: number }
      | null;
    if (
      raw &&
      typeof raw.sunrise === 'number' &&
      typeof raw.sunset === 'number' &&
      raw.sunrise >= 180 &&
      raw.sunset <= 1380 &&
      raw.sunset > raw.sunrise
    ) {
      return { sunrise: raw.sunrise, sunset: raw.sunset };
    }
  } catch {
    /* ignore */
  }
  return { sunrise: 6 * 60 + 30, sunset: 18 * 60 + 30 };
}

export function cacheSunTimes(sunriseIso?: string, sunsetIso?: string) {
  if (!sunriseIso || !sunsetIso) return;
  const sunrise = parseSolarMinutes(sunriseIso, 390);
  const sunset = parseSolarMinutes(sunsetIso, 1110);
  if (sunset <= sunrise) return;
  try {
    localStorage.setItem(SUN_TIMES_STORAGE_KEY, JSON.stringify({ sunrise, sunset }));
  } catch {
    /* ignore */
  }
}

export function computeSkyPhase(now: Date, sunriseIso?: string, sunsetIso?: string): SkyPhase {
  const cached = readCachedSunTimes();
  const sunrise = parseSolarMinutes(sunriseIso, cached.sunrise);
  const sunset = parseSolarMinutes(sunsetIso, cached.sunset);
  const current = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

  if (current >= sunrise && current <= sunset) {
    const progress = Math.min(1, Math.max(0, (current - sunrise) / Math.max(60, sunset - sunrise)));
    const elevation = Math.sin(progress * Math.PI);
    const edgeDist = Math.min(progress, 1 - progress);
    const warmth = Math.max(0, 1 - edgeDist / 0.24);
    return { isDay: true, progress, warmth, elevation };
  }

  const dayLen = Math.max(60, sunset - sunrise);
  const nightLen = Math.max(60, 1440 - dayLen);
  const elapsed = current > sunset ? current - sunset : current + (1440 - sunset);
  const progress = Math.min(1, Math.max(0, elapsed / nightLen));
  const elevation = Math.sin(progress * Math.PI);
  return { isDay: false, progress, warmth: 0, elevation };
}

export function isSolarDaytime(now: Date, sunriseIso?: string, sunsetIso?: string): boolean {
  return computeSkyPhase(now, sunriseIso, sunsetIso).isDay;
}

export function weatherLabel(
  code: number,
  t: {
    weatherClear: string;
    weatherMostlyClear: string;
    weatherCloudy: string;
    weatherOvercast: string;
    weatherFog: string;
    weatherDrizzle: string;
    weatherRain: string;
    weatherSnow: string;
    weatherStorm: string;
    weatherUnknown: string;
  },
) {
  if (code === 0) return t.weatherClear;
  if (code === 1) return t.weatherMostlyClear;
  if (code === 2) return t.weatherCloudy;
  if (code === 3) return t.weatherOvercast;
  if (code === 45 || code === 48) return t.weatherFog;
  if (code >= 51 && code <= 57) return t.weatherDrizzle;
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return t.weatherRain;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return t.weatherSnow;
  if (code === 95 || code === 96 || code === 99) return t.weatherStorm;
  return t.weatherUnknown;
}
