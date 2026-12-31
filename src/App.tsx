import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import type {
  ExploreCategory,
  FoodCategory,
  PageView,
  SplitPlacesResult,
  UserLocation,
} from './types/vibe';
import {
  fetchExploreSplit,
  fetchRightNowSplit,
  reverseGeocodeCoords,
} from './services/placesService';
import { LocationPrompt } from './components/LocationPrompt';
import { PlaceSplitColumns } from './components/PlaceSplitColumns';
import { PlanDayTab } from './components/PlanDayTab';
import {
  CompassDoodle,
  HungryDoodle,
  NotebookDoodle,
  SquiggleDivider,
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
  { id: 'culture_sights', label: 'Culture & Sights' },
  { id: 'parks_walks', label: 'Parks / Walks' },
  { id: 'shopping_browse', label: 'Shopping / Browse' },
];

const HUB_CARDS: Array<{
  id: Exclude<PageView, 'home'>;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'right-now',
    title: 'Right Now',
    subtitle: 'Open eateries within a walk or short drive',
  },
  {
    id: 'explore',
    title: 'Explore',
    subtitle: 'Sights, chill spots, parks, and browsing',
  },
  {
    id: 'plan-day',
    title: 'Plan My Day',
    subtitle: 'Neighborhood-clustered day-by-day itinerary',
  },
];

const EMPTY_SPLIT: SplitPlacesResult = { walkable: [], byDrive: [] };

