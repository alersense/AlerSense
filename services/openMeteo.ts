// --- Tipler ---
export type WeatherPoint = {
  time: string;                // ISO timestamp
  temperature_2m?: number;
  precipitation?: number;
  wind_speed_10m?: number;
  relative_humidity_2m?: number;
};

export type UVPollenPoint = {
  time: string;
  uv_index?: number;
  uv_index_clear_sky?: number;
  alder_pollen?: number;
  birch_pollen?: number;
  grass_pollen?: number;
  mugwort_pollen?: number;
  olive_pollen?: number;
  ragweed_pollen?: number;
};

// --- Yardımcı ---
const withParams = (url: string, params: Record<string, string | number>) =>
  url +
  "?" +
  new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)])
  ).toString();

// --- API Baz URL’leri ---
const BASE_FORECAST = "https://api.open-meteo.com/v1/forecast";
const BASE_AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";

// --- Fonksiyonlar ---
// Saatlik sıcaklık, yağış, rüzgar, nem
export async function getWeather(lat: number, lon: number): Promise<WeatherPoint[]> {
  const url = withParams(BASE_FORECAST, {
    latitude: lat,
    longitude: lon,
    hourly: "temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m",
    timezone: "Europe/Istanbul",
  });

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo weather error: ${res.status}`);
  const j = await res.json();

  return j.hourly.time.map((t: string, i: number) => ({
    time: t,
    temperature_2m: j.hourly.temperature_2m?.[i],
    precipitation: j.hourly.precipitation?.[i],
    wind_speed_10m: j.hourly.wind_speed_10m?.[i],
    relative_humidity_2m: j.hourly.relative_humidity_2m?.[i],
  }));
}

// UV + polen verisi
export async function getUVandPollen(lat: number, lon: number): Promise<UVPollenPoint[]> {
  const url = withParams(BASE_AIR, {
    latitude: lat,
    longitude: lon,
    hourly: [
      "uv_index",
      "uv_index_clear_sky",
      "alder_pollen",
      "birch_pollen",
      "grass_pollen",
      "mugwort_pollen",
      "olive_pollen",
      "ragweed_pollen",
    ].join(","),
    timezone: "Europe/Istanbul",
  });

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo air error: ${res.status}`);
  const j = await res.json();

  return j.hourly.time.map((t: string, i: number) => ({
    time: t,
    uv_index: j.hourly.uv_index?.[i],
    uv_index_clear_sky: j.hourly.uv_index_clear_sky?.[i],
    alder_pollen: j.hourly.alder_pollen?.[i],
    birch_pollen: j.hourly.birch_pollen?.[i],
    grass_pollen: j.hourly.grass_pollen?.[i],
    mugwort_pollen: j.hourly.mugwort_pollen?.[i],
    olive_pollen: j.hourly.olive_pollen?.[i],
    ragweed_pollen: j.hourly.ragweed_pollen?.[i],
  }));
}
// --- Debug bloğu (sadece development ortamında çalışır) ---
if (__DEV__) {
  (async () => {
    try {
      const lat = 41.01, lon = 28.97; // İstanbul
      console.log("➡️ DEBUG: Fetching Open-Meteo data...");

      const [weather, uvp] = await Promise.all([
        getWeather(lat, lon),
        getUVandPollen(lat, lon),
      ]);

      console.log("🌡️ Weather sample (0..1):", weather.slice(0, 2));
      console.log("☀️ UV & Pollen sample (0..1):", uvp.slice(0, 2));

      const now = {
        time: weather[0]?.time,
        tempC: weather[0]?.temperature_2m,
        uv: uvp[0]?.uv_index,
        grass: uvp[0]?.grass_pollen,
      };
      console.log("📊 NOW:", now);
    } catch (e) {
      console.error("❌ DEBUG ERROR:", e);
    }
  })();
}