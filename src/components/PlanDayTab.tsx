import { useEffect, useState } from 'react';
import { ArrowUpRight, Bookmark, BookmarkCheck, ChevronDown, Loader2 } from 'lucide-react';
import type {
  ItineraryPlan,
  TripBudget,
  TripDuration,
  TripPace,
  UserLocation,
} from '../types/vibe';
import { generateDayPlan } from '../services/placesService';
import { NotebookDoodle, PinDoodle, VegLeafDoodle } from './Doodles';

interface PlanDayTabProps {
  location: UserLocation | null;
  savedTrips: ItineraryPlan[];
  onToggleSaveTrip: (trip: ItineraryPlan) => void;
  initialPlan?: ItineraryPlan | null;
  onGoToSavedTrips?: () => void;
}

const DURATIONS: TripDuration[] = ['Half Day', '1 Day', '2 Days'];
const BUDGETS: TripBudget[] = ['Budget', 'Mid-range', 'Flexible'];
const PACES: TripPace[] = ['Relaxed', 'Balanced', 'Packed'];

export function PlanTimeline({
  plan,
  isSaved,
  onToggleSave,
  onGoToSavedTrips,
}: {
  plan: ItineraryPlan;
  isSaved: boolean;
  onToggleSave: (trip: ItineraryPlan) => void;
  onGoToSavedTrips?: () => void;
}) {
  const [openSteps, setOpenSteps] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    plan.days.forEach((day, dIdx) => {
      day.blocks.forEach((_, bIdx) => {
        initial[`${dIdx}-${bIdx}-0`] = true;
      });
    });
    return initial;
  });

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    plan.days.forEach((day, dIdx) => {
      day.blocks.forEach((_, bIdx) => {
        initial[`${dIdx}-${bIdx}-0`] = true;
      });
    });
    setOpenSteps(initial);
  }, [plan.id]);

  const toggleStep = (key: string) => {
    setOpenSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="animate-view-in">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-3">
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] text-[var(--ink-muted)] mb-1 tabular-nums">
            {plan.destination} · {plan.duration} · {plan.budget} · {plan.pace}
            {plan.vegFriendly ? ' · Veg-friendly' : ''}
          </p>
          <h3 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-[1.2] text-[var(--ink)]">
            {plan.title}
          </h3>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleSave(plan)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
              isSaved
                ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-4 h-4" strokeWidth={1.85} />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4 text-[var(--accent)]" strokeWidth={1.65} />
                <span>Save trip</span>
              </>
            )}
          </button>

          {isSaved && onGoToSavedTrips && (
            <button
              type="button"
              onClick={onGoToSavedTrips}
              className="text-[12.5px] font-medium text-[var(--accent-ink)] hover:underline cursor-pointer whitespace-nowrap"
            >
              View saved
            </button>
          )}
        </div>
      </div>

      <p className="text-[14.5px] leading-[1.6] text-[var(--ink-soft)] mb-8 max-w-[64ch]">
        {plan.summary}
      </p>

      <div className="space-y-9">
        {plan.days.map((day, dIdx) => (
          <div key={`${day.dayLabel}-${dIdx}`} className="space-y-6">
            {plan.days.length > 1 && (
              <div className="flex items-baseline gap-2.5 pb-2 border-b border-[var(--hairline)]">
                <span className="text-[18px] font-semibold text-[var(--accent-ink)]">
                  {day.dayLabel}
                </span>
                <span className="text-[13.5px] text-[var(--ink-muted)]">{day.theme}</span>
              </div>
            )}

            {day.blocks.map((block, bIdx) => (
              <section key={`${block.period}-${bIdx}`} className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
                      {block.period}
                    </h4>
                    <span className="text-[13px] font-medium text-[var(--accent-ink)] inline-flex items-center gap-1">
                      <PinDoodle className="w-3.5 h-3.5" />
                      <span>{block.clusterName}</span>
                    </span>
                  </div>
                  <span className="text-[12px] text-[var(--ink-muted)]">{block.transitNote}</span>
                </div>

                <div className="rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] divide-y divide-[var(--hairline)] overflow-hidden">
                  {block.stops.map((stop, sIdx) => {
                    const stepKey = `${dIdx}-${bIdx}-${sIdx}`;
                    const isOpen = Boolean(openSteps[stepKey]);
                    return (
                      <div key={`${stop.name}-${sIdx}`}>
                        <button
                          type="button"
                          onClick={() => toggleStep(stepKey)}
                          aria-expanded={isOpen}
                          className="w-full min-h-[60px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-hover)] theme-transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]/40"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                              <span className="font-semibold text-[var(--ink)]">{stop.time}</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{stop.kind}</span>
                              <span aria-hidden="true">·</span>
                              <span>{stop.durationStay}</span>
                            </div>
                            <div className="text-[15.5px] font-semibold text-[var(--ink)] mt-0.5 truncate">
                              {stop.name}
                            </div>
                          </div>

                          <ChevronDown
                            className={`w-4 h-4 text-[var(--ink-muted)] shrink-0 theme-transition ${
                              isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                            }`}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>

                        <div className="accordion-panel" data-open={isOpen}>
                          <div className="accordion-inner">
                            <div className="px-4 pb-4 pt-0.5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <p className="text-[13.5px] leading-[1.55] text-[var(--ink-soft)]">
                                  {stop.note}
                                </p>
                                {stop.address && (
                                  <p className="text-[12px] text-[var(--ink-muted)] truncate">
                                    {stop.address}
                                  </p>
                                )}
                              </div>

                              <a
                                href={stop.googleMapsUri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 self-start sm:self-auto min-h-[38px] inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[12.5px] font-semibold theme-transition whitespace-nowrap"
                              >
                                <span>go there</span>
                                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlanDayTab({
  location,
  savedTrips,
  onToggleSaveTrip,
  initialPlan = null,
  onGoToSavedTrips,
}: PlanDayTabProps) {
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
  const [activePlan, setActivePlan] = useState<ItineraryPlan | null>(initialPlan);

  useEffect(() => {
    if (location?.label) {
      setDestination((prev) => (prev.trim() === '' ? location.label : prev));
    }
  }, [location?.label]);

  useEffect(() => {
    if (initialPlan) {
      setActivePlan(initialPlan);
    }
  }, [initialPlan]);

  const isCurrentSaved = activePlan
    ? savedTrips.some((t) => t.id === activePlan.id)
    : false;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError('Enter a destination or neighborhood first.');
      return;
    }
    setLoading(true);
    setError(null);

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

  return (
    <div className="max-w-2xl mx-auto animate-view-in space-y-8">
      <div>
        <div className="flex items-center gap-2.5">
          <NotebookDoodle active className="w-8 h-8 shrink-0" />
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--ink)]">
            Plan My Day
          </h1>
        </div>
        <p className="text-[14.5px] text-[var(--ink-soft)] mt-1.5 leading-relaxed">
          Neighborhood-clustered stops so you skip cross-town traffic.
        </p>
      </div>

      <form
        onSubmit={handleGenerate}
        className="space-y-5 p-5 sm:p-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)]"
      >
        <div>
          <label
            htmlFor="plan-destination"
            className="block text-[13px] font-medium text-[var(--ink-soft)] mb-2"
          >
            Where are you headed?
          </label>
          <input
            id="plan-destination"
            type="text"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Neighborhood or city"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[var(--surface-strong)] text-[14.5px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40 theme-transition"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className="block text-[12.5px] font-medium text-[var(--ink-soft)] mb-2">Duration</span>
            <div className="flex flex-wrap gap-1.5">
              {DURATIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setDuration(opt)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-[12.5px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
                    duration === opt
                      ? 'bg-[var(--ink)] text-[var(--bg-from)]'
                      : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-medium text-[var(--ink-soft)] mb-2">Budget</span>
            <div className="flex flex-wrap gap-1.5">
              {BUDGETS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setBudget(opt)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-[12.5px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
                    budget === opt
                      ? 'bg-[var(--ink)] text-[var(--bg-from)]'
                      : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-medium text-[var(--ink-soft)] mb-2">Pace</span>
            <div className="flex flex-wrap gap-1.5">
              {PACES.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPace(opt)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-full text-[12.5px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
                    pace === opt
                      ? 'bg-[var(--ink)] text-[var(--bg-from)]'
                      : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => setVegFriendly((v) => !v)}
            aria-pressed={vegFriendly}
            className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
              vegFriendly
                ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                : 'bg-[var(--surface-strong)] text-[var(--ink-soft)] hover:text-[var(--ink)]'
            }`}
          >
            <VegLeafDoodle className="w-3.5 h-3.5" />
            <span>Veg-Friendly</span>
          </button>

          <button
            type="submit"
            disabled={loading || !destination.trim()}
            className="flex-1 sm:flex-initial min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[var(--accent-solid)] hover:bg-[var(--accent-solid-hover)] text-[var(--accent-on-solid)] text-[14px] font-semibold theme-transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mapping your day...</span>
              </>
            ) : (
              <span>Build my plan</span>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-[14px] text-[var(--accent-ink)] animate-view-in">
          <p>{error}</p>
        </div>
      )}

      {!activePlan && !loading && !error && (
        <div className="py-12 px-6 text-center flex flex-col items-center">
          <NotebookDoodle className="w-11 h-11 mb-3 opacity-80" />
          <p className="text-[14.5px] text-[var(--ink-muted)] max-w-[340px] leading-relaxed">
            Pick your destination and pace above to generate an expandable timeline grouped into walkable pockets.
          </p>
        </div>
      )}

      {activePlan && !loading && (
        <PlanTimeline
          plan={activePlan}
          isSaved={isCurrentSaved}
          onToggleSave={onToggleSaveTrip}
          onGoToSavedTrips={onGoToSavedTrips}
        />
      )}
    </div>
  );
}
