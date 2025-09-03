// hooks/useCoordsFromCity.ts
import { useEffect, useState } from "react";
import { geocodeCity, GeoResult } from "../services/geocode";

export function useCoordsFromCity(city?: string | null) {
  const [coords, setCoords] = useState<GeoResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!city) { setCoords(null); return; }
      try {
        setLoading(true);
        setError(null);
        const c = await geocodeCity(city);
        if (alive) setCoords(c);
      } catch (e: any) {
        if (alive) setError(e?.message ?? "Geocoding failed");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [city]);

  return { coords, loading, error };
}