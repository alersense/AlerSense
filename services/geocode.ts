export type Coords = { lat: number; lon: number };
export type GeoResult = Coords & {
  resolvedName?: string;  // "Ankara, Türkiye" gibi
};

export async function geocodeCity(city: string): Promise<GeoResult | null> {
  const q = city?.trim();
  if (!q) return null;

  const url =
    "https://geocoding-api.open-meteo.com/v1/search" +
    `?name=${encodeURIComponent(q)}` +
    `&count=1&language=tr&format=json`;

  const res = await fetch(url);
  if (!res.ok) return null;

  const json = await res.json();
  const hit = json?.results?.[0];
  if (!hit) return null;

  const parts = [hit.name, hit.admin1, hit.country].filter(Boolean);
  return {
    lat: hit.latitude,
    lon: hit.longitude,
    resolvedName: parts.join(", "),
  };
}