import type { City } from '../types';

/** World clock cities, in the order "+" adds them. */
export const CITIES: readonly City[] = [
  { id: 'london', name: 'London', tz: 'Europe/London', off: 0 },
  { id: 'tokyo', name: 'Tokyo', tz: 'Asia/Tokyo', off: 9 },
  { id: 'sydney', name: 'Sydney', tz: 'Australia/Sydney', off: 11 },
  { id: 'paris', name: 'Paris', tz: 'Europe/Paris', off: 1 },
  { id: 'honolulu', name: 'Honolulu', tz: 'Pacific/Honolulu', off: -10 },
  { id: 'cairo', name: 'Cairo', tz: 'Africa/Cairo', off: 2 },
  { id: 'rio', name: 'Rio de Janeiro', tz: 'America/Sao_Paulo', off: -3 },
  { id: 'delhi', name: 'New Delhi', tz: 'Asia/Kolkata', off: 5.5 },
  { id: 'reykjavik', name: 'Reykjavík', tz: 'Atlantic/Reykjavik', off: 0 },
  { id: 'toronto', name: 'Toronto', tz: 'America/Toronto', off: -5 },
];

/** The cities a new phone shows. */
export const DEFAULT_CITIES: readonly string[] = ['london', 'tokyo', 'sydney'];
