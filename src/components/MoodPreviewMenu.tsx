import { useEffect, useRef, useState } from 'react';
import { Cloud, CloudRain, Moon, Sun, Sunrise, Sunset, RotateCcw } from 'lucide-react';
import type { WeatherMood } from '../types/vibe';
import { MOOD_OPTIONS } from '../services/weatherService';

interface MoodPreviewMenuProps {
  activeMood: WeatherMood;
  overrideMood: WeatherMood | null;
  onSelectMood: (mood: WeatherMood | null) => void;
}

function MoodIcon({ mood, className = 'w-4 h-4' }: { mood: WeatherMood; className?: string }) {
  switch (mood) {
    case 'morning-sun':
      return <Sunrise className={className} strokeWidth={1.65} />;
    case 'afternoon-sun':
      return <Sun className={className} strokeWidth={1.65} />;
    case 'overcast':
      return <Cloud className={className} strokeWidth={1.65} />;
    case 'rainy':
      return <CloudRain className={className} strokeWidth={1.65} />;
    case 'golden-hour':
      return <Sunset className={className} strokeWidth={1.65} />;
    case 'night':
      return <Moon className={className} strokeWidth={1.65} />;
  }
}

export function MoodPreviewMenu({
  activeMood,
  overrideMood,
  onSelectMood,
}: MoodPreviewMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Preview weather and time mood"
        title="Preview mood"
        className={`w-10 h-10 inline-flex items-center justify-center rounded-full theme-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40 ${
          open || overrideMood
            ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
            : 'bg-[var(--surface)] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
        }`}
      >
        <MoodIcon mood={activeMood} className="w-[18px] h-[18px]" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 p-1.5 rounded-2xl bg-[var(--menu-bg)] border border-[var(--hairline)] backdrop-blur-md z-50 animate-view-in"
        >
          <p className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-[var(--ink-muted)]">
            mood
          </p>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onSelectMood(null);
              setOpen(false);
            }}
            className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-left theme-transition cursor-pointer ${
              overrideMood === null
                ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={1.7} />
            <span>live weather</span>
          </button>

          <div className="my-1 border-t border-[var(--hairline)]" />

          {MOOD_OPTIONS.map((opt) => {
            const isSelected = overrideMood === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectMood(opt.id);
                  setOpen(false);
                }}
                className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl flex items-center gap-2.5 text-[13px] font-medium text-left theme-transition cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                    : 'text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                }`}
              >
                <MoodIcon mood={opt.id} className="w-4 h-4 shrink-0" />
                <span>{opt.label.toLowerCase()}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
