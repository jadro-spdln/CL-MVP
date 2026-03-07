import { NextResponse } from "next/server";

type OutSuggestion = {
  id: string;
  label: string;
  lat?: number;
  lng?: number;
};

function formatUSAddress(r: any): string {
  const addr = r.address ?? {};

  const house = addr.house_number ?? "";
  const road = addr.road ?? addr.pedestrian ?? addr.street ?? "";
  const city =
    addr.city ??
    addr.town ??
    addr.village ??
    addr.hamlet ??
    addr.municipality ??
    "";
  const state = addr.state_code ?? addr.state ?? "";
  const postcode = addr.postcode ?? "";

  const street = [house, road].filter(Boolean).join(" ").trim();

  if (street && city && state) {
    return `${street}, ${city}, ${state}${postcode ? ` ${postcode}` : ""}`;
  }

  // Fallback: clean display_name
  const raw = String(r.display_name ?? "").trim();
  return raw
    .replace(", United States", "")
    .replace(", USA", "")
    .replace(/, [^,]* County/g, "")
    .trim();
}

function toSuggestions(rows: any[]): OutSuggestion[] {
  return rows
    .map((r) => {
      const lat = r?.lat != null ? Number(r.lat) : undefined;
      const lng = r?.lon != null ? Number(r.lon) : undefined;

      const label = formatUSAddress(r);
      if (!label) return null;

      return {
        id: String(r?.place_id ?? label),
        label,
        lat: Number.isFinite(lat) ? lat : undefined,
        lng: Number.isFinite(lng) ? lng : undefined,
      } as OutSuggestion;
    })
    .filter(Boolean)
    .slice(0, 6) as OutSuggestion[];
}

async function fetchNominatimUS(q: string): Promise<OutSuggestion[]> {
  const url =
    "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&countrycodes=us&q=" +
    encodeURIComponent(q);

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "CL-MVP/1.0 (demo geocoder)",
    },
    cache: "no-store",
  });

  if (!res.ok) return [];

  const data = await res.json();
  const rows: any[] = Array.isArray(data) ? data : [];
  return toSuggestions(rows);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 3) {
    return NextResponse.json([] satisfies OutSuggestion[]);
  }

  try {
    const suggestions = await fetchNominatimUS(q);
    return NextResponse.json(suggestions);
  } catch {
    return NextResponse.json([] satisfies OutSuggestion[]);
  }
}