import type {
  ExploreCategory,
  FoodCategory,
  ItineraryPlan,
  PlaceItem,
  PlanDayRequest,
  SplitPlacesResult,
  UserLocation,
} from '../types/vibe';

export const WALKABLE_RADIUS_METERS = 1500;
export const DRIVE_RADIUS_METERS = 8500;

export const MIN_RATING = 4.0;
export const MIN_REVIEWS_RIGHT_NOW = 50;
export const MIN_REVIEWS_EXPLORE = 100;

// Strict eatery whitelist & supermarket/grocery/retail blacklist
export const FOOD_PRIMARY_WHITELIST = [
  'restaurant',
  'cafe',
  'coffee_shop',
  'meal_takeaway',
  'bakery',
] as const;

export const FOOD_EXCLUDED_TYPES = [
  'supermarket',
  'grocery_store',
  'convenience_store',
  'department_store',
  'liquor_store',
  'asian_grocery_store',
  'discount_supermarket',
  'hypermarket',
  'general_store',
  'warehouse_store',
  'wholesaler',
  'clothing_store',
  'electronics_store',
  'furniture_store',
  'hardware_store',
  'home_goods_store',
  'home_improvement_store',
  'jewelry_store',
  'shoe_store',
  'pet_store',
  'auto_parts_store',
  'building_materials_store',
  'pharmacy',
  'drugstore',
] as const;

const RETAIL_NAME_BLACKLIST_RE =
  /\b(super\s*market|supermarket|hypermarket|grocery|groceries|provisions?|departmental\s*store|dept\.?\s*store|kirana|liquor|wine\s*shop|tasmac|medicals?|pharmacy|chemist|wholesal|traders?|hardware|electronics|garments|textiles|mart)\b/i;

const EATERY_TYPE_RE =
  /(restaurant|cafe|coffee|tea_house|bakery|meal_takeaway|bistro|diner|snack_bar|sandwich_shop|pizza|noodle|kebab|shawarma|ice_cream|dessert|juice_shop|bagel|donut|pastry|confectionery|food_court)/i;

const GENERIC_CHAIN_BLACKLIST_RE =
  /\b(mcdonald'?s|burger\s*king|kfc|kentucky\s*fried|subway|domino'?s|pizza\s*hut|papa\s*john'?s|taco\s*bell|wendy'?s|popeyes|little\s*caesars|chipotle|panda\s*express|dunkin'?|starbucks|tim\s*hortons|costa\s*coffee|cafe\s*coffee\s*day|ccd|baskin[- ]?robbins|dairy\s*queen|sonic\s*drive|arby'?s|jack\s*in\s*the\s*box|five\s*guys|panera\s*bread|applebee'?s|chili'?s|olive\s*garden|tgi\s*friday|denny'?s|ihop|waffle\s*house|7[- ]?eleven|circle\s*k|walmart|target|costco|reliance\s*(?:fresh|smart|mart|digital)|d[- ]?mart|more\s*supermarket|big\s*bazaar|spencer'?s|nilgiris|pazhamudir|lulu\s*hypermarket)\b/i;

export function formatWalkTime(distanceMeters: number): string {
  const walkMins = Math.max(1, Math.round(distanceMeters / 78));
  return `${walkMins} min walk`;
}

export function formatDriveTime(distanceMeters: number): string {
  const km = distanceMeters / 1000;
  const speedKmh = km > 12 ? 35 : km < 2.5 ? 18 : 22;
  const driveMins = Math.max(2, Math.round((km / speedKmh) * 60));
  return `~${driveMins} min drive`;
}

