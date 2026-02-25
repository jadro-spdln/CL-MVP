import { GeocodeSuggestion } from "./mockGeocoder";

export async function mapboxGeocode(
  query: string,
  token: string
): Promise<GeocodeSuggestion[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const url =
    "https://api.mapbox.com/geocoding/v5/mapbox.places/" +
    encodeURIComponent(q) +
    ".json?autocomplete=true&limit=6&types=address&access_token=" +
    encodeURIComponent(token);

  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();

  const features = Array.isArray(data?.features) ? data.features : [];
  return features.map((f: any) => ({
    id: String(f.id ?? f.place_name),
    label: String(f.place_name ?? ""),
    lat: Array.isArray(f.center) ? f.center[1] : undefined,
    lng: Array.isArray(f.center) ? f.center[0] : undefined
  }));
}
