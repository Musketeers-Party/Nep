import AsyncStorage from '@react-native-async-storage/async-storage';
import { GemLimits, type Coordinates, type NearbySnapshot, type Pin } from '../types/gems';
import { NilUuid, UuidPattern } from '../types/shared';

const cacheKey = (account: string) => `nep.nearby.v1.${account}`;

function validCenter(point: Coordinates) {
  return (
    Number.isFinite(point?.latitude) &&
    Math.abs(point.latitude) <= GemLimits.maxLatitude &&
    Number.isFinite(point.longitude) &&
    Math.abs(point.longitude) <= GemLimits.maxLongitude
  );
}

// Short-distance approximation around the saved center, including the date line.
export function sameArea(a: Coordinates, b: Coordinates) {
  if (!validCenter(b)) return false;
  const metersPerDegree = 111_320;
  const longitude = Math.abs(a.longitude - b.longitude);
  const east = Math.min(longitude, 360 - longitude) * Math.cos((a.latitude * Math.PI) / 180);
  return Math.hypot(a.latitude - b.latitude, east) * metersPerDegree <= GemLimits.nearbyReuseMeters;
}

// Keep this order stable: existing compact snapshots have no field names.
function packPin({ id, latitude, longitude, category, hint, distance_m, expires_at, seeded }: Pin) {
  return [id, latitude, longitude, category, hint, distance_m, expires_at, seeded] as const;
}

type StoredPin = Pin | ReturnType<typeof packPin>;

function unpackPin(pin: StoredPin): Pin {
  if (!Array.isArray(pin)) return pin as Pin; // Legacy snapshots and API responses use objects.
  const [id, latitude, longitude, category, hint, distance_m, expires_at, seeded] = pin;
  return { id, latitude, longitude, category, hint, distance_m, expires_at, seeded };
}

// Only map fields may cross the storage boundary, even if the server adds detail fields.
export function mapPins(pins: StoredPin[], now: number): Pin[] {
  const result: Pin[] = [];
  for (const item of pins) {
    const pin = unpackPin(item);
    if (!validCenter(pin)) continue;
    const { id, latitude, longitude, category, hint, distance_m, expires_at, seeded } = pin;
    if (
      typeof id !== 'string' ||
      !UuidPattern.test(id) ||
      id === NilUuid ||
      typeof category !== 'string' ||
      typeof hint !== 'string' ||
      typeof seeded !== 'boolean' ||
      !Number.isFinite(distance_m) ||
      distance_m < 0 ||
      distance_m > GemLimits.nearbyRadiusMeters ||
      typeof expires_at !== 'string' ||
      !(Date.parse(expires_at) > now)
    )
      continue;
    result.push({ id, latitude, longitude, category, hint, distance_m, expires_at, seeded });
  }
  return result;
}

export async function readNearby(account: string): Promise<NearbySnapshot | null> {
  const raw = await AsyncStorage.getItem(cacheKey(account)).catch(() => null);
  if (!raw) return null;
  let snapshot: Omit<NearbySnapshot, 'pins'> & { pins: StoredPin[] };
  try {
    snapshot = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    !validCenter(snapshot?.center) ||
    !Number.isFinite(snapshot.savedAt) ||
    !Array.isArray(snapshot.pins)
  )
    return null;
  const { latitude, longitude } = snapshot.center;
  return {
    center: { latitude, longitude },
    savedAt: snapshot.savedAt,
    pins: mapPins(snapshot.pins, Date.now()),
  };
}

export function saveNearby(account: string, { center, savedAt, pins }: NearbySnapshot) {
  const { latitude, longitude } = center;
  const snapshot = { center: { latitude, longitude }, savedAt, pins: pins.map(packPin) };
  return AsyncStorage.setItem(cacheKey(account), JSON.stringify(snapshot));
}

export function clearNearby(account: string) {
  return AsyncStorage.removeItem(cacheKey(account));
}
