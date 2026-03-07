import { NextResponse } from "next/server";

/**
 * Fire-protection proxy using OpenStreetMap Overpass API (free).
 * Returns:
 *  - nearestFireStationMiles
 *  - stationsWithin2Miles
 *  - proxyTier (LOW/MEDIUM/HIGH)
 *  - estimatedIsoPpc (1-10)  <-- NOT official ISO/Verisk PPC. For demo realism only.
 */

type FireProtectionResponse = {
  nearestFireStationMiles: number | null;
  stationsWithin2Miles: number;
  proxyTier: "LOW" | "MEDIUM" | "HIGH";
  estimatedIsoPpc: number | null;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function haversineMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R_km = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const km = R_km * c;
  const miles = km * 0.621371;
  return miles;
}

function classifyProxy(nearestMiles: number | null, count2mi: number): FireProtectionResponse["proxyTier"] {
  if (nearestMiles === null) return "LOW";
  // Simple heuristics for demo
  if (nearestMiles <= 1 && count2mi >= 2) return "HIGH";
  if (nearestMiles <= 2 || count2mi >= 1) return "MEDIUM";
  return "LOW";
}

/**
 * Demo-only ISO/PPC estimate (1–10). Not official.
 * Lower number = better protection.
 */
function estimateIsoPpc(nearestMiles: number | null, count2mi: number): number | null {
  if (nearestMiles === null) return 10;

  // Base off distance
  let score: number;
  if (nearestMiles <= 0.5) score = 3;
  else if (nearestMiles <= 1) score = 4;
  else if (nearestMiles <= 2) score = 6;
  else if (nearestMiles <= 5) score = 8;
  else score = 9;

  // Adjust based on density
  if (count2mi >= 3) score -= 1;
  else if (count2mi === 0) score += 1;

  return clamp(score, 1, 10);
}

async function queryOverpassFireStations(lat: number, lng: number) {
  // Search radius in meters (~5 miles = 8046m). We'll compute exact distances ourselves.
  const radiusMeters = 9000;

  // Query both nodes/ways/relations with amenity=fire_station
  const overpassQuery = `
    [out:json][timeout:25];
    (
      node["amenity"="fire_station"](around:${radiusMeters},${lat},${lng});
      way["amenity"="fire_station"](around:${radiusMeters},${lat},${lng});
      relation["amenity"="fire_station"](around:${radiusMeters},${lat},${lng});
    );
    out center;
  `;

  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "text/plain",
      Accept: "application/json",
      // Overpass can be sensitive; identifying UA is polite.
      "User-Agent": "CL-MVP/1.0 (fire protection proxy)",
    },
    body: overpassQuery,
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Overpass error: ${res.status}`);
  }

  const json = await res.json();
  const elements: any[] = Array.isArray(json?.elements) ? json.elements : [];
  return elements;
}

function getElementLatLng(el: any): { lat: number; lng: number } | null {
  // node
  if (typeof el?.lat === "number" && typeof el?.lon === "number") {
    return { lat: el.lat, lng: el.lon };
  }
  // way/relation center
  if (typeof el?.center?.lat === "number" && typeof el?.center?.lon === "number") {
    return { lat: el.center.lat, lng: el.center.lon };
  }
  return null;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      {
        nearestFireStationMiles: null,
        stationsWithin2Miles: 0,
        proxyTier: "LOW",
        estimatedIsoPpc: null,
      } satisfies FireProtectionResponse,
      { status: 400 }
    );
  }

  try {
    const els = await queryOverpassFireStations(lat, lng);

    const distances = els
      .map((el) => getElementLatLng(el))
      .filter(Boolean)
      .map((p) => haversineMiles(lat, lng, (p as any).lat, (p as any).lng))
      .filter((d) => Number.isFinite(d))
      .sort((a, b) => a - b);

    const nearest = distances.length ? distances[0] : null;
    const count2 = distances.filter((d) => d <= 2).length;

    const tier = classifyProxy(nearest, count2);
    const isoEst = estimateIsoPpc(nearest, count2);

    const out: FireProtectionResponse = {
      nearestFireStationMiles: nearest !== null ? Number(nearest.toFixed(2)) : null,
      stationsWithin2Miles: count2,
      proxyTier: tier,
      estimatedIsoPpc: isoEst,
    };

    return NextResponse.json(out);
  } catch {
    // If Overpass is slow/limited, return a safe default so the UI doesn't break.
    const out: FireProtectionResponse = {
      nearestFireStationMiles: null,
      stationsWithin2Miles: 0,
      proxyTier: "LOW",
      estimatedIsoPpc: 10,
    };
    return NextResponse.json(out);
  }
}