export const SHOPPING_EXCLUDED_TYPES = [
  'supermarket',
  'grocery_store',
  'convenience_store',
  'asian_grocery_store',
  'discount_supermarket',
  'hypermarket',
  'food_store',
  'farmers_market',
  'flea_market',
  'butcher_shop',
  'health_food_store',
  'liquor_store',
  'discount_store',
  'warehouse_store',
  'wholesaler',
  'general_store',
  'hardware_store',
  'building_materials_store',
  'home_improvement_store',
  'auto_parts_store',
  'pet_store',
  'service',
  'storage',
  'electrician',
  'plumber',
  'locksmith',
  'roofing_contractor',
  'moving_company',
  'cell_phone_store',
  'electronics_store',
  'furniture_store',
  'garden_center',
] as const;

const SHOPPING_EXCLUDED_PRIMARY_TYPES = [
  ...SHOPPING_EXCLUDED_TYPES,
  'market',
  'store',
  'department_store',
] as const;

const SHOPPING_NAME_BLACKLIST_RE =
  /\b(laser|cnc|cut(?:ting)?|fabricat\w*|manufactur\w*|industr\w*|engineer\w*|machin\w*|tooling|welding|mould\w*|mold\w*|packaging|plastics?|chemicals?|polymers?|steel|iron|pipes?|valves?|bearings?|fasteners?|cables?|wires?|motors?|pumps?|solar|inverter|battery|batteries|hardwares?|sanitary|plywood|tiles?|granite|marble|cement|paint|timber|electricals?|electronics?|mobile\s*(?:care|repair|service)|spare\s*parts?|auto\s*parts?|tyres?|tires?|garage|workshop|vegetables?|veg\s*(?:market|stall|shop)|mandi|fruits?|fish\s*market|meat\s*shop|mutton|chicken\s*stall|provision\w*|grocery|groceries|super\s*market|supermarket|hypermarket|kirana|dept\.?\s*store|departmental|wholesal\w*|distribut\w*|exporters?|importers?|traders?|agencies|enterprises?|solutions?|services?|consult\w*|logistics|courier|cargo|xerox|printing|offset|signage|medicals?|pharmacy|chemist|clinic|hospital|diagnostics|optical|fertilizer|seeds?|agro|pesticide)\b/i;

const SHOPPING_ALLOWED_TYPE_RE =
  /(book_store|gift_shop|shopping_mall|art_gallery|clothing_store|womens_clothing_store|jewelry_store|home_goods_store|thrift_store|toy_store|cosmetics_store|shoe_store)/i;

const GENERIC_BLURB_RE =
  /^(well-rated .+ nearby\.?|local favorite right around this stretch\.?|restaurant|vegetarian restaurant|vegan restaurant|family restaurant|fast food restaurant|meal takeaway|store|shop|market)$/i;

const LOCAL_FALLBACK_IMAGES = {
  meal: '/src/assets/images/south_indian_meal_1798707833693.jpg',
  cafe: '/src/assets/images/filter_coffee_tiffin_1798707834475.jpg',
  snack: '/src/assets/images/street_snacks_chaat_1798707834213.jpg',
  hill: '/src/assets/images/coimbatore_hill_view_1798707834150.jpg',
  temple: '/src/assets/images/heritage_temple_courtyard_1798707833537.jpg',
  park: '/src/assets/images/botanical_park_walk_1798707833849.jpg',
} as const;

export function buildMapsSearchUrl(name: string, address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name} ${address}`.trim())}`;
}

function getFallbackTone(category: string): PlaceItem['fallbackTone'] {
  switch (category) {
    case 'proper_meal':
      return 'meal';
    case 'tea_cafe':
      return 'cafe';
    case 'quick_bite':
      return 'snack';
    case 'chill_views':
      return 'hill';
    case 'culture_sights':
      return 'temple';
    case 'parks_walks':
    case 'shopping_browse':
    default:
      return 'park';
  }
}

export function getFallbackImage(category: string): string {
  const tone = getFallbackTone(category) || 'cafe';
  return LOCAL_FALLBACK_IMAGES[tone];
}

