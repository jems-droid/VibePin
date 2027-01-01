import type { WeatherMood } from '../types/vibe';

interface WeatherWatermarkProps {
  mood: WeatherMood;
}

/**
 * Oversized minimalist Japanese stationery background watermark outlines.
 * Pure outline strokes (no fill), pointer-events: none, smooth crossfade between moods.
 */
function SunSketch() {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      className="w-full h-full"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Gentle imperfect circle */}
      <path d="M132 76C163 75 186 99 185 131C184 162 160 185 129 184C98 183 74 160 75 128C76 98 101 77 132 76Z" />
      {/* Soft wavy rays */}
      <path d="M130 56C133 43 127 33 131 20" />
      <path d="M130 204C127 217 133 227 129 240" />
      <path d="M56 130C43 127 33 133 20 129" />
      <path d="M204 130C217 133 227 127 240 131" />
      <path d="M77 77C68 66 57 62 49 51" />
      <path d="M183 183C192 194 203 198 211 209" />
      <path d="M183 77C194 68 198 57 209 49" />
      <path d="M77 183C66 192 62 203 51 211" />
      {/* Short accent ticks */}
      <path d="M161 60C166 51 168 47 173 39" strokeWidth="1.25" />
      <path d="M98 200C93 209 91 213 86 221" strokeWidth="1.25" />
      <path d="M200 100C209 95 214 93 222 89" strokeWidth="1.25" />
      <path d="M60 162C51 167 46 169 38 173" strokeWidth="1.25" />
    </svg>
  );
}

function MoonSketch() {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      className="w-full h-full"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Cute hand-drawn crescent moon */}
      <path d="M162 48C118 52 84 89 85 134C86 179 124 214 169 211C185 210 199 204 211 195C192 198 171 194 155 182C132 165 123 134 134 106C141 87 154 71 172 62C177 59 175 47 162 48Z" />
      {/* Three tiny star sparkles */}
      <path d="M70 76V96M60 86H80" strokeWidth="1.35" />
      <path d="M196 102V118M188 110H204" strokeWidth="1.3" />
      <path d="M104 42V52M99 47H109" strokeWidth="1.2" />
      <circle cx="62" cy="148" r="2.2" />
      <circle cx="206" cy="70" r="1.8" />
    </svg>
  );
}

function UmbrellaSketch() {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      className="w-full h-full"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Tiny top tip */}
      <path d="M130 58V44" />
      {/* Simple rounded canopy */}
      <path d="M44 138C45 88 83 59 130 58C178 58 215 88 216 138" />
      {/* Scalloped lower edge */}
      <path d="M44 138C56 127 74 127 87 139C100 127 117 127 130 139C143 127 160 127 173 139C186 127 204 127 216 138" />
      {/* Gentle curved canopy ribs */}
      <path d="M130 58C108 79 94 106 87 139" strokeWidth="1.25" />
      <path d="M130 58C152 79 166 106 173 139" strokeWidth="1.25" />
      <path d="M130 58V139" strokeWidth="1.25" />
      {/* J-handle */}
      <path d="M130 139V202C130 215 121 224 109 224C97 224 90 215 90 204" />
    </svg>
  );
}

function CloudSketch() {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      className="w-full h-full"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Soft minimal cloud outline */}
      <path d="M68 176H194C217 176 232 161 231 141C230 123 216 110 198 109C194 84 172 67 147 68C127 69 109 81 102 99C96 96 90 95 83 96C65 98 52 112 52 130C38 134 29 145 30 158C31 171 45 176 68 176Z" />
      {/* Secondary faint wispy curl */}
      <path d="M84 198H146" strokeWidth="1.25" />
      <path d="M158 198H178" strokeWidth="1.25" />
      <path d="M110 50C122 44 134 44 146 49" strokeWidth="1.2" />
    </svg>
  );
}

function GoldenHourSketch() {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      className="w-full h-full"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Horizon line */}
      <path d="M22 172C82 171 178 173 238 171" />
      {/* Gentle soft water reflection lines */}
      <path d="M74 192H186" strokeWidth="1.25" />
      <path d="M102 210H158" strokeWidth="1.2" />
      {/* Half-sun resting on horizon */}
      <path d="M70 171C70 135 97 109 130 109C164 109 190 135 190 171" />
      {/* Calm evening rays */}
      <path d="M130 92C132 80 128 70 130 58" />
      <path d="M85 112C76 102 70 96 62 88" />
      <path d="M175 112C184 102 190 96 198 88" />
      <path d="M52 142C41 138 35 136 25 133" strokeWidth="1.25" />
      <path d="M208 142C219 138 225 136 235 133" strokeWidth="1.25" />
    </svg>
  );
}

const WATERMARK_LIST: Array<{ id: 'sun' | 'moon' | 'umbrella' | 'cloud' | 'horizon'; render: () => React.JSX.Element }> = [
  { id: 'sun', render: () => <SunSketch /> },
  { id: 'moon', render: () => <MoonSketch /> },
  { id: 'umbrella', render: () => <UmbrellaSketch /> },
  { id: 'cloud', render: () => <CloudSketch /> },
  { id: 'horizon', render: () => <GoldenHourSketch /> },
];

function moodToWatermark(mood: WeatherMood): 'sun' | 'moon' | 'umbrella' | 'cloud' | 'horizon' {
  switch (mood) {
    case 'morning-sun':
    case 'afternoon-sun':
      return 'sun';
    case 'night':
      return 'moon';
    case 'rainy':
      return 'umbrella';
    case 'overcast':
      return 'cloud';
    case 'golden-hour':
      return 'horizon';
  }
}

export function WeatherWatermark({ mood }: WeatherWatermarkProps) {
  const activeId = moodToWatermark(mood);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {WATERMARK_LIST.map(({ id, render }) => {
        const isActive = activeId === id;
        return (
          <div
            key={id}
            style={{
              color: 'var(--doodle-stroke)',
              opacity: isActive ? 'var(--doodle-opacity)' : 0,
              transform: isActive ? 'scale(1) rotate(-4deg)' : 'scale(0.95) rotate(-8deg)',
            }}
            className="absolute -top-10 -right-14 sm:-top-12 sm:-right-12 md:top-4 md:-right-16 w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] lg:w-[440px] lg:h-[440px] transition-[opacity,transform] duration-500 ease-out"
          >
            {render()}
          </div>
        );
      })}
    </div>
  );
}
