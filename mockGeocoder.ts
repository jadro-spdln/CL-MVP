export type GeocodeSuggestion = {
  id: string;
  label: string;
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
};

const MOCK: GeocodeSuggestion[] = [
  {
    id: "1",
    label: "200 Broadway, New York, NY 10007",
    street: "200 Broadway",
    city: "New York",
    state: "NY",
    postalCode: "10007",
    lat: 40.7133,
    lng: -74.0072
  },
  {
    id: "2",
    label: "10 Hudson Yards, New York, NY 10001",
    street: "10 Hudson Yards",
    city: "New York",
    state: "NY",
    postalCode: "10001",
    lat: 40.7527,
    lng: -74.0027
  },
  {
    id: "3",
    label: "1 Liberty Plz, New York, NY 10006",
    street: "1 Liberty Plz",
    city: "New York",
    state: "NY",
    postalCode: "10006",
    lat: 40.7097,
    lng: -74.0124
  }
];

export async function mockGeocode(query: string): Promise<GeocodeSuggestion[]> {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return [];
  return MOCK.filter((x) => x.label.toLowerCase().includes(q)).slice(0, 6);
}