function triggerQuotaBanner() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function isLegitFoodSpot(place: PlaceItem): boolean {
  if (RETAIL_NAME_BLACKLIST_RE.test(place.name)) return false;
  if (GENERIC_CHAIN_BLACKLIST_RE.test(place.name)) return false;

  const pType = (place.primaryType || '').toLowerCase();
  const allTypes = (place.types || []).map((t) => t.toLowerCase());

  if (pType && (FOOD_EXCLUDED_TYPES as readonly string[]).includes(pType)) return false;
  if (pType === 'store' || pType === 'food_store' || pType === 'market' || pType === 'shopping_mall') {
    return false;
  }
  if (allTypes.some((t) => (FOOD_EXCLUDED_TYPES as readonly string[]).includes(t))) return false;

  const hasEateryPrimary = pType ? EATERY_TYPE_RE.test(pType) : false;
  const hasEaterySecondary = allTypes.some((t) => EATERY_TYPE_RE.test(t));
  if (!hasEateryPrimary && !hasEaterySecondary) return false;

  return place.rating >= MIN_RATING && place.reviewCount >= MIN_REVIEWS_RIGHT_NOW;
}

export function isLegitShoppingSpot(place: PlaceItem): boolean {
  if (SHOPPING_NAME_BLACKLIST_RE.test(place.name)) return false;
  if (GENERIC_CHAIN_BLACKLIST_RE.test(place.name)) return false;

  const pType = (place.primaryType || '').toLowerCase();
  const allTypes = (place.types || []).map((t) => t.toLowerCase());

  if (pType && (SHOPPING_EXCLUDED_PRIMARY_TYPES as readonly string[]).includes(pType)) return false;
  if (allTypes.some((t) => (SHOPPING_EXCLUDED_TYPES as readonly string[]).includes(t))) return false;

  const hasAllowedPrimary = pType ? SHOPPING_ALLOWED_TYPE_RE.test(pType) : false;
  const hasAllowedSecondary = allTypes.some((t) => SHOPPING_ALLOWED_TYPE_RE.test(t));
  if (!hasAllowedPrimary && !hasAllowedSecondary) return false;

  return place.rating >= MIN_RATING && place.reviewCount >= MIN_REVIEWS_EXPLORE;
}

export function isLegitExploreSpot(place: PlaceItem): boolean {
  if (place.category === 'shopping_browse') {
    return isLegitShoppingSpot(place);
  }
  return place.rating >= MIN_RATING && place.reviewCount >= MIN_REVIEWS_EXPLORE;
}

/**
 * Balances closeness with rating and review volume so a well-reviewed popular
 * spot slightly farther away ranks above a barely-reviewed stall next door.
 */
export function rankByQualityAndDistance(
  places: PlaceItem[],
  mode: 'food' | 'explore',
  band: 'walkable' | 'drive'
): PlaceItem[] {
  const distanceWeight =
    band === 'walkable'
      ? mode === 'food'
        ? 0.95
        : 0.7
      : mode === 'food'
      ? 0.22
      : 0.14;

  const score = (p: PlaceItem) => {
    const ratingScore = (p.rating - 3.8) * 3.0;
    const popularityScore = Math.log10(Math.max(p.reviewCount, 10)) * 1.2;
    const distanceKm = p.distanceMeters / 1000;
    return ratingScore + popularityScore - distanceKm * distanceWeight;
  };

  return [...places].sort((a, b) => score(b) - score(a));
}

function cleanVibeNote(note?: string): string {
  const trimmed = (note || '').trim();
  if (!trimmed || GENERIC_BLURB_RE.test(trimmed)) return '';
  return trimmed;
}

function normalizePlaces(raw: PlaceItem[], category: string, mode: 'food' | 'explore'): PlaceItem[] {
  return raw
    .map((p) => ({
      ...p,
      category: p.category || category,
      vibeNote: cleanVibeNote(p.vibeNote),
      imageUrl: p.imageUrl || getFallbackImage(category),
      fallbackTone: getFallbackTone(category),
      source: 'google_places' as const,
    }))
    .filter((p) => (mode === 'food' ? isLegitFoodSpot(p) : isLegitExploreSpot(p)));
}

