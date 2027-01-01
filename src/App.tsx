import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type {
  ExploreCategory,
  FoodCategory,
  ItineraryPlan,
  LiveWeather,
  PageView,
  PlaceItem,
  SplitPlacesResult,
  UserLocation,
  WeatherMood,
} from './types/vibe';
import {
  fetchExploreSplit,
  fetchRightNowSplit,
  reverseGeocodeCoords,
} from './services/placesService';
import {
  fetchLiveWeather,
  formatGreeting,
  getDefaultMoodForClock,
} from './services/weatherService';
import { LocationPrompt } from './components/LocationPrompt';
import { MoodPreviewMenu } from './components/MoodPreviewMenu';
import { PlaceEditorialView } from './components/PlaceEditorialView';
import { PlanDayTab } from './components/PlanDayTab';
import { SavedTab } from './components/SavedTab';
import { WeatherWatermark } from './components/WeatherWatermark';
import {
  CompassDoodle,
  HungryDoodle,
  NotebookDoodle,
  VegLeafDoodle,
  VibeCharacterSketch,
} from './components/Doodles';

const FOOD_CHIPS: Array<{ id: FoodCategory; label: string }> = [
  { id: 'proper_meal', label: 'Proper Meal' },
  { id: 'quick_bite', label: 'Quick Bite' },
  { id: 'tea_cafe', label: 'Tea / Cafe' },
];

const EXPLORE_CHIPS: Array<{ id: ExploreCategory; label: string }> = [
  { id: 'chill_views', label: 'Chill / Views' },
  { id: 'parks_walks', label: 'Parks / Walks' },
  { id: 'culture_sights', label: 'Culture & Sights' },
  { id: 'shopping_browse', label: 'Shopping / Browse' },
];

const MODE_CARDS: Array<{
  id: 'right-now' | 'explore' | 'plan';
  title: string;
  subtitle: string;
}> = [
  {
    id: 'right-now',
    title: 'Right Now',
    subtitle: 'Food & cafes nearby',
  },
  {
    id: 'explore',
    title: 'Explore',
    subtitle: 'Sights, parks & spots',
  },
  {
    id: 'plan',
    title: 'Plan My Day',
    subtitle: 'Clustered day plan',
  },
];

const EMPTY_SPLIT: SplitPlacesResult = { walkable: [], byDrive: [] };

const SAVED_PLACES_KEY = 'vibepin_saved_places';
const SAVED_TRIPS_KEY = 'vibepin_saved_trips';

