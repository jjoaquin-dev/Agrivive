export const DAVAO_CITY_BOUNDS = {
  minLat: 6.92,
  maxLat: 7.58,
  minLng: 125.20,
  maxLng: 125.68,
} as const;

const DAVAO_CITY_POLYGON: readonly [number, number][] = [
  [6.925, 125.43],
  [7.015, 125.51],
  [7.045, 125.58],
  [7.068, 125.625],
  [7.095, 125.645],
  [7.145, 125.665],
  [7.285, 125.672],
  [7.42, 125.62],
  [7.57, 125.55],
  [7.56, 125.24],
  [7.35, 125.205],
  [7.12, 125.27],
  [6.98, 125.33],
];

export function isInsideDavaoCity(latitude: number, longitude: number): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return false;
  if (
    latitude < DAVAO_CITY_BOUNDS.minLat ||
    latitude > DAVAO_CITY_BOUNDS.maxLat ||
    longitude < DAVAO_CITY_BOUNDS.minLng ||
    longitude > DAVAO_CITY_BOUNDS.maxLng
  ) {
    return false;
  }

  let inside = false;
  for (let i = 0, j = DAVAO_CITY_POLYGON.length - 1; i < DAVAO_CITY_POLYGON.length; j = i++) {
    const [yi, xi] = DAVAO_CITY_POLYGON[i]!;
    const [yj, xj] = DAVAO_CITY_POLYGON[j]!;
    const intersects =
      yi > latitude !== yj > latitude &&
      longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

export interface DavaoLocationResult {
  placeId: string;
  displayName: string;
  shortLabel: string;
  latitude: number;
  longitude: number;
}

interface NominatimRawPlace {
  place_id?: number | string;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
  address?: {
    city?: string;
    town?: string;
    municipality?: string;
    county?: string;
    state?: string;
  };
}

function belongsToDavaoCity(item: NominatimRawPlace, lat: number, lng: number): boolean {
  if (!isInsideDavaoCity(lat, lng)) return false;
  const addr = item.address;
  if (!addr) return true;
  const cityText = [addr.city, addr.town, addr.municipality, addr.county]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(" ")
    .toLowerCase();
  if (!cityText) return true;
  return cityText.includes("davao city") || cityText === "davao";
}

export async function searchDavaoLocations(
  query: string,
  signal?: AbortSignal,
): Promise<DavaoLocationResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const searchQuery = /davao/i.test(clean) ? clean : `${clean}, Davao City`;
  const viewbox = `${DAVAO_CITY_BOUNDS.minLng},${DAVAO_CITY_BOUNDS.maxLat},${DAVAO_CITY_BOUNDS.maxLng},${DAVAO_CITY_BOUNDS.minLat}`;
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=ph&bounded=1` +
    `&viewbox=${encodeURIComponent(viewbox)}&limit=6&q=${encodeURIComponent(searchQuery)}`;

  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), 8000);
  const onAbort = () => timeoutController.abort();
  signal?.addEventListener("abort", onAbort);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "AgriviveSellerApp/1.0",
      },
      signal: timeoutController.signal,
    });
    if (!response.ok) {
      throw new Error("Location search is temporarily unavailable.");
    }
    const raw = (await response.json()) as NominatimRawPlace[];
    if (!Array.isArray(raw)) return [];

    const results: DavaoLocationResult[] = [];
    for (const item of raw) {
      const latitude = Number(item.lat);
      const longitude = Number(item.lon);
      if (!belongsToDavaoCity(item, latitude, longitude)) continue;
      const displayName = (item.display_name || item.name || "").trim();
      if (!displayName) continue;
      const shortLabel = (item.name || displayName.split(",")[0] || displayName).trim();
      results.push({
        placeId: String(item.place_id ?? `${latitude},${longitude}`),
        displayName,
        shortLabel,
        latitude: parseFloat(latitude.toFixed(6)),
        longitude: parseFloat(longitude.toFixed(6)),
      });
    }
    return results;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
