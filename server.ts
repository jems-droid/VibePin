import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAPS_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsKey(): string {
  return process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function formatDistanceAndTime(meters: number): {
  distanceMeters: number;
  distanceLabel: string;
  durationLabel: string;
  travelMode: 'walk' | 'drive';
} {
  if (meters < 1000) {
    const rounded = Math.max(50, Math.round(meters / 10) * 10);
    const walkMins = Math.max(1, Math.round(rounded / 78));
    return {
      distanceMeters: meters,
      distanceLabel: `${rounded} m`,
      durationLabel: `${walkMins} min walk`,
      travelMode: 'walk',
    };
  }
  const km = meters / 1000;
  const kmStr = km < 10 ? km.toFixed(1) : Math.round(km).toString();
  if (meters < 1500) {
    const walkMins = Math.max(12, Math.round(meters / 80));
    return {
      distanceMeters: meters,
      distanceLabel: `${kmStr} km`,
      durationLabel: `${walkMins} min walk`,
      travelMode: 'walk',
    };
  }
  // Urban average speed: ~18 km/h for short trips (<2.5 km), ~22 km/h (<12 km), ~35 km/h farther out
  const speedKmh = km > 12 ? 35 : km < 2.5 ? 18 : 22;
  const driveMins = Math.max(4, Math.round((km / speedKmh) * 60));
  return {
    distanceMeters: meters,
    distanceLabel: `${kmStr} km`,
    durationLabel: `~${driveMins} min drive`,
    travelMode: 'drive',
  };
}

interface RawGooglePlace {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  shortFormattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  rating?: number;
  userRatingCount?: number;
  priceLevel?: string;
  primaryType?: string;
  primaryTypeDisplayName?: { text?: string };
  types?: string[];
  currentOpeningHours?: { openNow?: boolean; weekdayDescriptions?: string[] };
  editorialSummary?: { text?: string };
  servesVegetarianFood?: boolean;
  outdoorSeating?: boolean;
  liveMusic?: boolean;
  servesBreakfast?: boolean;
  servesBrunch?: boolean;
  servesCoffee?: boolean;
  servesDessert?: boolean;
  goodForGroups?: boolean;
  googleMapsUri?: string;
  photos?: Array<{
    name?: string;
    authorAttributions?: Array<{ displayName?: string; uri?: string }>;
  }>;
}

function isQuotaErrorPayload(status: number, bodyText: string): boolean {
  if (status === 429) return true;
  if (bodyText.includes('RESOURCE_EXHAUSTED') || bodyText.includes('OVER_QUERY_LIMIT')) return true;
  return false;
}

function buildMapsSearchUrl(name: string, address: string): string {
  const query = encodeURIComponent(`${name} ${address}`.trim());
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

function priceLevelToLabel(priceLevel?: string): string | undefined {
  switch (priceLevel) {
    case 'PRICE_LEVEL_FREE':
      return 'Free';
    case 'PRICE_LEVEL_INEXPENSIVE':
      return 'Budget';
    case 'PRICE_LEVEL_MODERATE':
      return 'Mid-range';
    case 'PRICE_LEVEL_EXPENSIVE':
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return 'Flexible';
    default:
      return undefined;
  }
}

function mapRawPlace(
  p: RawGooglePlace,
  originLat: number,
  originLng: number,
  fallbackCategory: string
) {
  const name = p.displayName?.text?.trim() || 'Local spot';
  const address = p.shortFormattedAddress?.trim() || p.formattedAddress?.trim() || '';
  const lat = p.location?.latitude ?? originLat;
  const lng = p.location?.longitude ?? originLng;
  const meters = haversineMeters(originLat, originLng, lat, lng);
  const travel = formatDistanceAndTime(meters);
  const firstPhoto = p.photos?.[0];
  const photoName = firstPhoto?.name;
  const attribution = firstPhoto?.authorAttributions?.[0];
  const photoUrl =
    photoName && photoName.startsWith('places/')
      ? `/api/places/photo?name=${encodeURIComponent(photoName)}&maxWidthPx=640`
      : '';

  const vibeNote = buildSpecificVibeNote(p);

  const types = p.types ?? [];
  const inferredVeg =
    Boolean(p.servesVegetarianFood) ||
    types.includes('vegetarian_restaurant') ||
    types.includes('vegan_restaurant') ||
    /pure\s*veg|vegetarian|veg\b|saravana|annapoorna|bhavan|iyer|udupi|sree\s/i.test(name);

  const primaryType = p.primaryType || '';

  return {
    id: p.id || `g_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name,
    address,
    lat,
    lng,
    rating: typeof p.rating === 'number' ? Number(p.rating.toFixed(1)) : 0,
    reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
    openNow: typeof p.currentOpeningHours?.openNow === 'boolean' ? p.currentOpeningHours.openNow : true,
    vibeNote,
    category: fallbackCategory,
    isVeg: inferredVeg,
    priceHint: priceLevelToLabel(p.priceLevel),
    primaryType,
    types,
    googleMapsUri: p.googleMapsUri || buildMapsSearchUrl(name, address),
    imageUrl: photoUrl,
    photoAttribution: attribution?.displayName
      ? {
          name: attribution.displayName,
          uri: attribution.uri,
        }
      : undefined,
    neighborhood: address.split(',')[0]?.trim() || 'Nearby',
    source: 'google_places',
    ...travel,
  };
}

const FOOD_EXCLUDED_TYPES = [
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
];

const FOOD_EXCLUDED_PRIMARY_TYPES = [
  ...FOOD_EXCLUDED_TYPES,
  'store',
  'food_store',
  'discount_store',
  'health_food_store',
  'market',
  'farmers_market',
  'flea_market',
  'butcher_shop',
  'tea_store',
  'shopping_mall',
];

const FOOD_NAME_BLACKLIST_RE =
  /\b(super\s*market|supermarket|hypermarket|grocery|groceries|provisions?|departmental\s*store|dept\.?\s*store|kirana|liquor|wine\s*shop|tasmac|medicals?|pharmacy|chemist|wholesal|traders?|hardware|electronics|garments|textiles|mart)\b/i;

const EATERY_TYPE_RE =
  /(restaurant|cafe|coffee|tea_house|bakery|meal_takeaway|bistro|diner|snack_bar|sandwich_shop|pizza|noodle|kebab|shawarma|ice_cream|dessert|juice_shop|bagel|donut|pastry|confectionery|food_court)/i;

const GENERIC_CHAIN_BLACKLIST_RE =
  /\b(mcdonald'?s|burger\s*king|kfc|kentucky\s*fried|subway|domino'?s|pizza\s*hut|papa\s*john'?s|taco\s*bell|wendy'?s|popeyes|little\s*caesars|chipotle|panda\s*express|dunkin'?|starbucks|tim\s*hortons|costa\s*coffee|cafe\s*coffee\s*day|ccd|baskin[- ]?robbins|dairy\s*queen|sonic\s*drive|arby'?s|jack\s*in\s*the\s*box|five\s*guys|panera\s*bread|applebee'?s|chili'?s|olive\s*garden|tgi\s*friday|denny'?s|ihop|waffle\s*house|7[- ]?eleven|circle\s*k|walmart|target|costco|reliance\s*(?:fresh|smart|mart|digital)|d[- ]?mart|more\s*supermarket|big\s*bazaar|spencer'?s|nilgiris|pazhamudir|lulu\s*hypermarket)\b/i;

function isLegitFoodPlace(place: {
  name: string;
  primaryType?: string;
  types?: string[];
  rating: number;
  reviewCount: number;
}): boolean {
  if (FOOD_NAME_BLACKLIST_RE.test(place.name)) return false;
  if (GENERIC_CHAIN_BLACKLIST_RE.test(place.name)) return false;

  const pType = (place.primaryType || '').toLowerCase();
  const allTypes = (place.types || []).map((t) => t.toLowerCase());

  if (pType && FOOD_EXCLUDED_PRIMARY_TYPES.includes(pType)) return false;
  if (allTypes.some((t) => FOOD_EXCLUDED_TYPES.includes(t))) return false;

  const hasEateryPrimary = pType ? EATERY_TYPE_RE.test(pType) : false;
  const hasEaterySecondary = allTypes.some((t) => EATERY_TYPE_RE.test(t));
  if (!hasEateryPrimary && !hasEaterySecondary) return false;

  return place.rating >= 4.0 && place.reviewCount >= 50;
}

const GENERIC_TYPE_LABELS = new Set([
  'restaurant',
  'vegetarian restaurant',
  'vegan restaurant',
  'family restaurant',
  'fast food restaurant',
  'meal takeaway',
  'food',
  'food store',
  'store',
  'shop',
  'market',
  'point of interest',
  'establishment',
  'local business',
  'tourist attraction',
]);

function buildSpecificVibeNote(p: RawGooglePlace): string {
  const editorial = p.editorialSummary?.text?.trim();
  if (editorial) return editorial;

  const parts: string[] = [];
  const typeLabel = p.primaryTypeDisplayName?.text?.trim();
  if (typeLabel && !GENERIC_TYPE_LABELS.has(typeLabel.toLowerCase())) {
    parts.push(typeLabel);
  }

  const vibes: string[] = [];
  if (p.outdoorSeating) vibes.push('outdoor seating');
  if (p.liveMusic) vibes.push('live music');
  if (p.servesBreakfast && p.servesCoffee) {
    vibes.push('breakfast & coffee');
  } else if (p.servesBreakfast) {
    vibes.push('breakfast');
  } else if (p.servesBrunch) {
    vibes.push('brunch');
  } else if (p.servesCoffee && !/coffee|cafe/i.test(typeLabel || '')) {
    vibes.push('coffee');
  }
  if (p.servesDessert && !/dessert|bakery|ice cream/i.test(typeLabel || '')) {
    vibes.push('desserts');
  }
  if (p.goodForGroups && vibes.length < 2) {
    vibes.push('good for groups');
  }

  const combined = [...parts, ...vibes.slice(0, parts.length > 0 ? 1 : 2)];
  return combined.join(' · ');
}

const SHOPPING_EXCLUDED_TYPES = [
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
];

const SHOPPING_EXCLUDED_PRIMARY_TYPES = [
  ...SHOPPING_EXCLUDED_TYPES,
  'market',
  'store',
  'department_store',
];

const SHOPPING_NAME_BLACKLIST_RE =
  /\b(laser|cnc|cut(?:ting)?|fabricat\w*|manufactur\w*|industr\w*|engineer\w*|machin\w*|tooling|welding|mould\w*|mold\w*|packaging|plastics?|chemicals?|polymers?|steel|iron|pipes?|valves?|bearings?|fasteners?|cables?|wires?|motors?|pumps?|solar|inverter|battery|batteries|hardwares?|sanitary|plywood|tiles?|granite|marble|cement|paint|timber|electricals?|electronics?|mobile\s*(?:care|repair|service)|spare\s*parts?|auto\s*parts?|tyres?|tires?|garage|workshop|vegetables?|veg\s*(?:market|stall|shop)|mandi|fruits?|fish\s*market|meat\s*shop|mutton|chicken\s*stall|provision\w*|grocery|groceries|super\s*market|supermarket|hypermarket|kirana|dept\.?\s*store|departmental|wholesal\w*|distribut\w*|exporters?|importers?|traders?|agencies|enterprises?|solutions?|services?|consult\w*|logistics|courier|cargo|xerox|printing|offset|signage|medicals?|pharmacy|chemist|clinic|hospital|diagnostics|optical|fertilizer|seeds?|agro|pesticide)\b/i;

const SHOPPING_ALLOWED_TYPE_RE =
  /(book_store|gift_shop|shopping_mall|art_gallery|clothing_store|womens_clothing_store|jewelry_store|home_goods_store|thrift_store|toy_store|cosmetics_store|shoe_store)/i;

function isLegitShoppingPlace(place: {
  name: string;
  primaryType?: string;
  types?: string[];
  rating: number;
  reviewCount: number;
}): boolean {
  if (SHOPPING_NAME_BLACKLIST_RE.test(place.name)) return false;
  if (GENERIC_CHAIN_BLACKLIST_RE.test(place.name)) return false;

  const pType = (place.primaryType || '').toLowerCase();
  const allTypes = (place.types || []).map((t) => t.toLowerCase());

  if (pType && SHOPPING_EXCLUDED_PRIMARY_TYPES.includes(pType)) return false;
  if (allTypes.some((t) => SHOPPING_EXCLUDED_TYPES.includes(t))) return false;

  const hasAllowedPrimary = pType ? SHOPPING_ALLOWED_TYPE_RE.test(pType) : false;
  const hasAllowedSecondary = allTypes.some((t) => SHOPPING_ALLOWED_TYPE_RE.test(t));
  if (!hasAllowedPrimary && !hasAllowedSecondary) return false;

  return place.rating >= 4.0 && place.reviewCount >= 100;
}

function isLegitExplorePlace(place: {
  name?: string;
  primaryType?: string;
  types?: string[];
  category?: string;
  rating: number;
  reviewCount: number;
}): boolean {
  if (place.category === 'shopping_browse') {
    return isLegitShoppingPlace({
      name: place.name || '',
      primaryType: place.primaryType,
      types: place.types,
      rating: place.rating,
      reviewCount: place.reviewCount,
    });
  }
  return place.rating >= 4.0 && place.reviewCount >= 100;
}

function scoreQualityAndDistance(
  place: { rating: number; reviewCount: number; distanceMeters: number },
  mode: 'food' | 'explore',
  radiusMeters: number
): number {
  const ratingScore = (place.rating - 3.8) * 3.0;
  const popularityScore = Math.log10(Math.max(place.reviewCount, 10)) * 1.15;
  const distanceKm = place.distanceMeters / 1000;
  const distanceWeight =
    mode === 'food' ? 0.95 : radiusMeters > 5000 ? 0.03 : 0.65;
  return ratingScore + popularityScore - distanceKm * distanceWeight;
}

async function fetchGoogleNearby(params: {
  lat: number;
  lng: number;
  radiusMeters: number;
  includedTypes?: string[];
  includedPrimaryTypes?: string[];
  excludedTypes?: string[];
  excludedPrimaryTypes?: string[];
  maxResultCount?: number;
  rankPreference?: 'DISTANCE' | 'POPULARITY';
  textQuery?: string;
}) {
  const apiKey = getMapsKey();
  if (!apiKey) {
    return { ok: false as const, status: 503, quotaExceeded: false, error: 'Maps API key not configured', places: [] as RawGooglePlace[] };
  }

  const fieldMask = [
    'places.id',
    'places.displayName',
    'places.formattedAddress',
    'places.shortFormattedAddress',
    'places.location',
    'places.rating',
    'places.userRatingCount',
    'places.priceLevel',
    'places.primaryType',
    'places.primaryTypeDisplayName',
    'places.types',
    'places.currentOpeningHours.openNow',
    'places.editorialSummary',
    'places.servesVegetarianFood',
    'places.outdoorSeating',
    'places.liveMusic',
    'places.servesBreakfast',
    'places.servesBrunch',
    'places.servesCoffee',
    'places.servesDessert',
    'places.goodForGroups',
    'places.googleMapsUri',
    'places.photos',
  ].join(',');

  const useTextSearch = Boolean(params.textQuery && params.textQuery.trim().length > 0);
  const url = useTextSearch
    ? 'https://places.googleapis.com/v1/places:searchText'
    : 'https://places.googleapis.com/v1/places:searchNearby';

  const safeRadius = Math.min(50000, Math.max(100, params.radiusMeters));
  const body = useTextSearch
    ? {
        textQuery: params.textQuery,
        maxResultCount: Math.min(20, params.maxResultCount ?? 15),
        locationBias: {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: safeRadius,
          },
        },
        languageCode: 'en',
      }
    : {
        ...(params.includedPrimaryTypes?.length
          ? { includedPrimaryTypes: params.includedPrimaryTypes }
          : params.includedTypes?.length
          ? { includedTypes: params.includedTypes }
          : {}),
        ...(params.excludedTypes?.length ? { excludedTypes: params.excludedTypes } : {}),
        ...(params.excludedPrimaryTypes?.length
          ? { excludedPrimaryTypes: params.excludedPrimaryTypes }
          : {}),
        maxResultCount: Math.min(20, params.maxResultCount ?? 20),
        rankPreference: params.rankPreference ?? 'POPULARITY',
        locationRestriction: {
          circle: {
            center: { latitude: params.lat, longitude: params.lng },
            radius: safeRadius,
          },
        },
        languageCode: 'en',
      };

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': fieldMask,
      'X-Goog-Maps-Solution-ID': MAPS_SOLUTION_ID,
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    const quotaExceeded = isQuotaErrorPayload(resp.status, errText);
    return {
      ok: false as const,
      status: resp.status,
      quotaExceeded,
      error: quotaExceeded ? 'RESOURCE_EXHAUSTED' : `Places API error (${resp.status})`,
      places: [] as RawGooglePlace[],
    };
  }

  const data = (await resp.json()) as { places?: RawGooglePlace[] };
  return {
    ok: true as const,
    status: 200,
    quotaExceeded: false,
    error: '',
    places: Array.isArray(data.places) ? data.places : [],
  };
}

function getTypesForFood(category: string, vegOnly: boolean): {
  includedPrimaryTypes: string[];
  excludedTypes: string[];
  excludedPrimaryTypes: string[];
} {
  if (vegOnly && category === 'proper_meal') {
    return {
      includedPrimaryTypes: ['vegetarian_restaurant', 'vegan_restaurant', 'south_indian_restaurant', 'indian_restaurant', 'restaurant'],
      excludedTypes: FOOD_EXCLUDED_TYPES,
      excludedPrimaryTypes: FOOD_EXCLUDED_PRIMARY_TYPES,
    };
  }
  switch (category) {
    case 'quick_bite':
      return {
        includedPrimaryTypes: ['meal_takeaway', 'fast_food_restaurant', 'bakery', 'sandwich_shop', 'snack_bar'],
        excludedTypes: FOOD_EXCLUDED_TYPES,
        excludedPrimaryTypes: FOOD_EXCLUDED_PRIMARY_TYPES,
      };
    case 'tea_cafe':
      return {
        includedPrimaryTypes: ['cafe', 'coffee_shop', 'tea_house', 'bakery', 'coffee_roastery'],
        excludedTypes: FOOD_EXCLUDED_TYPES,
        excludedPrimaryTypes: FOOD_EXCLUDED_PRIMARY_TYPES,
      };
    case 'proper_meal':
    default:
      return {
        includedPrimaryTypes: ['restaurant', 'indian_restaurant', 'south_indian_restaurant', 'north_indian_restaurant', 'family_restaurant', 'bistro', 'diner', 'meal_takeaway'],
        excludedTypes: FOOD_EXCLUDED_TYPES,
        excludedPrimaryTypes: FOOD_EXCLUDED_PRIMARY_TYPES,
      };
  }
}

function getTypesForExplore(category: string): {
  includedTypes?: string[];
  includedPrimaryTypes?: string[];
  excludedTypes?: string[];
  excludedPrimaryTypes?: string[];
} {
  switch (category) {
    case 'chill_views':
      return { includedTypes: ['scenic_spot', 'tourist_attraction', 'observation_deck', 'park'] };
    case 'culture_sights':
      return { includedTypes: ['museum', 'art_gallery', 'hindu_temple', 'historical_landmark', 'cultural_landmark'] };
    case 'parks_walks':
      return { includedTypes: ['park', 'botanical_garden', 'garden', 'hiking_area'] };
    case 'shopping_browse':
      return {
        includedPrimaryTypes: [
          'book_store',
          'gift_shop',
          'shopping_mall',
          'art_gallery',
          'clothing_store',
          'womens_clothing_store',
          'jewelry_store',
          'home_goods_store',
          'thrift_store',
          'toy_store',
          'cosmetics_store',
        ],
        excludedTypes: SHOPPING_EXCLUDED_TYPES,
        excludedPrimaryTypes: SHOPPING_EXCLUDED_PRIMARY_TYPES,
      };
    default:
      return { includedTypes: ['tourist_attraction', 'park', 'museum'] };
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({
      hasMapsKey: Boolean(getMapsKey()),
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Geocoding REST API proxy (replaces deprecated JS Geocoder)
  app.post('/api/geocode', async (req: Request, res: Response) => {
    const apiKey = getMapsKey();
    if (!apiKey) {
      res.status(503).json({ error: 'Maps API key not configured' });
      return;
    }

    const { lat, lng, address } = req.body as { lat?: number; lng?: number; address?: string };
    try {
      let url = '';
      if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
        url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${encodeURIComponent(`${lat},${lng}`)}&key=${encodeURIComponent(apiKey)}`;
      } else if (typeof address === 'string' && address.trim().length > 0 && address.trim().length <= 160) {
        url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address.trim())}&key=${encodeURIComponent(apiKey)}`;
      } else {
        res.status(400).json({ error: 'Provide either lat/lng or address' });
        return;
      }

      const resp = await fetch(url);
      const text = await resp.text();
      if (!resp.ok || isQuotaErrorPayload(resp.status, text)) {
        const quotaExceeded = isQuotaErrorPayload(resp.status, text);
        res.status(quotaExceeded ? 429 : resp.status).json({
          error: quotaExceeded ? 'RESOURCE_EXHAUSTED' : 'Geocoding failed',
          quotaExceeded,
        });
        return;
      }

      const data = JSON.parse(text) as {
        status?: string;
        results?: Array<{
          formatted_address?: string;
          geometry?: { location?: { lat?: number; lng?: number } };
          address_components?: Array<{ long_name?: string; types?: string[] }>;
        }>;
      };

      if (data.status === 'OVER_QUERY_LIMIT') {
        res.status(429).json({ error: 'RESOURCE_EXHAUSTED', quotaExceeded: true });
        return;
      }

      const first = data.results?.[0];
      if (!first) {
        res.status(404).json({ error: 'Location not found' });
        return;
      }

      const comps = first.address_components ?? [];
      const sublocality =
        comps.find((c) => c.types?.includes('sublocality_level_1'))?.long_name ||
        comps.find((c) => c.types?.includes('sublocality'))?.long_name ||
        comps.find((c) => c.types?.includes('neighborhood'))?.long_name;
      const city =
        comps.find((c) => c.types?.includes('locality'))?.long_name ||
        comps.find((c) => c.types?.includes('administrative_area_level_2'))?.long_name;

      const label = [sublocality, city].filter(Boolean).join(', ') || first.formatted_address?.split(',').slice(0, 2).join(', ') || 'Current area';
      res.json({
        label,
        formattedAddress: first.formatted_address || label,
        lat: first.geometry?.location?.lat ?? lat,
        lng: first.geometry?.location?.lng ?? lng,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach Geocoding service' });
    }
  });

  // Places API (New) proxy for Right Now and Explore
  app.post('/api/places/nearby', async (req: Request, res: Response) => {
    const {
      lat,
      lng,
      radiusMeters = 1500,
      mode = 'food',
      category = 'proper_meal',
      vegOnly = false,
      openNowOnly = false,
      maxResultCount = 20,
      minDistanceMeters = 0,
      maxDistanceMeters,
      disableAutoExpand = false,
    } = req.body as {
      lat?: number;
      lng?: number;
      radiusMeters?: number;
      mode?: 'food' | 'explore';
      category?: string;
      vegOnly?: boolean;
      openNowOnly?: boolean;
      rankPreference?: 'DISTANCE' | 'POPULARITY';
      maxResultCount?: number;
      minDistanceMeters?: number;
      maxDistanceMeters?: number;
      disableAutoExpand?: boolean;
    };

    if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Valid lat and lng coordinates are required' });
      return;
    }

    const filterAndRank = (rawPlaces: RawGooglePlace[], effectiveRadius: number) => {
      let mapped = rawPlaces.map((p) => mapRawPlace(p, lat, lng, category));

      if (mode === 'food') {
        mapped = mapped.filter(isLegitFoodPlace);
        if (openNowOnly) {
          mapped = mapped.filter((p) => p.openNow);
        }
        if (vegOnly) {
          mapped = mapped.filter((p) => p.isVeg);
        }
      } else {
        mapped = mapped.filter(isLegitExplorePlace);
      }

      if (minDistanceMeters > 0) {
        mapped = mapped.filter((p) => p.distanceMeters >= minDistanceMeters);
      }
      if (typeof maxDistanceMeters === 'number' && maxDistanceMeters > 0) {
        mapped = mapped.filter((p) => p.distanceMeters <= maxDistanceMeters);
      }

      mapped.sort(
        (a, b) =>
          scoreQualityAndDistance(b, mode, effectiveRadius) -
          scoreQualityAndDistance(a, mode, effectiveRadius)
      );

      return mapped;
    };

    try {
      const requestedRadius = Math.min(45000, Math.max(300, Number(radiusMeters) || 1500));
      let effectiveRadius = requestedRadius;
      let autoExpanded = false;

      const queryOnce = async (rad: number) => {
        if (mode === 'food') {
          const mapping = getTypesForFood(category, vegOnly);
          return fetchGoogleNearby({
            lat,
            lng,
            radiusMeters: rad,
            includedPrimaryTypes: mapping.includedPrimaryTypes,
            excludedTypes: mapping.excludedTypes,
            excludedPrimaryTypes: mapping.excludedPrimaryTypes,
            maxResultCount: Math.min(20, maxResultCount),
            rankPreference: 'POPULARITY',
          });
        }
        const mapping = getTypesForExplore(category);
        return fetchGoogleNearby({
          lat,
          lng,
          radiusMeters: rad,
          includedPrimaryTypes: mapping.includedPrimaryTypes,
          includedTypes: mapping.includedTypes,
          excludedTypes: mapping.excludedTypes,
          excludedPrimaryTypes: mapping.excludedPrimaryTypes,
          maxResultCount: Math.min(20, maxResultCount),
          rankPreference: 'POPULARITY',
        });
      };

      const initialResult = await queryOnce(requestedRadius);
      if (!initialResult.ok) {
        res.status(initialResult.status).json({
          error: initialResult.error,
          quotaExceeded: initialResult.quotaExceeded,
        });
        return;
      }

      let filtered = filterAndRank(initialResult.places, requestedRadius);

      // Optional auto-expand only when caller does not separate Walkable/By Drive bands
      if (!disableAutoExpand && mode === 'food' && requestedRadius <= 1800 && filtered.length < 2) {
        const expandedRad = 3800;
        const expandedResult = await queryOnce(expandedRad);
        if (expandedResult.ok) {
          const expandedFiltered = filterAndRank(expandedResult.places, expandedRad);
          if (expandedFiltered.length > filtered.length) {
            filtered = expandedFiltered;
            effectiveRadius = expandedRad;
            autoExpanded = true;
          }
        }
      }

      res.json({
        places: filtered.slice(0, 12),
        source: 'google_places',
        autoExpanded,
        effectiveRadiusMeters: effectiveRadius,
      });
    } catch {
      res.status(502).json({ error: 'Failed to fetch nearby places' });
    }
  });

  // Safe image proxy for Google Places photos (keeps key server-side)
  app.get('/api/places/photo', async (req: Request, res: Response) => {
    const apiKey = getMapsKey();
    const rawName = String(req.query.name || '');
    const maxWidth = Math.min(800, Math.max(200, Number(req.query.maxWidthPx) || 640));

    if (!apiKey || !/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(rawName)) {
      res.status(400).end();
      return;
    }

    try {
      const photoUrl = `https://places.googleapis.com/v1/${rawName}/media?maxWidthPx=${maxWidth}&key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(photoUrl, { redirect: 'follow' });
      if (!resp.ok) {
        res.status(resp.status).end();
        return;
      }
      const contentType = resp.headers.get('content-type') || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      const arrayBuf = await resp.arrayBuffer();
      res.send(Buffer.from(arrayBuf));
    } catch {
      res.status(502).end();
    }
  });

  // Gemini Interactions API endpoint for neighborhood-clustered itineraries
  app.post('/api/plan-day', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }

    const {
      destination,
      duration = '1 Day',
      budget = 'Mid-range',
      pace = 'Balanced',
      vegFriendly = false,
      lat,
      lng,
    } = req.body as {
      destination?: string;
      duration?: 'Half Day' | '1 Day' | '2 Days';
      budget?: 'Budget' | 'Mid-range' | 'Flexible';
      pace?: 'Relaxed' | 'Balanced' | 'Packed';
      vegFriendly?: boolean;
      lat?: number;
      lng?: number;
    };

    const safeDest = (destination || '').trim().slice(0, 120);
    if (!safeDest) {
      res.status(400).json({ error: 'Please enter a destination or neighborhood.' });
      return;
    }

    // Attempt to ground the itinerary with real Google Places candidates if Maps key exists
    let groundedPlacesContext = '';
    if (getMapsKey() && typeof lat === 'number' && typeof lng === 'number') {
      try {
        const [foodRes, sightRes] = await Promise.all([
          fetchGoogleNearby({
            lat,
            lng,
            radiusMeters: 6000,
            includedPrimaryTypes: vegFriendly
              ? ['vegetarian_restaurant', 'vegan_restaurant', 'cafe', 'coffee_shop', 'restaurant']
              : ['restaurant', 'cafe', 'coffee_shop', 'bakery'],
            excludedTypes: FOOD_EXCLUDED_TYPES,
            excludedPrimaryTypes: FOOD_EXCLUDED_PRIMARY_TYPES,
            maxResultCount: 15,
            rankPreference: 'POPULARITY',
          }),
          fetchGoogleNearby({
            lat,
            lng,
            radiusMeters: 12000,
            includedTypes: ['tourist_attraction', 'park', 'museum', 'hindu_temple'],
            maxResultCount: 15,
            rankPreference: 'POPULARITY',
          }),
        ]);

        const goodFood = (foodRes.ok ? foodRes.places : []).filter((p) =>
          isLegitFoodPlace({
            name: p.displayName?.text || '',
            primaryType: p.primaryType,
            types: p.types,
            rating: p.rating ?? 0,
            reviewCount: p.userRatingCount ?? 0,
          })
        );
        const goodSights = (sightRes.ok ? sightRes.places : []).filter((p) =>
          isLegitExplorePlace({
            rating: p.rating ?? 0,
            reviewCount: p.userRatingCount ?? 0,
          })
        );

        const combined = [...goodFood.slice(0, 10), ...goodSights.slice(0, 10)];
        if (combined.length > 0) {
          const lines = combined.slice(0, 18).map((p) => {
            const name = p.displayName?.text || 'Spot';
            const addr = p.shortFormattedAddress || p.formattedAddress || '';
            const typeLabel = p.primaryTypeDisplayName?.text || p.primaryType || 'Place';
            const rating = p.rating ? `${p.rating}★` : '';
            return `- ${name} | ${typeLabel} | ${addr} ${rating}`.trim();
          });
          groundedPlacesContext = `\nReal nearby places from Google Places (prefer clustering these verified spots so the traveler doesn't zigzag):\n${lines.join('\n')}`;
        }
      } catch {
        // Proceed without grounding context if Places call fails
      }
    }

    const dayCount = duration === '2 Days' ? 2 : 1;
    const slotsInstruction =
      duration === 'Half Day'
        ? 'Include 2 time blocks (Morning and Afternoon, or Afternoon and Evening) with 2 stops each.'
        : 'Include 3 time blocks per day: Morning, Afternoon, and Evening, grouping nearby spots within the same neighborhood cluster so there is zero zigzagging across town.';

    const prompt = [
      `Create a thoughtful, neighborhood-clustered travel itinerary for "${safeDest}".`,
      `Preferences: Duration=${duration}, Budget=${budget}, Pace=${pace}, Veg-Friendly=${vegFriendly ? 'Yes (strictly vegetarian food stops)' : 'No'}.`,
      slotsInstruction,
      `Keep every description warm, crisp, and practical (1 short sentence).`,
      `Make travel between consecutive stops short (walk or brief ride within the same cluster whenever possible).`,
      groundedPlacesContext,
    ].join('\n');

    const schema = {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short warm editorial title for the trip' },
        destination: { type: 'string' },
        summary: { type: 'string', description: '1-2 concise sentences explaining how neighborhoods are clustered' },
        days: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              dayLabel: { type: 'string', description: 'e.g. Day 1' },
              theme: { type: 'string', description: 'Short neighborhood focus theme' },
              blocks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    period: { type: 'string', description: 'Morning, Afternoon, or Evening' },
                    clusterName: { type: 'string', description: 'Neighborhood cluster name to avoid zigzagging' },
                    transitNote: { type: 'string', description: 'Short note on getting between stops in this block' },
                    stops: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          time: { type: 'string', description: 'e.g. 8:30 AM' },
                          name: { type: 'string' },
                          kind: { type: 'string', description: 'food, cafe, sight, park, or shop' },
                          address: { type: 'string' },
                          note: { type: 'string', description: '1 crisp line explaining why it fits the vibe' },
                          durationStay: { type: 'string', description: 'e.g. 45 min' },
                        },
                        required: ['time', 'name', 'kind', 'address', 'note', 'durationStay'],
                      },
                    },
                  },
                  required: ['period', 'clusterName', 'transitNote', 'stops'],
                },
              },
            },
            required: ['dayLabel', 'theme', 'blocks'],
          },
        },
      },
      required: ['title', 'destination', 'summary', 'days'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are a warm, pragmatic local travel editor. Never suggest zigzagging across town. Cluster each time block (Morning, Afternoon, Evening) tightly inside one walkable neighborhood whenever possible. Write clean, concise plain-English notes without hype or buzzwords.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema,
        },
        store: false,
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'The itinerary planner returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(raw) as {
        title: string;
        destination: string;
        summary: string;
        days: Array<{
          dayLabel: string;
          theme: string;
          blocks: Array<{
            period: string;
            clusterName: string;
            transitNote: string;
            stops: Array<{
              time: string;
              name: string;
              kind: string;
              address: string;
              note: string;
              durationStay: string;
            }>;
          }>;
        }>;
      };

      // Attach direct Google Maps search links safely
      const enrichedDays = (parsed.days || []).slice(0, dayCount).map((day) => ({
        ...day,
        blocks: (day.blocks || []).map((block) => ({
          ...block,
          stops: (block.stops || []).map((stop) => ({
            ...stop,
            googleMapsUri: buildMapsSearchUrl(stop.name, stop.address || safeDest),
          })),
        })),
      }));

      res.json({
        plan: {
          id: `trip_${Date.now()}`,
          createdAt: new Date().toISOString(),
          title: parsed.title,
          destination: parsed.destination || safeDest,
          summary: parsed.summary,
          duration,
          budget,
          pace,
          vegFriendly,
          isSample: false,
          days: enrichedDays,
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to generate itinerary right now.';
      const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 502;
      res.status(status).json({ error: msg });
    }
  });

  // Dev Vite middleware vs production static serve
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VibePin server listening on http://localhost:${PORT}`);
  });
}

createServer();