function loadSavedPlaces(): PlaceItem[] {
  try {
    const raw = localStorage.getItem(SAVED_PLACES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSavedTrips(): ItineraryPlan[] {
  try {
    const raw = localStorage.getItem(SAVED_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [page, setPage] = useState<PageView>('home');
  const [savedInitialView, setSavedInitialView] = useState<'places' | 'trips'>('places');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Never pre-fill a hardcoded default city; start empty unless the user saved one
  const [location, setLocation] = useState<UserLocation | null>(() => {
    try {
      const saved = localStorage.getItem('vibepin_location');
      if (saved) {
        const parsed = JSON.parse(saved) as UserLocation;
        if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number' && parsed.label) {
          return parsed;
        }
      }
    } catch {
      // Leave null
    }
    return null;
  });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  // Dynamic weather & mood state (live Open-Meteo + optional preview override)
  const [liveWeather, setLiveWeather] = useState<LiveWeather | null>(null);
  const [overrideMood, setOverrideMood] = useState<WeatherMood | null>(null);

  const activeMood: WeatherMood =
    overrideMood ?? liveWeather?.mood ?? getDefaultMoodForClock();

  const greetingText = useMemo(
    () => formatGreeting(activeMood, liveWeather, overrideMood !== null),
    [activeMood, liveWeather, overrideMood]
  );

  // Sync active mood onto <html> so background, scroll area, and Night mode stay cohesive
  useEffect(() => {
    document.documentElement.dataset.mood = activeMood;
  }, [activeMood]);

  // Fetch live weather from Open-Meteo whenever location changes
  useEffect(() => {
    if (!location) {
      setLiveWeather(null);
      return;
    }
    let cancelled = false;
    fetchLiveWeather(location.lat, location.lng).then((data) => {
      if (!cancelled && data) {
        setLiveWeather(data);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [location]);

  // Right Now state
  const [foodCategory, setFoodCategory] = useState<FoodCategory>('proper_meal');
  const [vegOnly, setVegOnly] = useState<boolean>(() => {
    try {
      return localStorage.getItem('vibepin_veg_only') === 'true';
    } catch {
      return false;
    }
  });
  const [foodSplit, setFoodSplit] = useState<SplitPlacesResult>(EMPTY_SPLIT);
  const [foodLoading, setFoodLoading] = useState(false);

  // Explore state
  const [exploreCategory, setExploreCategory] = useState<ExploreCategory>('chill_views');
  const [exploreSplit, setExploreSplit] = useState<SplitPlacesResult>(EMPTY_SPLIT);
  const [exploreLoading, setExploreLoading] = useState(false);

  // Saved places & trips (localStorage)
  const [savedPlaces, setSavedPlaces] = useState<PlaceItem[]>(loadSavedPlaces);
  const [savedTrips, setSavedTrips] = useState<ItineraryPlan[]>(loadSavedTrips);
  const savedPlaceIds = useMemo(
    () => new Set(savedPlaces.map((p) => p.id)),
    [savedPlaces]
  );
  const totalSaved = savedPlaces.length + savedTrips.length;

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('vibepin_veg_only', String(vegOnly));
    } catch {
      // Ignore storage errors
    }
  }, [vegOnly]);

  const handleToggleSavePlace = useCallback((place: PlaceItem) => {
    setSavedPlaces((prev) => {
      const exists = prev.some((p) => p.id === place.id);
      const next = exists ? prev.filter((p) => p.id !== place.id) : [place, ...prev];
      try {
        localStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleSaveTrip = useCallback((trip: ItineraryPlan) => {
    setSavedTrips((prev) => {
      const exists = prev.some((t) => t.id === trip.id);
      const next = exists ? prev.filter((t) => t.id !== trip.id) : [trip, ...prev];
      try {
        localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleDeleteTrip = useCallback((id: string) => {
    setSavedTrips((prev) => {
      const next = prev.filter((t) => t.id !== id);
      try {
        localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSetLocation = useCallback((next: UserLocation) => {
    setLocation(next);
    setLocationError(null);
    try {
      localStorage.setItem('vibepin_location', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleClearLocation = useCallback(() => {
    setLocation(null);
    setLocationError(null);
    setFoodSplit(EMPTY_SPLIT);
    setExploreSplit(EMPTY_SPLIT);
    setLiveWeather(null);
    try {
      localStorage.removeItem('vibepin_location');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleAutoLocate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setLocationError('GPS isn’t available in this browser. Type your area above instead.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const label = await reverseGeocodeCoords(lat, lng);
        handleSetLocation({ label, lat, lng, isAutoDetected: true });
        setLocating(false);
      },
      () => {
        setLocationError('Location permission denied. Type your neighborhood or city above.');
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 300000 }
    );
  }, [handleSetLocation]);

  // Fetch Right Now only when viewing that mode AND location is set
  useEffect(() => {
    if (page !== 'right-now' || !location) return;
    let cancelled = false;
    setFoodLoading(true);
    fetchRightNowSplit({
      location,
      category: foodCategory,
      vegOnly,
    })
      .then((res) => {
        if (!cancelled) setFoodSplit(res);
      })
      .finally(() => {
        if (!cancelled) setFoodLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, location, foodCategory, vegOnly]);

  // Fetch Explore only when viewing that mode AND location is set
  useEffect(() => {
    if (page !== 'explore' || !location) return;
    let cancelled = false;
    setExploreLoading(true);
    fetchExploreSplit({
      location,
      category: exploreCategory,
    })
      .then((res) => {
        if (!cancelled) setExploreSplit(res);
      })
      .finally(() => {
        if (!cancelled) setExploreLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, location, exploreCategory]);

  const navigateTo = (target: PageView) => {
    if (target === 'saved') setSavedInitialView('places');
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderLocationGate = (mode: 'right-now' | 'explore') => (
    <div className="my-6 py-12 px-6 rounded-2xl bg-[var(--surface)] border border-[var(--hairline)] text-center space-y-5 animate-view-in">
      {mode === 'right-now' ? (
        <HungryDoodle active className="w-11 h-11 mx-auto" />
      ) : (
        <CompassDoodle active className="w-11 h-11 mx-auto" />
      )}
      <div className="space-y-1.5">
        <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
          Set your location first
        </h2>
        <p className="text-[14px] text-[var(--ink-soft)] max-w-[330px] mx-auto leading-relaxed">
          {mode === 'right-now'
            ? 'Share your area or GPS to see legit open eateries nearby — no supermarkets or chains.'
            : 'Share your area or GPS to surface worthwhile sights, parks, and local shops.'}
        </p>
      </div>
      <LocationPrompt
        location={location}
        locating={locating}
        locationError={locationError}
        onAutoLocate={handleAutoLocate}
        onSetLocation={handleSetLocation}
      />
    </div>
  );

  return (
    <div
      data-mood={activeMood}
      className="mood-canvas relative min-h-screen flex flex-col overflow-x-clip"
    >
      {/* Oversized minimalist background mood watermark sketch */}
      <WeatherWatermark mood={activeMood} />

      {/* Compact sticky quota warning banner (Maps demo key Case A) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs text-center sticky top-0 z-50">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Foreground content */}
      <div className="relative z-10 w-full max-w-4xl mx-auto px-5 sm:px-8 pt-5 pb-14 flex-1 flex flex-col">
        {/* Clean minimal top row: Back/Brand on left, subtle Saved link + Mood preview button on right */}
        <header className="flex items-center justify-between gap-4 pb-5">
          {page === 'home' ? (
            <div className="flex items-center gap-2 shrink-0">
              <VibeCharacterSketch className="w-8 h-8" />
              <span className="text-[18px] font-bold tracking-[-0.03em] text-[var(--ink)] whitespace-nowrap">
                VibePin
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 -ml-3 rounded-full text-[14px] font-medium text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)] theme-transition cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>Back</span>
            </button>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('saved')}
              className={`min-h-[40px] px-3 py-1.5 rounded-full text-[13.5px] font-medium theme-transition cursor-pointer whitespace-nowrap ${
                page === 'saved'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                  : 'text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--surface)]'
              }`}
            >
              {totalSaved > 0 ? `Saved (${totalSaved})` : 'Saved'}
            </button>

            <MoodPreviewMenu
              activeMood={activeMood}
              overrideMood={overrideMood}
              onSelectMood={setOverrideMood}
            />
          </div>
        </header>

        <main className="flex-1 flex flex-col">
          {/* 3-MODE LANDING SCREEN FIRST */}
          {page === 'home' && (
            <div className="flex-1 flex flex-col justify-center max-w-lg mx-auto w-full py-6 sm:py-10 animate-view-in">
              <div className="text-center space-y-5 mb-10">
                <div className="space-y-2">
                  <p className="text-[14px] font-medium text-[var(--accent-ink)] tracking-[-0.005em] tabular-nums">
                    {greetingText}
                  </p>
                  <h1 className="text-[34px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.1] text-[var(--ink)]">
                    Where are we going?
                  </h1>
                </div>

                <LocationPrompt
                  location={location}
                  locating={locating}
                  locationError={locationError}
                  onAutoLocate={handleAutoLocate}
                  onSetLocation={handleSetLocation}
                  onClearLocation={handleClearLocation}
                />
              </div>

              {/* Three big, tactile mode cards with hand-drawn doodles */}
              <div className="space-y-3.5" aria-label="Choose a mode">
                {MODE_CARDS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => navigateTo(card.id)}
                    className="group w-full flex items-center gap-4 p-5 sm:p-6 rounded-2xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] border border-[var(--hairline)] theme-transition hover:-translate-y-0.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40"
                  >
                    <div className="shrink-0 w-14 h-14 rounded-2xl bg-[var(--surface-strong)] flex items-center justify-center">
                      {card.id === 'right-now' && (
                        <HungryDoodle className="w-9 h-9" />
                      )}
                      {card.id === 'explore' && (
                        <CompassDoodle className="w-9 h-9" />
                      )}
                      {card.id === 'plan' && (
                        <NotebookDoodle className="w-9 h-9" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] leading-tight text-[var(--ink)] group-hover:text-[var(--accent-ink)] theme-transition">
                        {card.title}
                      </h2>
                      <p className="text-[14px] text-[var(--ink-soft)] mt-0.5 leading-snug">
                        {card.subtitle}
                      </p>
                    </div>

                    <ChevronRight
                      className="w-5 h-5 text-[var(--ink-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 theme-transition shrink-0"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* RIGHT NOW FULL DEDICATED VIEW */}
          {page === 'right-now' && (
            <section className="animate-view-in space-y-6 pt-2">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[12.5px] font-medium text-[var(--accent-ink)] tabular-nums mb-1">
                    {greetingText}
                  </p>
                  <div className="flex items-center gap-2.5">
                    <HungryDoodle active className="w-8 h-8 shrink-0" />
                    <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--ink)]">
                      Right Now
                    </h1>
                  </div>
                  <p className="text-[14px] text-[var(--ink-soft)] mt-1">
                    Open local eateries — no supermarkets, hardware, or generic chains.
                  </p>
                </div>

                {location && (
                  <LocationPrompt
                    compact
                    location={location}
                    locating={locating}
                    locationError={locationError}
                    onAutoLocate={handleAutoLocate}
                    onSetLocation={handleSetLocation}
                    onClearLocation={handleClearLocation}
                  />
                )}
              </div>

              {!location ? (
                renderLocationGate('right-now')
              ) : (
                <>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {FOOD_CHIPS.map((chip) => {
                      const isActive = foodCategory === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setFoodCategory(chip.id)}
                          className={`min-h-[42px] px-4 py-2 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 theme-transition cursor-pointer ${
                            isActive
                              ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                              : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => setVegOnly((v) => !v)}
                      aria-pressed={vegOnly}
                      className={`min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 theme-transition cursor-pointer ${
                        vegOnly
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <VegLeafDoodle className="w-3.5 h-3.5" />
                      <span>Veg</span>
                    </button>
                  </div>

                  <PlaceEditorialView
                    walkable={foodSplit.walkable}
                    byDrive={foodSplit.byDrive}
                    loading={foodLoading}
                    error={foodSplit.error}
                    mode="food"
                    savedIds={savedPlaceIds}
                    onToggleSave={handleToggleSavePlace}
                    emptyWalkHint="No well-rated open eateries within 1.5 km — see By Drive below."
                    emptyDriveHint="No well-reviewed open spots found within ~20 min drive for this filter."
                  />
                </>
              )}
            </section>
          )}

          {/* EXPLORE FULL DEDICATED VIEW */}
          {page === 'explore' && (
            <section className="animate-view-in space-y-6 pt-2">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[12.5px] font-medium text-[var(--accent-ink)] tabular-nums mb-1">
                    {greetingText}
                  </p>
                  <div className="flex items-center gap-2.5">
                    <CompassDoodle active className="w-8 h-8 shrink-0" />
                    <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.15] text-[var(--ink)]">
                      Explore
                    </h1>
                  </div>
                  <p className="text-[14px] text-[var(--ink-soft)] mt-1">
                    Curated sights, parks, and real shops worth visiting nearby.
                  </p>
                </div>

                {location && (
                  <LocationPrompt
                    compact
                    location={location}
                    locating={locating}
                    locationError={locationError}
                    onAutoLocate={handleAutoLocate}
                    onSetLocation={handleSetLocation}
                    onClearLocation={handleClearLocation}
                  />
                )}
              </div>

              {!location ? (
                renderLocationGate('explore')
              ) : (
                <>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {EXPLORE_CHIPS.map((chip) => {
                      const isActive = exploreCategory === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setExploreCategory(chip.id)}
                          className={`min-h-[42px] px-4 py-2 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 theme-transition cursor-pointer ${
                            isActive
                              ? 'bg-[var(--accent-solid)] text-[var(--accent-on-solid)]'
                              : 'bg-[var(--surface)] border border-[var(--hairline)] text-[var(--ink-soft)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>

                  <PlaceEditorialView
                    walkable={exploreSplit.walkable}
                    byDrive={exploreSplit.byDrive}
                    loading={exploreLoading}
                    error={exploreSplit.error}
                    mode="explore"
                    savedIds={savedPlaceIds}
                    onToggleSave={handleToggleSavePlace}
                    emptyWalkHint="No well-reviewed spots in this category within walking distance."
                    emptyDriveHint="No well-reviewed spots found within ~20 min drive for this category."
                  />
                </>
              )}
            </section>
          )}

          {/* PLAN MY DAY FULL DEDICATED VIEW */}
          {page === 'plan' && (
            <div className="pt-2">
              <PlanDayTab
                location={location}
                savedTrips={savedTrips}
                onToggleSaveTrip={handleToggleSaveTrip}
                onGoToSavedTrips={() => {
                  setSavedInitialView('trips');
                  setPage('saved');
                }}
              />
            </div>
          )}

          {/* SAVED FULL DEDICATED VIEW */}
          {page === 'saved' && (
            <div className="pt-2">
              <SavedTab
                savedPlaces={savedPlaces}
                savedTrips={savedTrips}
                onToggleSavePlace={handleToggleSavePlace}
                onToggleSaveTrip={handleToggleSaveTrip}
                onDeleteTrip={handleDeleteTrip}
                onNavigate={navigateTo}
                initialView={savedInitialView}
              />
            </div>
          )}
        </main>

        {/* Quiet minimal attribution footer */}
        <footer className="mt-14 pt-5 border-t border-[var(--hairline)] text-center text-[11.5px] text-[var(--ink-muted)] space-y-1">
          <p>
            Place data &amp; maps via{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--hairline)] hover:text-[var(--ink)]"
            >
              Google Maps Platform
            </a>
            {' · '}
            Weather via{' '}
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--hairline)] hover:text-[var(--ink)]"
            >
              Open-Meteo
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