const splitCache = new Map<string, SplitPlacesResult>();

async function queryBand(params: {
  location: UserLocation;
  mode: 'food' | 'explore';
  category: string;
  vegOnly: boolean;
  openNowOnly: boolean;
  radiusMeters: number;
  minDistanceMeters: number;
  maxDistanceMeters: number;
}): Promise<{ places: PlaceItem[]; error?: string }> {
  const resp = await fetch('/api/places/nearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lat: params.location.lat,
      lng: params.location.lng,
      radiusMeters: params.radiusMeters,
      minDistanceMeters: params.minDistanceMeters,
      maxDistanceMeters: params.maxDistanceMeters,
      disableAutoExpand: true,
      mode: params.mode,
      category: params.category,
      vegOnly: params.vegOnly,
      openNowOnly: params.openNowOnly,
      rankPreference: 'POPULARITY',
      maxResultCount: 20,
    }),
  });

  if (resp.status === 429) {
    triggerQuotaBanner();
    return { places: [], error: 'Google Maps quota reached right now. Please try again shortly.' };
  }

  const data = (await resp.json().catch(() => ({}))) as {
    places?: PlaceItem[];
    error?: string;
    quotaExceeded?: boolean;
  };

  if (data.quotaExceeded) {
    triggerQuotaBanner();
    return { places: [], error: 'Google Maps quota reached right now. Please try again shortly.' };
  }

  if (!resp.ok) {
    return {
      places: [],
      error: data.error || 'Could not load nearby places from Google Places right now.',
    };
  }

  const normalized = normalizePlaces(Array.isArray(data.places) ? data.places : [], params.category, params.mode);
  return { places: normalized };
}

/**
 * Queries live Google Places in parallel for Walkable (<1.5 km) and
 * By Drive (1.5–10 km) without ever substituting mock/default locations.
 */
export async function fetchRightNowSplit(params: {
  location: UserLocation;
  category: FoodCategory;
  vegOnly: boolean;
}): Promise<SplitPlacesResult> {
  const cacheKey = `split:food:${params.location.lat.toFixed(3)}:${params.location.lng.toFixed(3)}:${params.category}:${params.vegOnly}`;
  const cached = splitCache.get(cacheKey);
  if (cached) return cached;

  try {
    const [walkRes, driveRes] = await Promise.all([
      queryBand({
        location: params.location,
        mode: 'food',
        category: params.category,
        vegOnly: params.vegOnly,
        openNowOnly: true,
        radiusMeters: WALKABLE_RADIUS_METERS,
        minDistanceMeters: 0,
        maxDistanceMeters: WALKABLE_RADIUS_METERS,
      }),
      queryBand({
        location: params.location,
        mode: 'food',
        category: params.category,
        vegOnly: params.vegOnly,
        openNowOnly: true,
        radiusMeters: DRIVE_RADIUS_METERS,
        minDistanceMeters: WALKABLE_RADIUS_METERS,
        maxDistanceMeters: DRIVE_RADIUS_METERS,
      }),
    ]);

    const walkable = rankByQualityAndDistance(walkRes.places, 'food', 'walkable').slice(0, 8);
    const seenIds = new Set(walkable.map((p) => p.id));
    const byDrive = rankByQualityAndDistance(
      driveRes.places.filter((p) => !seenIds.has(p.id)),
      'food',
      'drive'
    ).slice(0, 8);

    const error = walkable.length === 0 && byDrive.length === 0 ? walkRes.error || driveRes.error : undefined;
    const result: SplitPlacesResult = { walkable, byDrive, error };
    if (!error) splitCache.set(cacheKey, result);
    return result;
  } catch {
    return {
      walkable: [],
      byDrive: [],
      error: 'Unable to reach places service. Please check your connection and try again.',
    };
  }
}

