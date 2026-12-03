import { OrderError } from "../order-types";

export const DAVAO_CITY_BOUNDS = {
  minLat: 6.92,
  maxLat: 7.58,
  minLng: 125.20,
  maxLng: 125.68,
} as const;

// Mainland Davao City boundary vertices (lat, lng) ordered counter-clockwise.
// Covers Toril/Sirawan, Marilog, Paquibato, Lasang, Bunawan, Buhangin, Agdao, Poblacion, and Talomo while excluding Samal Island and neighboring cities.
const DAVAO_CITY_POLYGON: readonly [number, number][] = [
  [6.925, 125.43], // Sirawan / southern Toril coast
  [7.015, 125.51], // Toril / Daliao coast
  [7.045, 125.58], // Talomo / Matina coast
  [7.068, 125.625], // Poblacion / Bankerohan coast
  [7.095, 125.645], // Agdao / Lanang coast
  [7.145, 125.665], // Sasa / Panacan coast
  [7.285, 125.672], // Bunawan / Lasang coast
  [7.42, 125.62], // Paquibato east
  [7.57, 125.55], // Paquibato north
  [7.56, 125.24], // Marilog north-west
  [7.35, 125.205], // Marilog west
  [7.12, 125.27], // Baguio / Mt. Apo foothills
  [6.98, 125.33], // Toril west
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

export function assertInsideDavaoCity(latitude: number, longitude: number): void {
  if (!isInsideDavaoCity(latitude, longitude)) {
    throw new OrderError(422, "Stall location must be inside Davao City.");
  }
}
