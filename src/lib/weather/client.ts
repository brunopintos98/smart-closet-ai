import type { GeocodingResult } from "./openMeteo";
import type { WeatherSnapshot } from "@/types/weather";

const CLIENT_TIMEOUT_MS = 8000;

export class WeatherRequestError extends Error {}

async function getJson<T>(url: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS) });
  } catch {
    throw new WeatherRequestError("network");
  }
  if (!response.ok) throw new WeatherRequestError(`HTTP ${response.status}`);
  return (await response.json()) as T;
}

const RETRY_DELAY_MS = 1500;

/**
 * One automatic retry: Open-Meteo sometimes rejects or delays requests from
 * shared hosting IPs for a moment. If both attempts fail, the UI offers the
 * manual weather controls.
 */
export async function fetchWeather(latitude: number, longitude: number): Promise<WeatherSnapshot> {
  const url = `/api/weather?lat=${latitude}&lon=${longitude}`;
  try {
    return await getJson<WeatherSnapshot>(url);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return getJson<WeatherSnapshot>(url);
  }
}

export async function searchCities(query: string): Promise<GeocodingResult[]> {
  const { results } = await getJson<{ results: GeocodingResult[] }>(
    `/api/geocode?q=${encodeURIComponent(query)}`,
  );
  return results;
}

export const DEFAULT_LOCATION: GeocodingResult = {
  name: "Buenos Aires",
  country: "Argentina",
  latitude: -34.61,
  longitude: -58.38,
};
