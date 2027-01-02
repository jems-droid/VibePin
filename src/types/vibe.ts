export type PageView = 'home' | 'right-now' | 'explore' | 'plan' | 'saved';

export type WeatherMood =
  | 'morning-sun'
  | 'afternoon-sun'
  | 'overcast'
  | 'rainy'
  | 'golden-hour'
  | 'night';

export interface LiveWeather {
  temperatureC: number;
  weatherCode: number;
  conditionLabel: string;
  isDay: boolean;
  localTime: string;
  localHour: number;
  timezone?: string;
  mood: WeatherMood;
}

export type FoodCategory = 'proper_meal' | 'quick_bite' | 'tea_cafe';
export type ExploreCategory = 'chill_views' | 'culture_sights' | 'parks_walks' | 'shopping_browse';

export type TripDuration = 'Half Day' | '1 Day' | '2 Days';
export type TripBudget = 'Budget' | 'Mid-range' | 'Flexible';
export type TripPace = 'Relaxed' | 'Balanced' | 'Packed';

export interface UserLocation {
  label: string;
  lat: number;
  lng: number;
  isAutoDetected?: boolean;
}

export interface PhotoAttribution {
  name: string;
  uri?: string;
}

export interface PlaceItem {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  rating: number;
  reviewCount: number;
  openNow: boolean;
  vibeNote: string;
  category: FoodCategory | ExploreCategory | string;
  isVeg?: boolean;
  priceHint?: string;
  primaryType?: string;
  types?: string[];
  googleMapsUri: string;
  imageUrl: string;
  fallbackTone?: 'meal' | 'cafe' | 'snack' | 'hill' | 'temple' | 'park';
  photoAttribution?: PhotoAttribution;
  neighborhood: string;
  distanceMeters: number;
  distanceLabel: string;
  durationLabel: string;
  travelMode: 'walk' | 'drive';
  source: 'google_places';
}

export interface SplitPlacesResult {
  walkable: PlaceItem[];
  byDrive: PlaceItem[];
  error?: string;
}

export interface ItineraryStop {
  time: string;
  name: string;
  kind: 'food' | 'cafe' | 'sight' | 'park' | 'shop' | string;
  address: string;
  note: string;
  durationStay: string;
  googleMapsUri: string;
}

export interface ItineraryBlock {
  period: string;
  clusterName: string;
  transitNote: string;
  stops: ItineraryStop[];
}

export interface ItineraryDay {
  dayLabel: string;
  theme: string;
  blocks: ItineraryBlock[];
}

export interface ItineraryPlan {
  id: string;
  createdAt: string;
  title: string;
  destination: string;
  summary: string;
  duration: TripDuration;
  budget: TripBudget;
  pace: TripPace;
  vegFriendly: boolean;
  days: ItineraryDay[];
}

export interface PlanDayRequest {
  destination: string;
  duration: TripDuration;
  budget: TripBudget;
  pace: TripPace;
  vegFriendly: boolean;
  lat?: number;
  lng?: number;
}
