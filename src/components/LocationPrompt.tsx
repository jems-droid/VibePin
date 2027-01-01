import { useState } from 'react';
import { Crosshair, Loader2, X } from 'lucide-react';
import type { UserLocation } from '../types/vibe';
import { geocodeLocationLabel } from '../services/placesService';
import { PinDoodle } from './Doodles';

interface LocationPromptProps {
  location: UserLocation | null;
  locating: boolean;
  locationError: string | null;
  onAutoLocate: () => void;
  onSetLocation: (loc: UserLocation) => void;
  onClearLocation?: () => void;
  compact?: boolean;
}

export function LocationPrompt({
  location,
  locating,
  locationError,
  onAutoLocate,
  onSetLocation,
  onClearLocation,
  compact = false,
}: LocationPromptProps) {
  const [draft, setDraft] = useState('');
  const [searching, setSearching] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [editing, setEditing] = useState(!location);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) {
      setFormError('Enter a neighborhood, street, or city first.');
      return;
    }
    setSearching(true);
    setFormError(null);
    try {
      const res = await geocodeLocationLabel(cleaned);
      if (res.location) {
        onSetLocation(res.location);
        setDraft('');
        setEditing(false);
      } else {
        setFormError(res.error || 'Could not find that place.');
      }
    } finally {
      setSearching(false);
    }
  };

  const activeError = formError || locationError;

  // Compact editable location pill once set
  if (location && !editing) {
    return (
      <div className={`inline-flex items-center ${compact ? 'justify-start' : 'justify-center'} gap-1.5 min-w-0`}>
        <button
          type="button"
          onClick={() => {
            setDraft(location.label);
            setFormError(null);
            setEditing(true);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--hairline)] text-[13px] font-medium text-[var(--ink)] theme-transition cursor-pointer max-w-[240px] sm:max-w-[300px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
          aria-label="Change current location"
        >
          <span className="text-[var(--accent)] shrink-0">
            <PinDoodle className="w-4 h-4" />
          </span>
          <span className="truncate">{location.label}</span>
        </button>

        <button
          type="button"
          onClick={onAutoLocate}
          disabled={locating}
          title="Refresh GPS location"
          aria-label="Refresh GPS location"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--hairline)] text-[var(--ink-soft)] hover:text-[var(--accent)] theme-transition cursor-pointer disabled:opacity-50 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
        >
          {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" strokeWidth={1.65} />}
        </button>
      </div>
    );
  }

  return (
    <div className={`w-full ${compact ? 'max-w-md' : 'max-w-md mx-auto'} space-y-2.5 animate-view-in`}>
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="relative flex items-center">
          <span className="absolute left-4 text-[var(--accent)] pointer-events-none">
            <PinDoodle className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (formError) setFormError(null);
            }}
            placeholder="Where are you?"
            aria-label="Where are you?"
            className="w-full min-h-[48px] pl-10 pr-20 py-2.5 rounded-full bg-[var(--surface)] border border-[var(--hairline)] text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:bg-[var(--surface-hover)] focus:ring-2 focus:ring-[var(--accent)]/35 theme-transition"
          />
          <button
            type="submit"
            disabled={searching || !draft.trim()}
            className="absolute right-1.5 min-h-[36px] px-4 py-1.5 rounded-full bg-[var(--ink)] hover:bg-[var(--accent-solid)] text-[var(--bg-from)] hover:text-[var(--accent-on-solid)] text-[12.5px] font-semibold theme-transition cursor-pointer disabled:opacity-35 whitespace-nowrap"
          >
            {searching ? '...' : 'Set'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onAutoLocate();
            }}
            disabled={locating}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[var(--accent-soft)] hover:opacity-90 text-[13px] font-medium text-[var(--accent-ink)] theme-transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Crosshair className="w-4 h-4" strokeWidth={1.75} />
            )}
            <span>{locating ? 'Finding you...' : 'Use my location'}</span>
          </button>

          {location && (
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setFormError(null);
              }}
              aria-label="Cancel editing location"
              className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] theme-transition cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.65} />
            </button>
          )}
        </div>
      </form>

      {location && onClearLocation && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              onClearLocation();
              setDraft('');
              setFormError(null);
            }}
            className="text-[12px] text-[var(--ink-muted)] hover:text-[var(--accent-ink)] underline decoration-[var(--hairline)] cursor-pointer theme-transition"
          >
            Clear saved location
          </button>
        </div>
      )}

      {activeError && (
        <p className="text-center text-[12.5px] text-[var(--accent-ink)] leading-snug">{activeError}</p>
      )}
    </div>
  );
}
