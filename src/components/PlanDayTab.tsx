import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Loader2, Trash2 } from 'lucide-react';
import type {
  ItineraryPlan,
  TripBudget,
  TripDuration,
  TripPace,
  UserLocation,
} from '../types/vibe';
import { generateDayPlan } from '../services/placesService';
import {
  ArrowOutDoodle,
  NotebookDoodle,
  PinDoodle,
  SquiggleDivider,
  VegLeafDoodle,
} from './Doodles';

interface PlanDayTabProps {
  location: UserLocation | null;
}

const DURATIONS: TripDuration[] = ['Half Day', '1 Day', '2 Days'];
const BUDGETS: TripBudget[] = ['Budget', 'Mid-range', 'Flexible'];
const PACES: TripPace[] = ['Relaxed', 'Balanced', 'Packed'];

const STORAGE_KEY = 'vibepin_saved_trips';

function loadSavedTrips(): ItineraryPlan[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function PlanDayTab({ location }: PlanDayTabProps) {
  const [destination, setDestination] = useState(location?.label || '');
  const [duration, setDuration] = useState<TripDuration>('1 Day');
  const [budget, setBudget] = useState<TripBudget>('Mid-range');
  const [pace, setPace] = useState<TripPace>('Balanced');
  const [vegFriendly, setVegFriendly] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vibepin_veg_only') === 'true';
    } catch {
      return false;
    }
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePlan, setActivePlan] = useState<ItineraryPlan | null>(null);
  const [savedTrips, setSavedTrips] = useState<ItineraryPlan[]>(loadSavedTrips);
  const [showSavedList, setShowSavedList] = useState(false);

  // Sync destination when user sets location for the first time
  useEffect(() => {
    if (location?.label) {
      setDestination((prev) => (prev.trim() === '' ? location.label : prev));
    }
  }, [location?.label]);

  const isCurrentSaved = activePlan
    ? savedTrips.some((t) => t.id === activePlan.id)
    : false;

  const persistTrips = (next: ItineraryPlan[]) => {
    setSavedTrips(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError('Enter a destination or neighborhood first.');
      return;
    }
    setLoading(true);
    setError(null);
    setShowSavedList(false);

    try {
      const plan = await generateDayPlan({
        destination: destination.trim(),
        duration,
        budget,
        pace,
        vegFriendly,
        lat: location?.lat,
        lng: location?.lng,
      });
      setActivePlan(plan);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate a plan right now. Please try again.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToggle = () => {
    if (!activePlan) return;
    if (isCurrentSaved) {
      persistTrips(savedTrips.filter((t) => t.id !== activePlan.id));
    } else {
      persistTrips([activePlan, ...savedTrips.filter((t) => t.id !== activePlan.id)]);
    }
  };

  const handleDeleteSaved = (id: string) => {
    persistTrips(savedTrips.filter((t) => t.id !== id));
    if (activePlan?.id === id) {
      setActivePlan(null);
    }
  };

  return (
    <section className="pt-2 pb-6 animate-soft-in max-w-xl mx-auto w-full">
      {/* Header + saved trips toggle */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="font-editorial text-[26px] leading-tight text-[#2E2C29]">
            Plan My Day
          </h2>
          <p className="text-[13.5px] text-[#6E665E] mt-1">
            Stops clustered by neighborhood so you skip cross-town traffic.
          </p>
        </div>

        {savedTrips.length > 0 && (
          <button
            type="button"
            onClick={() => setShowSavedList((v) => !v)}
            className="shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EFE9] hover:bg-[#EAE3D8] text-[12px] font-medium text-[#2E2C29] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#C86D51]" />
            <span className="tabular-nums">Saved ({savedTrips.length})</span>
          </button>
        )}
      </div>

      {/* Saved trips drawer */}
      {showSavedList && savedTrips.length > 0 && (
        <div className="mb-6 pb-5 border-b border-[#EBE6DF] space-y-2.5 animate-soft-in">
          <p className="text-xs text-[#7C736A]">Your saved itineraries</p>
          {savedTrips.map((trip) => (
            <div
              key={trip.id}
              className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-xl bg-white border border-[#EBE6DF]"
            >
              <button
                type="button"
                onClick={() => {
                  setActivePlan(trip);
                  setShowSavedList(false);
                }}
                className="flex-1 text-left cursor-pointer min-w-0"
              >
                <div className="font-editorial text-[16px] text-[#2E2C29] truncate">
                  {trip.title}
                </div>
                <div className="text-[12px] text-[#7C736A] truncate">
                  {trip.destination} · {trip.duration} · {trip.pace}
                </div>
              </button>
              <button
                type="button"
                onClick={() => handleDeleteSaved(trip.id)}
                aria-label={`Remove ${trip.title}`}
                className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#8A8075] hover:text-[#C86D51] hover:bg-[#F3EFE9] transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Simple inputs form */}
      <form onSubmit={handleGenerate} className="space-y-4 pb-6 border-b border-[#EBE6DF]">
        <div>
          <label
            htmlFor="plan-destination"
            className="block text-[12.5px] font-medium text-[#5C554E] mb-1.5"
          >
            Destination or neighborhood
          </label>
          <input
            id="plan-destination"
            type="text"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Where are you headed?"
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white border border-[#E3DBD0] text-[14px] text-[#2E2C29] placeholder:text-[#9C9287] focus:outline-none focus:border-[#C86D51] focus:ring-2 focus:ring-[#C86D51]/15 transition-colors"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {/* Duration */}
          <div>
            <span className="block text-[12.5px] font-medium text-[#5C554E] mb-1.5">Duration</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2EDE6] rounded-xl">
              {DURATIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDuration(opt)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    duration === opt
                      ? 'bg-white text-[#2E2C29] shadow-[0_1px_4px_rgba(46,44,41,0.08)]'
                      : 'text-[#6E665E] hover:text-[#2E2C29]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div>
            <span className="block text-[12.5px] font-medium text-[#5C554E] mb-1.5">Budget</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2EDE6] rounded-xl">
              {BUDGETS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBudget(opt)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    budget === opt
                      ? 'bg-white text-[#2E2C29] shadow-[0_1px_4px_rgba(46,44,41,0.08)]'
                      : 'text-[#6E665E] hover:text-[#2E2C29]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Pace */}
          <div>
            <span className="block text-[12.5px] font-medium text-[#5C554E] mb-1.5">Pace</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#F2EDE6] rounded-xl">
              {PACES.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPace(opt)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                    pace === opt
                      ? 'bg-white text-[#2E2C29] shadow-[0_1px_4px_rgba(46,44,41,0.08)]'
                      : 'text-[#6E665E] hover:text-[#2E2C29]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Veg-friendly toggle + submit */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setVegFriendly((v) => !v)}
            aria-pressed={vegFriendly}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              vegFriendly
                ? 'bg-[#5E745B]/12 border-[#5E745B] text-[#3F533C]'
                : 'bg-transparent border-[#DDD5C9] text-[#5C554E] hover:bg-[#F3EFE9]'
            }`}
          >
            <VegLeafDoodle className="w-4 h-4" />
            <span>Veg-Friendly</span>
          </button>

          <button
            type="submit"
            disabled={loading || !destination.trim()}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#C86D51] hover:bg-[#AE573D] text-[#FAF8F5] text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mapping your day...</span>
              </>
            ) : (
              <>
                <span>Build my plan</span>
                <ArrowOutDoodle className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Real error display without mock substitutions */}
      {error && (
        <div className="mt-5 p-4 rounded-xl bg-[#F8EFEA] border border-[#E5C9BC] text-[13.5px] text-[#5C3A2E] animate-soft-in">
          <p>{error}</p>
        </div>
      )}

      {/* Calm prompt when no plan generated yet */}
      {!activePlan && !loading && !error && (
        <div className="py-10 text-center flex flex-col items-center">
          <NotebookDoodle className="w-11 h-11 mb-2.5 opacity-80" />
          <p className="text-[14px] text-[#5C554E] max-w-[300px] leading-relaxed">
            Enter where you’re going and pick your pace — we’ll cluster morning, afternoon, and evening stops into walkable pockets.
          </p>
        </div>
      )}

      {/* Rendered neighborhood-clustered itinerary */}
      {activePlan && !loading && (
        <div className="mt-7 animate-soft-in">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div>
              <p className="text-[12px] text-[#7C736A] mb-1">
                {activePlan.duration} · {activePlan.budget} · {activePlan.pace}
                {activePlan.vegFriendly ? ' · Veg-friendly' : ''}
              </p>
              <h3 className="font-editorial text-[26px] leading-[1.15] text-[#2E2C29]">
                {activePlan.title}
              </h3>
            </div>

            <button
              type="button"
              onClick={handleSaveToggle}
              className={`shrink-0 min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isCurrentSaved
                  ? 'bg-[#2E2C29] border-[#2E2C29] text-[#FAF8F5]'
                  : 'bg-white border-[#DDD5C9] text-[#2E2C29] hover:bg-[#F3EFE9]'
              }`}
            >
              {isCurrentSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 text-[#C86D51]" />
                  <span>Save trip</span>
                </>
              )}
            </button>
          </div>

          <p className="text-[14px] leading-relaxed text-[#5C554E] mb-6">
            {activePlan.summary}
          </p>

          <div className="space-y-8">
            {activePlan.days.map((day, dayIdx) => (
              <div key={`${day.dayLabel}-${dayIdx}`} className="space-y-6">
                {activePlan.days.length > 1 && (
                  <div className="flex items-baseline gap-2.5 pb-2 border-b border-[#EBE6DF]">
                    <span className="font-editorial text-xl text-[#C86D51]">{day.dayLabel}</span>
                    <span className="text-[13px] text-[#6E665E]">{day.theme}</span>
                  </div>
                )}

                {day.blocks.map((block, bIdx) => (
                  <div key={`${block.period}-${bIdx}`} className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1.5 border-b border-[#EBE6DF]">
                      <div className="flex items-baseline gap-2">
                        <h4 className="font-editorial text-[20px] text-[#2E2C29]">
                          {block.period}
                        </h4>
                        <span className="text-[13px] text-[#C86D51] font-medium inline-flex items-center gap-1">
                          <PinDoodle className="w-3.5 h-3.5" />
                          <span>{block.clusterName}</span>
                        </span>
                      </div>
                      <span className="text-[12px] text-[#7C736A]">{block.transitNote}</span>
                    </div>

                    <div className="divide-y divide-[#EFEAE2]">
                      {block.stops.map((stop, sIdx) => (
                        <div
                          key={`${stop.name}-${sIdx}`}
                          className="py-4 flex items-start justify-between gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-[12px] text-[#7C736A] tabular-nums mb-1">
                              <span className="font-semibold text-[#2E2C29]">{stop.time}</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{stop.kind}</span>
                              <span aria-hidden="true">·</span>
                              <span>{stop.durationStay}</span>
                            </div>
                            <h5 className="font-editorial text-[18px] leading-snug text-[#2E2C29]">
                              {stop.name}
                            </h5>
                            <p className="text-[13.5px] leading-relaxed text-[#5C554E] mt-1">
                              {stop.note}
                            </p>
                          </div>

                          <a
                            href={stop.googleMapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 mt-1 min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#F3EFE9] hover:bg-[#2E2C29] text-[#2E2C29] hover:text-[#FAF8F5] text-[12px] font-medium transition-colors whitespace-nowrap"
                          >
                            <span>go there</span>
                            <ArrowOutDoodle className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <div className="mt-8 flex justify-center">
            <SquiggleDivider />
          </div>
        </div>
      )}
    </section>
  );
}
