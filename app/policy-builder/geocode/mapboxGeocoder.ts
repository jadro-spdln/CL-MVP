import { GeocodeSuggestion } from "./mockGeocoder";

/**
 * NOTE:
 * We keep the function name `mapboxGeocode` so we don't have to change
 * any imports elsewhere in the MVP. This now uses Maps.co (OSM) instead of Mapbox.
 *
 * Maps.co endpoint:
 *   https://geocode.maps.co/search?q=...&limit=...
 */
export async function mapboxGeocode(
  query: string,
  _tokenUnused?: string
): Promise<GeocodeSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const url =
    "https://geocode.maps.co/search?q=" +
    encodeURIComponent(q) +
    "&limit=6";

  try {
    const res = await fetch(url, {
      // No API key required for Maps.co
      headers: {
        Accept: "application/json",
      },
    });

    if (!res.ok) return [];

    const data = await res.json();
    const rows: any[] = Array.isArray(data) ? data : [];

    return rows.slice(0, 6).map((r) => {
      const lat = r?.lat != null ? Number(r.lat) : undefined;
      const lng = r?.lon != null ? Number(r.lon) : undefined;

      // Some responses include "display_name"; use that as the label.
      const label = String(r?.display_name ?? r?.name ?? "").trim();

      return {
        id: String(r?.place_id ?? label ?? Math.random()),
        label,
        lat: Number.isFinite(lat) ? lat : undefined,
        lng: Number.isFinite(lng) ? lng : undefined,
      } as GeocodeSuggestion;
    });
  } catch {
    // Network / parsing error -> return empty suggestions
    return [];
  }
}