export async function fetchExploreSplit(params: {
  location: UserLocation;
  category: ExploreCategory;
}): Promise<SplitPlacesResult> {
  const cacheKey = `split:explore:${params.location.lat.toFixed(3)}:${params.location.lng.toFixed(3)}:${params.category}`;
  const cached = splitCache.get(cacheKey);
  if (cached) return cached;

  try {
    const [walkRes, driveRes] = await Promise.all([
      queryBand({
        location: params.location,
        mode: 'explore',
        category: params.category,
        vegOnly: false,
        openNowOnly: false,
        radiusMeters: WALKABLE_RADIUS_METERS,
        minDistanceMeters: 0,
        maxDistanceMeters: WALKABLE_RADIUS_METERS,
      }),
      queryBand({
        location: params.location,
        mode: 'explore',
        category: params.category,
        vegOnly: false,
        openNowOnly: false,
        radiusMeters: DRIVE_RADIUS_METERS,
        minDistanceMeters: WALKABLE_RADIUS_METERS,
        maxDistanceMeters: DRIVE_RADIUS_METERS,
      }),
    ]);

    const walkable = rankByQualityAndDistance(walkRes.places, 'explore', 'walkable').slice(0, 8);
    const seenIds = new Set(walkable.map((p) => p.id));
    const byDrive = rankByQualityAndDistance(
      driveRes.places.filter((p) => !seenIds.has(p.id)),
      'explore',
      'drive'
    ).slice(0, 8);

    const error = walkable.length === 0 && byDrive.length === 0 ? walkRes.error || driveRes.error : undefined;
    const result: SplitPlacesResult = { walkable, byDrive, error };
    if (!error) splitCache.set(cacheKey, result);
    return result;
  } catch {
    return {
      walkable: [],
      byDrive: [],
      error: 'Unable to reach places service. Please check your connection and try again.',
    };
  }
}

export async function reverseGeocodeCoords(lat: number, lng: number): Promise<string> {
  try {
    const resp = await fetch('/api/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng }),
    });
    if (resp.status === 429) {
      triggerQuotaBanner();
      return `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
    }
    if (resp.ok) {
      const data = (await resp.json()) as { label?: string };
      if (data.label) return data.label;
    }
  } catch {
    // Fallback to raw coordinates if geocoder unavailable
  }
  return `${lat.toFixed(3)}, ${lng.toFixed(3)}`;
}

export async function geocodeLocationLabel(
  address: string
): Promise<{ location?: UserLocation; error?: string }> {
  const trimmed = address.trim();
  if (!trimmed) {
    return { error: 'Please enter a neighborhood, street, or city.' };
  }

  try {
    const resp = await fetch('/api/geocode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address: trimmed }),
    });
    if (resp.status === 429) {
      triggerQuotaBanner();
      return { error: 'Geocoding quota reached right now. Try using your GPS location instead.' };
    }
    const data = (await resp.json().catch(() => ({}))) as {
      label?: string;
      lat?: number;
      lng?: number;
      error?: string;
    };

    if (!resp.ok || typeof data.lat !== 'number' || typeof data.lng !== 'number') {
      return {
        error: data.error || 'We couldn’t find that location. Try adding a city name.',
      };
    }

    return {
      location: {
        label: data.label || trimmed,
        lat: data.lat,
        lng: data.lng,
        isAutoDetected: false,
      },
    };
  } catch {
    return { error: 'Unable to look up that location right now. Please try again.' };
  }
}

export async function generateDayPlan(request: PlanDayRequest): Promise<ItineraryPlan> {
  const resp = await fetch('/api/plan-day', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (resp.status === 429) {
    throw new Error('Planner quota reached right now. Please try again in a moment.');
  }

  const data = (await resp.json().catch(() => ({}))) as { plan?: ItineraryPlan; error?: string };

  if (!resp.ok || !data.plan) {
    throw new Error(data.error || 'Could not craft the day plan right now. Please try again.');
  }

  return data.plan;
}
