import { Coordinates, RouteResult } from '../types/models';

const EARTH_RADIUS_KM = 6371;

export interface PresetLocation {
  label: string;
  alamat: string;
  latitude: number;
  longitude: number;
}

export const DEFAULT_BANDUNG_LOCATION: PresetLocation = {
  label: 'Jl. Karapitan, Kota Bandung',
  alamat: 'Jl. Karapitan No. 116, Kel. Cikawao, Kec. Lengkong, Kota Bandung',
  latitude: -6.9281,
  longitude: 107.6152,
};

export const BANDUNG_PRESET_LOCATIONS: PresetLocation[] = [
  DEFAULT_BANDUNG_LOCATION,
  {
    label: 'Kampus ITB / Jl. Ganesha, Bandung',
    alamat: 'Jl. Ganesha No. 10, Lb. Siliwangi, Kec. Coblong, Kota Bandung',
    latitude: -6.8915,
    longitude: 107.6107,
  },
  {
    label: 'Alun-Alun & Jl. Asia Afrika',
    alamat: 'Jl. Asia Afrika, Balonggede, Kec. Regol, Kota Bandung',
    latitude: -6.9218,
    longitude: 107.6071,
  },
  {
    label: 'Kawasan Jl. Braga, Bandung',
    alamat: 'Jl. Braga No. 45, Kec. Sumur Bandung, Kota Bandung',
    latitude: -6.9175,
    longitude: 107.6095,
  },
  {
    label: 'Jl. Buah Batu, Kota Bandung',
    alamat: 'Jl. Buah Batu No. 150, Kec. Lengkong, Kota Bandung',
    latitude: -6.9375,
    longitude: 107.6242,
  },
];

/**
 * Rumus Haversine — menghitung jarak garis lurus (km) antara dua koordinat GPS (WGS 84)
 * a = sin²(Δφ/2) + cos(φ1)·cos(φ2)·sin²(Δλ/2)
 * d = 2R · atan2(√a, √(1−a))
 */
export function haversineKm(p1: Coordinates, p2: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(p2.latitude - p1.latitude);
  const dLng = toRad(p2.longitude - p1.longitude);
  const lat1 = toRad(p1.latitude);
  const lat2 = toRad(p2.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((EARTH_RADIUS_KM * c).toFixed(2));
}

export function estimasiMenitDariJarak(jarakKm: number): number {
  return Math.max(6, Math.round(jarakKm * 4.5 + 6));
}

/**
 * Formula Ongkos Kirim berbasis GIS:
 * Gratis Ongkir promo jika jarak <= 0.5 km atau subtotal >= Rp 100.000
 * Selain itu: Rp 5.000 dasar + ceil(jarakKm * Rp 2.500)
 */
export function hitungOngkirGis(jarakKm: number, subtotal: number): number {
  if (jarakKm <= 0.5 || subtotal >= 100000) return 0;
  return 5000 + Math.ceil(jarakKm * 2500);
}

export function formatRupiah(nominal: number): string {
  const rounded = Math.round(nominal || 0);
  return 'Rp ' + rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatRupiahSingkat(nominal: number): string {
  if (nominal >= 1000) {
    return `Rp ${Math.round(nominal / 1000)}rb+`;
  }
  return formatRupiah(nominal);
}

const OSRM_ROUTE_CACHE = new Map<string, RouteResult>();

const OSRM_ENDPOINTS = [
  'https://router.project-osrm.org/route/v1/driving',
  'https://routing.openstreetmap.de/routed-car/route/v1/driving',
];

async function queryOsrmEndpoint(
  baseUrl: string,
  origin: Coordinates,
  dest: Coordinates
): Promise<RouteResult | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const url = `${baseUrl}/${origin.longitude},${origin.latitude};${dest.longitude},${dest.latitude}?overview=full&geometries=geojson&steps=false`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'RestaurwarApp/1.0',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const json = await res.json();
    if (json && json.code === 'Ok' && json.routes && json.routes[0]) {
      const route = json.routes[0];
      const coords: [number, number][] = (route.geometry?.coordinates || []).map(
        (c: [number, number]) => [c[1], c[0]]
      );
      if (coords.length >= 2) {
        return {
          coords,
          distanceKm: Number((route.distance / 1000).toFixed(2)),
          durationMin: Math.max(4, Math.round(route.duration / 60)),
          isLiveOsrm: true,
        };
      }
    }
  } catch {
    clearTimeout(timer);
  }
  return null;
}

/**
 * Mengambil rute jaringan jalan nyata dari OSRM Driving Engine (multi-endpoint + cache).
 * Fallback otomatis ke jalur belok bertahap jika benar-benar offline.
 */
export async function fetchOsrmRoute(origin: Coordinates, dest: Coordinates): Promise<RouteResult> {
  const cacheKey = `${origin.latitude.toFixed(5)},${origin.longitude.toFixed(5)}->${dest.latitude.toFixed(5)},${dest.longitude.toFixed(5)}`;
  const cached = OSRM_ROUTE_CACHE.get(cacheKey);
  if (cached) return cached;

  const fallbackDist = Math.max(0.2, Number((haversineKm(origin, dest) * 1.25).toFixed(2)));
  const fallbackDur = estimasiMenitDariJarak(fallbackDist);

  for (const endpoint of OSRM_ENDPOINTS) {
    const liveRoute = await queryOsrmEndpoint(endpoint, origin, dest);
    if (liveRoute) {
      OSRM_ROUTE_CACHE.set(cacheKey, liveRoute);
      return liveRoute;
    }
  }

  // Fallback offline: ikuti pola grid jalan (tidak lurus memotong blok)
  const midLat = (origin.latitude + dest.latitude) / 2;
  const waypoints: [number, number][] = [
    [origin.latitude, origin.longitude],
    [midLat, origin.longitude],
    [midLat, dest.longitude],
    [dest.latitude, dest.longitude],
  ];
  const coords: [number, number][] = [];
  for (let seg = 0; seg < waypoints.length - 1; seg++) {
    const [lat1, lng1] = waypoints[seg];
    const [lat2, lng2] = waypoints[seg + 1];
    const subSteps = 4;
    for (let i = 0; i < subSteps; i++) {
      const t = i / subSteps;
      coords.push([lat1 + (lat2 - lat1) * t, lng1 + (lng2 - lng1) * t]);
    }
  }
  coords.push([dest.latitude, dest.longitude]);

  return {
    coords,
    distanceKm: fallbackDist,
    durationMin: fallbackDur,
    isLiveOsrm: false,
  };
}
