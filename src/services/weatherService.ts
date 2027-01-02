import type { LiveWeather, WeatherMood } from '../types/vibe';

export interface MoodOption {
  id: WeatherMood;
  label: string;
  sampleCondition: string;
  greetingPrefix: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  {
    id: 'morning-sun',
    label: 'morning sun',
    sampleCondition: 'sunny',
    greetingPrefix: 'good morning',
  },
  {
    id: 'afternoon-sun',
    label: 'afternoon',
    sampleCondition: 'clear',
    greetingPrefix: 'warm afternoon',
  },
  {
    id: 'overcast',
    label: 'overcast',
    sampleCondition: 'cloudy',
    greetingPrefix: 'misty day',
  },
  {
    id: 'rainy',
    label: 'rainy',
    sampleCondition: 'drizzle',
    greetingPrefix: 'rainy day',
  },
  {
    id: 'golden-hour',
    label: 'golden hour',
    sampleCondition: 'golden hour',
    greetingPrefix: 'good evening',
  },
  {
    id: 'night',
    label: 'night',
    sampleCondition: 'clear night',
    greetingPrefix: 'cozy night',
  },
];

export function parseLocalHour(localTimeStr?: string): number | null {
  if (!localTimeStr) return null;
  const match = localTimeStr.match(/T(\d{1,2}):\d{2}/);
  if (!match) return null;
  const hour = Number(match[1]);
  return Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : null;
}

export function getTimeOfDayFromHour(
  hour: number
): 'morning' | 'afternoon' | 'evening' | 'night' {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function getTimeOfDayPart(date: Date = new Date()): 'morning' | 'afternoon' | 'evening' | 'night' {
  return getTimeOfDayFromHour(date.getHours());
}

export function getDefaultMoodForClock(date: Date = new Date()): WeatherMood {
  const part = getTimeOfDayPart(date);
  if (part === 'morning') return 'morning-sun';
  if (part === 'afternoon') return 'afternoon-sun';
  if (part === 'evening') return 'golden-hour';
  return 'night';
}

export function describeWeatherCode(code: number): {
  kind: 'clear' | 'overcast' | 'rainy';
  label: string;
} {
  if (code >= 95) return { kind: 'rainy', label: 'Thunderstorm' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { kind: 'rainy', label: code <= 55 ? 'Drizzle' : 'Rain' };
  }
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) {
    return { kind: 'overcast', label: 'Snow' };
  }
  if (code === 45 || code === 48) return { kind: 'overcast', label: 'Misty' };
  if (code === 3) return { kind: 'overcast', label: 'Overcast' };
  if (code === 2) return { kind: 'overcast', label: 'Partly cloudy' };
  if (code === 1) return { kind: 'clear', label: 'Mostly clear' };
  return { kind: 'clear', label: 'Sunny' };
}

export function resolveMoodFromWeather(
  weatherCode: number,
  isDay: boolean,
  localHour: number
): WeatherMood {
  const part = getTimeOfDayFromHour(localHour);
  const { kind } = describeWeatherCode(weatherCode);

  if (kind === 'rainy') return 'rainy';
  if (!isDay) return 'night';
  if (kind === 'overcast') return 'overcast';
  if (part === 'morning') return 'morning-sun';
  if (part === 'evening') return 'golden-hour';
  if (part === 'night') return 'night';
  return 'afternoon-sun';
}

export function formatGreeting(
  activeMood: WeatherMood,
  liveWeather: LiveWeather | null,
  isPreviewOverride: boolean
): string {
  const part = liveWeather ? getTimeOfDayFromHour(liveWeather.localHour) : getTimeOfDayPart();

  if (isPreviewOverride) {
    const meta = MOOD_OPTIONS.find((m) => m.id === activeMood);
    if (!meta) return 'hey';
    if (activeMood === 'rainy') {
      return `rainy ${part === 'night' ? 'night' : part} · preview`;
    }
    if (activeMood === 'overcast') {
      return `overcast ${part === 'night' ? 'evening' : part} · preview`;
    }
    return `${meta.greetingPrefix} · ${meta.sampleCondition}`;
  }

  if (liveWeather) {
    const temp = `${Math.round(liveWeather.temperatureC)}°C`;
    const cond = (
      activeMood === 'night' && liveWeather.conditionLabel === 'Sunny'
        ? 'clear'
        : liveWeather.conditionLabel
    ).toLowerCase();

    if (activeMood === 'rainy') {
      const timeWord =
        part === 'morning'
          ? 'morning'
          : part === 'afternoon'
          ? 'afternoon'
          : part === 'evening'
          ? 'evening'
          : 'night';
      return `rainy ${timeWord} · ${temp}`;
    }
    if (activeMood === 'overcast') {
      const timeWord =
        part === 'morning'
          ? 'morning'
          : part === 'afternoon'
          ? 'afternoon'
          : part === 'evening'
          ? 'evening'
          : 'night';
      return `${cond} ${timeWord} · ${temp}`;
    }
    if (activeMood === 'night') {
      return `clear night · ${temp}`;
    }
    if (activeMood === 'golden-hour') {
      return `good evening · ${temp}, ${cond}`;
    }
    if (activeMood === 'morning-sun') {
      return `good morning · ${temp}, ${cond}`;
    }
    return `good afternoon · ${temp}, ${cond}`;
  }

  if (part === 'morning') return 'good morning';
  if (part === 'afternoon') return 'good afternoon';
  if (part === 'evening') return 'good evening';
  return 'cozy night';
}

const weatherCache = new Map<string, { data: LiveWeather; ts: number }>();
const WEATHER_TTL_MS = 10 * 60 * 1000;

export async function fetchLiveWeather(lat: number, lng: number): Promise<LiveWeather | null> {
  const key = `${lat.toFixed(2)}:${lng.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.ts < WEATHER_TTL_MS) {
    return cached.data;
  }

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&current=temperature_2m,weather_code,is_day&timezone=auto`;
    const resp = await fetch(url);
    if (!resp.ok) return null;

    const json = (await resp.json()) as {
      timezone?: string;
      current?: {
        time?: string;
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
      };
    };

    const temp = json.current?.temperature_2m;
    const code = json.current?.weather_code ?? 0;
    const isDay = json.current?.is_day === 1;
    const localTime = json.current?.time || '';

    if (typeof temp !== 'number') return null;

    const parsedHour = parseLocalHour(localTime);
    const localHour = parsedHour !== null ? parsedHour : isDay ? 13 : 22;

    const described = describeWeatherCode(code);
    const mood = resolveMoodFromWeather(code, isDay, localHour);

    const data: LiveWeather = {
      temperatureC: temp,
      weatherCode: code,
      conditionLabel: described.label,
      isDay,
      localTime,
      localHour,
      timezone: json.timezone,
      mood,
    };
    weatherCache.set(key, { data, ts: Date.now() });
    return data;
  } catch {
    return null;
  }
}