export default function App() {
  const [page, setPage] = useState<PageView>('home');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Never pre-fill a hardcoded default city; start empty unless the user previously saved one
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

  // Listen for Maps demo-key quota exceeded events
  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Save veg toggle to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('vibepin_veg_only', String(vegOnly));
    } catch {
      // Ignore storage errors
    }
  }, [vegOnly]);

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

  // Only query Right Now once the user is on that page AND has set a location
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

  // Only query Explore once the user is on that page AND has set a location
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

  const goToPage = (target: PageView) => {
    setPage(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const containerWidth = page === 'home' ? 'max-w-lg' : page === 'plan-day' ? 'max-w-xl' : 'max-w-3xl';

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#2E2C29] flex flex-col">
      {/* Compact sticky quota warning banner (Maps demo key Case A) */}
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className={`w-full ${containerWidth} mx-auto px-5 pt-6 pb-12 flex-1 flex flex-col`}>
        {/* HOME HUB LANDING PAGE */}
        {page === 'home' && (
          <main className="flex-1 flex flex-col justify-center py-6 animate-soft-in">
            <header className="flex flex-col items-center text-center mb-8">
              <div className="flex items-center justify-center gap-2 mb-3">
                <VibeCharacterSketch className="w-12 h-12 -ml-2" />
                <h1 className="font-editorial text-[36px] leading-none font-medium tracking-[-0.02em] text-[#2E2C29] whitespace-nowrap">
                  VibePin
                </h1>
              </div>

              <p className="text-[14px] text-[#6E665E] mb-6 max-w-[290px] leading-relaxed">
                Start from where you actually are — no cross-town guesswork.
              </p>

              <LocationPrompt
                location={location}
                locating={locating}
                locationError={locationError}
                onAutoLocate={handleAutoLocate}
                onSetLocation={handleSetLocation}
                onClearLocation={handleClearLocation}
              />
            </header>

            {/* Three large tactile editorial cards */}
            <div className="space-y-3.5" aria-label="Choose what to do">
              {HUB_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => goToPage(card.id)}
                  className="group w-full flex items-center gap-4 p-5 rounded-2xl bg-white hover:bg-[#FDFBF8] border border-[#E6DFD5] hover:border-[#C86D51]/55 shadow-[0_6px_22px_-16px_rgba(46,44,41,0.28)] hover:shadow-[0_12px_28px_-16px_rgba(200,109,81,0.32)] transition-all duration-200 hover:-translate-y-0.5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C86D51]/40"
                >
                  <div className="shrink-0 w-14 h-14 rounded-2xl bg-[#F6F1EA] group-hover:bg-[#F3E5DE] flex items-center justify-center transition-colors">
                    {card.id === 'right-now' && (
                      <HungryDoodle className="w-9 h-9" />
                    )}
                    {card.id === 'explore' && (
                      <CompassDoodle className="w-9 h-9" />
                    )}
                    {card.id === 'plan-day' && (
                      <NotebookDoodle className="w-9 h-9" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h2 className="font-editorial text-[23px] leading-tight font-medium text-[#2E2C29] group-hover:text-[#C86D51] transition-colors">
                      {card.title}
                    </h2>
                    <p className="text-[13.5px] text-[#6E665E] mt-0.5 leading-snug">
                      {card.subtitle}
                    </p>
                  </div>

                  <ChevronRight
                    className="w-5 h-5 text-[#B4A99D] group-hover:text-[#C86D51] group-hover:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </main>
        )}

        {/* DEDICATED SUBPAGES (← Back navigation + location bar) */}
        {page !== 'home' && (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#EBE6DF]">
              <button
                type="button"
                onClick={() => goToPage('home')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-2 -ml-2 rounded-full text-[14px] font-medium text-[#5C554E] hover:text-[#2E2C29] hover:bg-[#F3EFE9] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>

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
            </header>

            <main className="flex-1">
              {/* RIGHT NOW PAGE */}
              {page === 'right-now' && (
                <div className="animate-soft-in">
                  <div className="mb-4">
                    <div className="flex items-center gap-2.5">
                      <HungryDoodle active className="w-8 h-8 shrink-0" />
                      <h1 className="font-editorial text-[28px] leading-tight text-[#2E2C29]">
                        Right Now
                      </h1>
                    </div>
                    <p className="text-[13.5px] text-[#6E665E] mt-1">
                      Well-rated open eateries (4.0★, 50+ reviews) — no supermarkets or random shops.
                    </p>
                  </div>

                  {!location ? (
                    <div className="my-8 py-10 px-5 rounded-2xl bg-white border border-[#E6DFD5] text-center space-y-5">
                      <p className="font-editorial text-[20px] text-[#2E2C29]">
                        Set your location first
                      </p>
                      <p className="text-[13.5px] text-[#6E665E] max-w-[300px] mx-auto">
                        We’ll show real walkable eateries and short-drive favorites right around you.
                      </p>
                      <LocationPrompt
                        location={location}
                        locating={locating}
                        locationError={locationError}
                        onAutoLocate={handleAutoLocate}
                        onSetLocation={handleSetLocation}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Single row of big tactile food chips + veg toggle */}
                      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {FOOD_CHIPS.map((chip) => {
                          const isActive = foodCategory === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => setFoodCategory(chip.id)}
                              className={`min-h-[42px] px-4 py-2 rounded-full text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-[#2E2C29] text-[#FAF8F5]'
                                  : 'bg-[#F2EDE6] text-[#4E4841] hover:bg-[#E7E0D5]'
                              }`}
                            >
                              {chip.label}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setVegOnly((prev) => !prev)}
                          aria-pressed={vegOnly}
                          className={`min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 rounded-full border text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            vegOnly
                              ? 'bg-[#5E745B]/12 border-[#5E745B] text-[#3F533C]'
                              : 'bg-transparent border-[#DDD5C9] text-[#5C554E] hover:bg-[#F3EFE9]'
                          }`}
                        >
                          <VegLeafDoodle className="w-3.5 h-3.5" />
                          <span>Veg</span>
                        </button>
                      </div>

                      <PlaceSplitColumns
                        walkable={foodSplit.walkable}
                        byDrive={foodSplit.byDrive}
                        loading={foodLoading}
                        error={foodSplit.error}
                        emptyWalkHint="No well-rated open eateries within 1.5 km — check By Drive next door."
                        emptyDriveHint="No well-reviewed open spots found within 10 km for this filter."
                      />
                    </>
                  )}
                </div>
              )}

              {/* EXPLORE PAGE */}
              {page === 'explore' && (
                <div className="animate-soft-in">
                  <div className="mb-4">
                    <div className="flex items-center gap-2.5">
                      <CompassDoodle active className="w-8 h-8 shrink-0" />
                      <h1 className="font-editorial text-[28px] leading-tight text-[#2E2C29]">
                        Explore
                      </h1>
                    </div>
                    <p className="text-[13.5px] text-[#6E665E] mt-1">
                      Curated sights, parks, and hangouts (4.0★, 100+ reviews) within reach.
                    </p>
                  </div>

                  {!location ? (
                    <div className="my-8 py-10 px-5 rounded-2xl bg-white border border-[#E6DFD5] text-center space-y-5">
                      <p className="font-editorial text-[20px] text-[#2E2C29]">
                        Set your location first
                      </p>
                      <p className="text-[13.5px] text-[#6E665E] max-w-[300px] mx-auto">
                        Share your area or GPS so we can surface worthwhile walkable and driveable spots.
                      </p>
                      <LocationPrompt
                        location={location}
                        locating={locating}
                        locationError={locationError}
                        onAutoLocate={handleAutoLocate}
                        onSetLocation={handleSetLocation}
                      />
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {EXPLORE_CHIPS.map((chip) => {
                          const isActive = exploreCategory === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => setExploreCategory(chip.id)}
                              className={`min-h-[42px] px-3.5 py-2 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-[#C86D51] text-[#FAF8F5]'
                                  : 'bg-[#F2EDE6] text-[#4E4841] hover:bg-[#E7E0D5]'
                              }`}
                            >
                              {chip.label}
                            </button>
                          );
                        })}
                      </div>

                      <PlaceSplitColumns
                        walkable={exploreSplit.walkable}
                        byDrive={exploreSplit.byDrive}
                        loading={exploreLoading}
                        error={exploreSplit.error}
                        noteLabel="Worth it:"
                        emptyWalkHint="No well-reviewed spots in this category within walking distance."
                        emptyDriveHint="No well-reviewed spots found within 10 km for this category."
                      />
                    </>
                  )}
                </div>
              )}

              {/* PLAN MY DAY PAGE */}
              {page === 'plan-day' && <PlanDayTab location={location} />}
            </main>

            <div className="mt-10 flex justify-center">
              <SquiggleDivider />
            </div>
          </>
        )}

        {/* Quiet editorial footer */}
        <footer className="mt-8 pt-5 border-t border-[#EBE6DF] text-center text-[11.5px] text-[#8A8075] space-y-1">
          <p>VibePin · anchored on where you actually are</p>
          <p>
            Maps links &amp; place data powered by{' '}
            <a
              href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[#D2C9BC] hover:text-[#2E2C29]"
            >
              Google Maps Platform
            </a>
          </p>
        </footer>
      </div>
    </div>
  );
}
