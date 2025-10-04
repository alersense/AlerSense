// --- Tipler ---
export type WeatherPoint = {
  time: string;                // ISO 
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

export type AirQualityPoint = {
  time: string;
  european_aqi?: number;     
  epa_aqi?: number;          // (ABD standardı, opsiyonel kalsın)
  pm10?: number;
  pm2_5?: number;
  carbon_monoxide?: number;
  nitrogen_dioxide?: number;
  sulphur_dioxide?: number;
  ozone?: number;
};


export async function getAirQuality(lat?: number, lon?: number): Promise<AirQualityPoint[]> {
  const { lat: LAT, lon: LON } = (lat != null && lon != null)
    ? { lat, lon }
    : CURRENT_COORDS;

  const url = withParams(BASE_AIR, {
    latitude: LAT,
    longitude: LON,
    hourly: "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi",
    timezone: "Europe/Istanbul",
  });
  console.log("🌐 AQI URL:", url);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo AQI error: ${res.status}`);
  const j = await res.json();

  return j.hourly.time.map((t: string, i: number) => ({
    time: t,
    european_aqi: j.hourly.european_aqi?.[i],
    pm10: j.hourly.pm10?.[i],
    pm2_5: j.hourly.pm2_5?.[i],
    carbon_monoxide: j.hourly.carbon_monoxide?.[i],
    nitrogen_dioxide: j.hourly.nitrogen_dioxide?.[i],
    sulphur_dioxide: j.hourly.sulphur_dioxide?.[i],
    ozone: j.hourly.ozone?.[i],
  }));
}
// --- Yardımcı ---
const withParams = (url: string, params: Record<string, string | number>) =>
  url +
  "?" +
  new URLSearchParams(
    Object.entries(params).map(([k, v]) => [k, String(v)])
  ).toString();

// --- API Baz URL’leri ---
const BASE_FORECAST = "https://api.open-meteo.com/v1/forecast";        // hava, uv vs.
const BASE_AIR      = "https://air-quality-api.open-meteo.com/v1/air-quality"; // AQI + pollen
const BASE_POLLEN   = BASE_AIR; // ayrı domain yok, aynı endpoint'ten çekiyoruz

// --- Global koordinat deposu (tek kaynak) ---
let CURRENT_COORDS = { lat: 41.01, lon: 28.97 }; // İstanbul default

export function setCoords(lat: number, lon: number) {
  if (Number.isFinite(lat) && Number.isFinite(lon)) {
    CURRENT_COORDS = { lat, lon };
    if (__DEV__) console.log("📍 setCoords:", CURRENT_COORDS);
  }
}
export function getCoords() {
  return CURRENT_COORDS;
}

// --- Fonksiyonlar ---
// Saatlik sıcaklık, yağış, rüzgar
export async function getWeather(lat?: number, lon?: number): Promise<WeatherPoint[]> {
  const { lat: LAT, lon: LON } = (lat != null && lon != null) ? { lat, lon } : CURRENT_COORDS;

  const url = withParams(BASE_FORECAST, {
    latitude: LAT,
    longitude: LON,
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

// UV + polen verisi (iki endpoint'ten birleştir)
export async function getUVandPollen(lat?: number, lon?: number): Promise<UVPollenPoint[]> {
  const { lat: LAT, lon: LON } = (lat != null && lon != null) ? { lat, lon } : CURRENT_COORDS;

  // UV forecast
  const uvUrl = withParams(BASE_FORECAST, {
    latitude: LAT,
    longitude: LON,
    hourly: "uv_index,uv_index_clear_sky",
    timezone: "Europe/Istanbul",
  });

  // Pollen
  const pollenUrl = withParams(BASE_POLLEN, {
    latitude: LAT,
    longitude: LON,
    hourly: [
      "alder_pollen",
      "birch_pollen",
      "grass_pollen",
      "mugwort_pollen",
      "olive_pollen",
      "ragweed_pollen",
    ].join(","),
    timezone: "Europe/Istanbul",
  });


  console.log("🌐 UV URL:", uvUrl);
  console.log("🌐 Pollen URL:", pollenUrl);


  const [uvRes, polRes] = await Promise.all([fetch(uvUrl), fetch(pollenUrl)]);
  if (!uvRes.ok) throw new Error(`Open-Meteo UV error: ${uvRes.status}`);
  if (!polRes.ok) throw new Error(`Open-Meteo pollen error: ${polRes.status}`);

  const [uvJ, polJ] = await Promise.all([uvRes.json(), polRes.json()]);

  // Saat bazında birleştir: time → index map
  const map = new Map<string, UVPollenPoint>();

  (uvJ.hourly.time as string[]).forEach((t: string, i: number) => {
    map.set(t, {
      time: t,
      uv_index: uvJ.hourly.uv_index?.[i],
      uv_index_clear_sky: uvJ.hourly.uv_index_clear_sky?.[i],
    });
  });

  (polJ.hourly.time as string[]).forEach((t: string, i: number) => {
    const prev = map.get(t) ?? { time: t };
    map.set(t, {
      ...prev,
      alder_pollen: polJ.hourly.alder_pollen?.[i],
      birch_pollen: polJ.hourly.birch_pollen?.[i],
      grass_pollen: polJ.hourly.grass_pollen?.[i],
      mugwort_pollen: polJ.hourly.mugwort_pollen?.[i],
      olive_pollen: polJ.hourly.olive_pollen?.[i],
      ragweed_pollen: polJ.hourly.ragweed_pollen?.[i],
    });
  });

  return Array.from(map.values()).sort((a, b) => a.time.localeCompare(b.time));
}
export async function getCurrentAirQualityValue(lat?: number, lon?: number): Promise<{ value: number, all: AirQualityPoint[] }> {
  const data = await getAirQuality(lat, lon);

  const nowIso = new Date().toISOString().slice(0, 13);
  let current = data.find(d => d.time.startsWith(nowIso));

  if (!current || current.european_aqi == null) {
    current = data.find(d => d.european_aqi != null);
  }

  return {
    value: current?.european_aqi ?? 0,
    all: data
  };
}


// --- Debug bloğu (sadece development) ---
if (__DEV__) {
  (async () => {
    try {
      console.log("➡️ DEBUG: Fetching Open-Meteo data...");
      const { lat, lon } = getCoords(); // 👈 merkezi koordinatı kullan

      const [weather, uvp, aqi] = await Promise.all([
        getWeather(),       // param vermezsen CURRENT_COORDS
        getUVandPollen(),   // param vermezsen CURRENT_COORDS
        getAirQuality(),   // param vermezsen CURRENT_COORDS
      ]);
      
      console.log("AAAAAAAAA AİR QUALİTY:", aqi.slice(0, 2));
      console.log("📍 Coords used:", { lat, lon });
      console.log("🌡️ Weather sample (0..1):", weather.slice(0, 2));
      console.log("☀️ UV & Pollen sample (0..1):", uvp.slice(0, 2));
      console.log("🌫️ Air Quality sample (0..1):", aqi.slice(0, 2));

      const now = {
        time: weather[0]?.time,
        tempC: weather[0]?.temperature_2m,
        uv: uvp[0]?.uv_index,
        grass: uvp[0]?.grass_pollen,
        aqi: aqi[0]?.european_aqi, // ✅ EKLENDİ
      };
      
      console.log("📊 NOW:", now);
    } catch (e) {
      console.error("❌ DEBUG ERROR:", e);
    }
  })();
}