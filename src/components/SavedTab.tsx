import { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import type { ItineraryPlan, PageView, PlaceItem } from '../types/vibe';
import { WALKABLE_RADIUS_METERS } from '../services/placesService';
import { SavedDoodle } from './Doodles';
import { EditorialSpotRow } from './PlaceEditorialView';
import { PlanTimeline } from './PlanDayTab';

interface SavedTabProps {
  savedPlaces: PlaceItem[];
  savedTrips: ItineraryPlan[];
  onToggleSavePlace: (place: PlaceItem) => void;
  onToggleSaveTrip: (trip: ItineraryPlan) => void;
  onDeleteTrip: (id: string) => void;
  onNavigate: (page: PageView) => void;
  initialView?: 'places' | 'trips';
}

export function SavedTab({
  savedPlaces,
  savedTrips,
  onToggleSavePlace,
  onToggleSaveTrip,
  onDeleteTrip,
  onNavigate,
  initialView = 'places',
}: SavedTabProps) {
  const [view, setView] = useState<'places' | 'trips'>(initialView);
  const [selectedTrip, setSelectedTrip] = useState<ItineraryPlan | null>(null);
  const savedIds = new Set(savedPlaces.map((p) => p.id));

  if (selectedTrip) {
    const stillSaved = savedTrips.some((t) => t.id === selectedTrip.id);
    return (
      <div className="max-w-2xl mx-auto animate-view-in space-y-6">
        <button
          type="button"
          onClick={() => setSelectedTrip(null)}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 -ml-2 rounded-full text-[13.5px] font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)] theme-transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.7} />
          <span>Back to saved trips</span>
        </button>

        <PlanTimeline
          plan={selectedTrip}
          isSaved={stillSaved}
          onToggleSave={(trip) => {
            onToggleSaveTrip(trip);
            if (stillSaved) setSelectedTrip(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto animate-view-in space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--ink)]">
            Saved
          </h1>
          <p className="text-[14.5px] text-[var(--ink-soft)] mt-1">
            Your bookmarked spots and day plans on this device.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)]">
          <button
            type="button"
            onClick={() => setView('places')}
            className={`min-h-[36px] px-4 py-1.5 rounded-full text-[13px] font-medium tabular-nums theme-transition cursor-pointer whitespace-nowrap ${
              view === 'places'
                ? 'bg-[var(--ink)] text-[var(--bg-from)]'
                : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            Places ({savedPlaces.length})
          </button>
          <button
            type="button"
            onClick={() => setView('trips')}
            className={`min-h-[36px] px-4 py-1.5 rounded-full text-[13px] font-medium tabular-nums theme-transition cursor-pointer whitespace-nowrap ${
              view === 'trips'
                ? 'bg-[var(--ink)] text-[var(--bg-from)]'
                : 'text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            Trips ({savedTrips.length})
          </button>
        </div>
      </div>

      {view === 'places' && (
        savedPlaces.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-3">
            <SavedDoodle className="w-12 h-12 mx-auto" />
            <p className="text-[16px] font-semibold text-[var(--ink)]">No saved spots yet</p>
            <p className="text-[13.5px] text-[var(--ink-muted)] max-w-[300px] mx-auto leading-relaxed">
              Tap Save on any spot in Right Now or Explore to keep your shortlist here.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('right-now')}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[13px] font-semibold theme-transition cursor-pointer"
              >
                Find spots nearby
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {savedPlaces.map((place, idx) => (
              <EditorialSpotRow
                key={place.id}
                place={place}
                index={idx}
                travelBand={place.distanceMeters < WALKABLE_RADIUS_METERS ? 'walkable' : 'drive'}
                mode={
                  place.category === 'proper_meal' ||
                  place.category === 'quick_bite' ||
                  place.category === 'tea_cafe'
                    ? 'food'
                    : 'explore'
                }
                isSaved={savedIds.has(place.id)}
                onToggleSave={onToggleSavePlace}
              />
            ))}
          </div>
        )
      )}

      {view === 'trips' && (
        savedTrips.length === 0 ? (
          <div className="py-16 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-3">
            <SavedDoodle className="w-12 h-12 mx-auto" />
            <p className="text-[16px] font-semibold text-[var(--ink)]">No saved trips yet</p>
            <p className="text-[13.5px] text-[var(--ink-muted)] max-w-[300px] mx-auto leading-relaxed">
              Build a neighborhood-clustered day plan and save it here for easy access later.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('plan')}
                className="min-h-[42px] px-5 py-2 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[13px] font-semibold theme-transition cursor-pointer"
              >
                Plan a day
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {savedTrips.map((trip) => (
              <div
                key={trip.id}
                className="p-5 rounded-2xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--hairline)] theme-transition flex items-start justify-between gap-3"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTrip(trip)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-[12px] text-[var(--ink-muted)] tabular-nums mb-1">
                    {trip.duration} · {trip.budget} · {trip.pace}
                  </p>
                  <h3 className="text-[18px] font-semibold leading-snug text-[var(--ink)] truncate">
                    {trip.title}
                  </h3>
                  <p className="text-[13.5px] text-[var(--ink-soft)] mt-1 truncate">
                    {trip.destination}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteTrip(trip.id)}
                  aria-label={`Remove ${trip.title}`}
                  className="w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full bg-[var(--surface-strong)] text-[var(--ink-muted)] hover:text-[var(--accent-ink)] theme-transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                </button>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
