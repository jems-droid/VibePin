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

  // When a location is already set and not editing, show a quiet editable pill
  if (location && !editing) {
    return (
      <div className={`flex flex-wrap items-center ${compact ? 'justify-end' : 'justify-center'} gap-2`}>
        <button
          type="button"
          onClick={() => {
            setDraft(location.label);
            setFormError(null);
            setEditing(true);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-[#F3EFE9] hover:bg-[#E9E2D7] border border-[#E4DCD0] text-[13px] font-medium text-[#2E2C29] transition-colors cursor-pointer max-w-[260px]"
          aria-label="Change current location"
        >
          <span className="text-[#C86D51] shrink-0">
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
          className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#E4DCD0] text-[#5C554E] hover:text-[#C86D51] hover:bg-[#F3EFE9] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4" />}
        </button>
      </div>
    );
  }

  return (
    <div className={`w-full ${compact ? 'max-w-md mx-auto' : 'max-w-sm mx-auto'} space-y-2.5`}>
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="relative flex items-center">
          <span className="absolute left-3.5 text-[#C86D51] pointer-events-none">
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
            className="w-full min-h-[48px] pl-10 pr-24 py-2.5 rounded-full bg-white border border-[#E0D8CC] text-[14px] text-[#2E2C29] placeholder:text-[#968C81] focus:outline-none focus:border-[#C86D51] focus:ring-2 focus:ring-[#C86D51]/15 transition-colors"
          />
          <button
            type="submit"
            disabled={searching || !draft.trim()}
            className="absolute right-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-[#2E2C29] hover:bg-[#C86D51] text-[#FAF8F5] text-[12.5px] font-medium transition-colors cursor-pointer disabled:opacity-45"
          >
            {searching ? '...' : 'Set'}
          </button>
        </div>

        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              onAutoLocate();
            }}
            disabled={locating}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#F3EFE9] hover:bg-[#EAE2D6] border border-[#E4DCD0] text-[13px] font-medium text-[#2E2C29] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#C86D51]" />
            ) : (
              <Crosshair className="w-4 h-4 text-[#C86D51]" />
            )}
            <span>{locating ? 'Finding you...' : 'Use my current location'}</span>
          </button>

          {location && (
            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setFormError(null);
              }}
              aria-label="Cancel editing location"
              className="w-10 h-10 inline-flex items-center justify-center rounded-full border border-[#E4DCD0] text-[#7C736A] hover:text-[#2E2C29] hover:bg-[#F3EFE9] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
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
            className="text-[11.5px] text-[#8A8075] hover:text-[#C86D51] underline decoration-[#D6CDC1] cursor-pointer"
          >
            Clear saved location
          </button>
        </div>
      )}

      {activeError && (
        <p className="text-center text-[12.5px] text-[#A24E35] leading-snug">{activeError}</p>
      )}
    </div>
  );
}
