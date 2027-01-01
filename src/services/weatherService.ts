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
    label: 'Morning Sun',
    sampleCondition: 'Sunny',
    greetingPrefix: 'Good morning',
  },
  {
    id: 'afternoon-sun',
    label: 'Afternoon',
    sampleCondition: 'Clear',
    greetingPrefix: 'Warm afternoon',
  },
  {
    id: 'overcast',
    label: 'Overcast',
    sampleCondition: 'Cloudy',
    greetingPrefix: 'Misty day',
  },
  {
    id: 'rainy',
    label: 'Rainy',
    sampleCondition: 'Drizzle',
    greetingPrefix: 'Rainy day',
  },
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    sampleCondition: 'Golden hour',
    greetingPrefix: 'Good evening',
  },
  {
    id: 'night',
    label: 'Night',
    sampleCondition: 'Clear night',
    greetingPrefix: 'Cozy night',
  },
];

export function getTimeOfDayPart(date: Date = new Date()): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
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
  date: Date = new Date()
): WeatherMood {
  const part = getTimeOfDayPart(date);
  const { kind } = describeWeatherCode(weatherCode);

  if (kind === 'rainy') return 'rainy';
  if (!isDay || part === 'night') return 'night';
  if (kind === 'overcast') return 'overcast';
  if (part === 'morning') return 'morning-sun';
  if (part === 'evening') return 'golden-hour';
  return 'afternoon-sun';
}

export function formatGreeting(
  activeMood: WeatherMood,
  liveWeather: LiveWeather | null,
  isPreviewOverride: boolean
): string {
  const part = getTimeOfDayPart();

  if (isPreviewOverride) {
    const meta = MOOD_OPTIONS.find((m) => m.id === activeMood);
    if (!meta) return 'Hello';
    if (activeMood === 'rainy') {
      return `Rainy ${part === 'night' ? 'night' : part} · Preview`;
    }
    if (activeMood === 'overcast') {
      return `Overcast ${part === 'night' ? 'evening' : part} · Preview`;
    }
    return `${meta.greetingPrefix} · ${meta.sampleCondition}`;
  }

  if (liveWeather) {
    const temp = `${Math.round(liveWeather.temperatureC)}°C`;
    const cond =
      activeMood === 'night' && liveWeather.conditionLabel === 'Sunny'
        ? 'Clear'
        : liveWeather.conditionLabel;

    if (activeMood === 'rainy') {
      const timeWord = part === 'morning' ? 'morning' : part === 'afternoon' ? 'afternoon' : part === 'evening' ? 'evening' : 'night';
      return `Rainy ${timeWord} · ${temp}`;
    }
    if (activeMood === 'overcast') {
      const timeWord = part === 'morning' ? 'morning' : part === 'afternoon' ? 'afternoon' : part === 'evening' ? 'evening' : 'night';
      return `${cond} ${timeWord} · ${temp}`;
    }
    if (activeMood === 'night') {
      return `Clear night · ${temp}`;
    }
    if (activeMood === 'golden-hour') {
      return `Good evening · ${temp}, ${cond}`;
    }
    if (activeMood === 'morning-sun') {
      return `Good morning · ${temp}, ${cond}`;
    }
    return `Good afternoon · ${temp}, ${cond}`;
  }

  if (part === 'morning') return 'Good morning';
  if (part === 'afternoon') return 'Good afternoon';
  if (part === 'evening') return 'Good evening';
  return 'Cozy night';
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
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(lat))}&longitude=${encodeURIComponent(String(lng))}&current=temperature_2m,weather_code,is_day`;
    const resp = await fetch(url);
    if (!resp.ok) return null;

    const json = (await resp.json()) as {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        is_day?: number;
      };
    };

    const temp = json.current?.temperature_2m;
    const code = json.current?.weather_code ?? 0;
    const isDay = json.current?.is_day === 1;

    if (typeof temp !== 'number') return null;

    const described = describeWeatherCode(code);
    const mood = resolveMoodFromWeather(code, isDay);

    const data: LiveWeather = {
      temperatureC: temp,
      weatherCode: code,
      conditionLabel: described.label,
      isDay,
      mood,
    };
    weatherCache.set(key, { data, ts: Date.now() });
    return data;
  } catch {
    return null;
  }
}
