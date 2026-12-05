import AsyncStorage from '@react-native-async-storage/async-storage';
import { SEED_COURIERS, SEED_ORDERS, SEED_RESTAURANTS, SEED_SAVED_LOCATIONS, SEED_USERS } from '../data/seedBandung';
import { Coordinates, FoodMenu, Order, OrderStatus, Restaurant, SavedLocation, User, UserRole } from '../types/models';
import { estimasiMenitDariJarak, haversineKm } from '../utils/gis';

const KEYS = {
  API_URL: '@restaurwar_api_url_v2',
  USER: '@restaurwar_user_v2',
  USERS_LOCAL: '@restaurwar_users_local_v2',
  ORDERS_LOCAL: '@restaurwar_orders_local_v2',
  RESTAURANTS_CACHE: '@restaurwar_restaurants_cache_v2',
  SAVED_LOCATIONS: '@restaurwar_saved_locations_v2',
  DELIVERY_WORK_STATUS: '@restaurwar_delivery_work_v2',
};

// Default alamat Laragon lokal (bisa diubah ke IP Wi-Fi laptop dari menu Profil -> Pengaturan Server)
const DEFAULT_API_URL = 'http://10.0.2.2/restaurwar/backend-api/api.php';

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(KEYS.API_URL);
  return saved || DEFAULT_API_URL;
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.API_URL, url.trim());
}

async function fetchJsonWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 3000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timer);
    return await res.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export async function checkBackendHealth(): Promise<{ online: boolean; message: string }> {
  try {
    const base = await getApiBaseUrl();
    const json = await fetchJsonWithTimeout(`${base}?action=health`, {}, 2500);
    if (json && json.status === 'success') {
      return { online: true, message: `Terhubung ke MySQL (${json.restaurants} Restoran, ${json.foods} Menu)` };
    }
  } catch {
    // Offline fallback
  }
  return { online: false, message: 'Mode Offline / Cache Lokal (Siap Demo Tanpa Server)' };
}

export async function loginApi(
  email: string,
  password: string,
  roleDemo: UserRole
): Promise<{ ok: boolean; user?: User; message?: string; isOffline?: boolean }> {
  if (!email.trim() || !password.trim()) {
    return { ok: false, message: 'Masukkan username/email dan password terlebih dahulu.' };
  }

  try {
    const base = await getApiBaseUrl();
    const json = await fetchJsonWithTimeout(`${base}?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password: password.trim(), role: roleDemo }),
    });
    if (json && json.status === 'success' && json.user) {
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(json.user));
      return { ok: true, user: json.user, isOffline: false };
    }
    if (json && json.status === 'error') {
      return { ok: false, message: json.message || 'Username atau password salah.' };
    }
  } catch {
    // Lanjut ke verifikasi mode lokal/offline
  }

  const rawLocal = await AsyncStorage.getItem(KEYS.USERS_LOCAL);
  const storedLocal: (User & { password?: string })[] = rawLocal ? JSON.parse(rawLocal) : [];
  // Gabungkan akun default SEED_USERS + akun yang baru diregistrasi lokal
  const allLocalUsers = [
    ...SEED_USERS,
    ...storedLocal.filter(
      (lu) => !SEED_USERS.some((su) => su.email.toLowerCase() === lu.email.toLowerCase())
    ),
  ];

  const matched = allLocalUsers.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase()
  );

  if (!matched) {
    return { ok: false, message: 'Username/email tidak terdaftar.' };
  }

  if (matched.password && matched.password !== password.trim()) {
    return { ok: false, message: 'Password salah! Periksa huruf besar/kecil password Anda.' };
  }

  const safeUser: User = {
    user_id: matched.user_id,
    nama: matched.nama,
    email: matched.email,
    role: matched.role,
    alamat_default: matched.alamat_default,
    latitude: matched.latitude,
    longitude: matched.longitude,
  };
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(safeUser));
  return { ok: true, user: safeUser, isOffline: true };
}

export async function registerApi(payload: {
  nama: string;
  email: string;
  password: string;
  role: UserRole;
  alamat_default: string;
  latitude: number;
  longitude: number;
}): Promise<{ ok: boolean; user?: User; message?: string }> {
  if (!payload.nama.trim() || !payload.email.trim() || payload.password.length < 6) {
    return { ok: false, message: 'Nama, email, dan kata sandi (min 6 karakter) wajib diisi.' };
  }

  try {
    const base = await getApiBaseUrl();
    const json = await fetchJsonWithTimeout(`${base}?action=register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (json && json.status === 'success' && json.user) {
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(json.user));
      return { ok: true, user: json.user };
    }
    if (json && json.status === 'error') {
      return { ok: false, message: json.message };
    }
  } catch {
    // Simpan lokal saat offline
  }

  const rawLocal = await AsyncStorage.getItem(KEYS.USERS_LOCAL);
  const localUsers: (User & { password?: string })[] = rawLocal ? JSON.parse(rawLocal) : [...SEED_USERS];
  const newUser: User & { password?: string } = {
    user_id: Date.now(),
    nama: payload.nama.trim(),
    email: payload.email.trim(),
    password: payload.password,
    role: payload.role,
    alamat_default: payload.alamat_default,
    latitude: payload.latitude,
    longitude: payload.longitude,
  };
  localUsers.push(newUser);
  await AsyncStorage.setItem(KEYS.USERS_LOCAL, JSON.stringify(localUsers));
  const safeUser: User = {
    user_id: newUser.user_id,
    nama: newUser.nama,
    email: newUser.email,
    role: newUser.role,
    alamat_default: newUser.alamat_default,
    latitude: newUser.latitude,
    longitude: newUser.longitude,
  };
  await AsyncStorage.setItem(KEYS.USER, JSON.stringify(safeUser));
  return { ok: true, user: safeUser };
}

export async function loadSavedSession(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(KEYS.USER);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function loadSavedLocations(): Promise<SavedLocation[]> {
  const raw = await AsyncStorage.getItem(KEYS.SAVED_LOCATIONS);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fallback
    }
  }
  await AsyncStorage.setItem(KEYS.SAVED_LOCATIONS, JSON.stringify(SEED_SAVED_LOCATIONS));
  return SEED_SAVED_LOCATIONS;
}

export async function saveSavedLocations(list: SavedLocation[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.SAVED_LOCATIONS, JSON.stringify(list));
}

export async function loadDeliveryWorkStatus(): Promise<boolean> {
  const raw = await AsyncStorage.getItem(KEYS.DELIVERY_WORK_STATUS);
  return raw === null ? true : raw === 'true';
}

export async function saveDeliveryWorkStatus(isWorking: boolean): Promise<void> {
  await AsyncStorage.setItem(KEYS.DELIVERY_WORK_STATUS, isWorking ? 'true' : 'false');
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.USER);
}

export function enrichRestaurantsWithGis(list: Restaurant[], userCoords: Coordinates): Restaurant[] {
  return list
    .map((r) => {
      const dist = haversineKm(userCoords, { latitude: r.latitude, longitude: r.longitude });
      const minHarga = r.menus.length > 0 ? Math.min(...r.menus.map((m) => m.harga)) : 20000;
      return {
        ...r,
        distance_km: dist,
        est_minutes: estimasiMenitDariJarak(dist),
        min_harga: minHarga,
      };
    })
    .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0));
}

export async function fetchRestaurantsApi(
  userCoords: Coordinates
): Promise<{ data: Restaurant[]; isOffline: boolean }> {
  try {
    const base = await getApiBaseUrl();
    const json = await fetchJsonWithTimeout(
      `${base}?action=restaurants&lat=${userCoords.latitude}&lng=${userCoords.longitude}`,
      {},
      2600
    );
    if (json && json.status === 'success' && Array.isArray(json.data) && json.data.length > 0) {
      await AsyncStorage.setItem(KEYS.RESTAURANTS_CACHE, JSON.stringify(json.data));
      return { data: enrichRestaurantsWithGis(json.data, userCoords), isOffline: false };
    }
  } catch {
    // Fallback cache / seed Bandung
  }

  const cachedRaw = await AsyncStorage.getItem(KEYS.RESTAURANTS_CACHE);
  const baseList: Restaurant[] = cachedRaw ? JSON.parse(cachedRaw) : SEED_RESTAURANTS;
  return { data: enrichRestaurantsWithGis(baseList, userCoords), isOffline: true };
}

export async function fetchOrdersApi(userId?: number): Promise<Order[]> {
  try {
    const base = await getApiBaseUrl();
    const q = userId ? `&user_id=${userId}` : '';
    const json = await fetchJsonWithTimeout(`${base}?action=orders${q}`, {}, 2600);
    if (json && json.status === 'success' && Array.isArray(json.data)) {
      await AsyncStorage.setItem(KEYS.ORDERS_LOCAL, JSON.stringify(json.data));
      return json.data;
    }
  } catch {
    // Mode offline lokal
  }

  const raw = await AsyncStorage.getItem(KEYS.ORDERS_LOCAL);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      // ignore
    }
  }
  await AsyncStorage.setItem(KEYS.ORDERS_LOCAL, JSON.stringify(SEED_ORDERS));
  return SEED_ORDERS;
}

export async function createOrderApi(input: {
  user: User;
  restaurant: Restaurant;
  alamat_pengiriman: string;
  customer_coords: Coordinates;
  jarak_km: number;
  estimasi_menit: number;
  ongkir: number;
  biaya_layanan: number;
  subtotal: number;
  total: number;
  metode_bayar: string;
  items: { food_id: number; nama_makanan: string; jumlah: number; harga: number; catatan?: string }[];
}): Promise<Order> {
  let synced = false;
  let serverOrderId = 0;
  let serverKode = '';

  try {
    const base = await getApiBaseUrl();
    const json = await fetchJsonWithTimeout(`${base}?action=create_order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: input.user.user_id,
        restaurant_id: input.restaurant.restaurant_id,
        alamat_pengiriman: input.alamat_pengiriman,
        customer_lat: input.customer_coords.latitude,
        customer_lng: input.customer_coords.longitude,
        metode_bayar: input.metode_bayar,
        items: input.items,
      }),
    });
    if (json && json.status === 'success') {
      synced = true;
      serverOrderId = Number(json.order_id);
      serverKode = String(json.kode_order);
    }
  } catch {
    // Offline queue: tetap tersimpan rapi di perangkat
  }

  const existing = await fetchOrdersApi();
  const nextId = serverOrderId || Math.max(0, ...existing.map((o) => o.order_id)) + 1;
  const kode = serverKode || `#RW-2026-${String(nextId).padStart(3, '0')}`;
  const courier = SEED_COURIERS[nextId % SEED_COURIERS.length];

  const newOrder: Order = {
    order_id: nextId,
    kode_order: kode,
    user_id: input.user.user_id,
    restaurant_id: input.restaurant.restaurant_id,
    restaurant_nama: input.restaurant.nama,
    restaurant_alamat: input.restaurant.alamat,
    restaurant_lat: input.restaurant.latitude,
    restaurant_lng: input.restaurant.longitude,
    restaurant_foto: input.restaurant.foto_url,
    courier_id: courier.courier_id,
    courier_nama: courier.nama,
    courier_telp: courier.nomor_telepon,
    courier_plat: courier.plat_kendaraan,
    courier_foto: courier.foto_url,
    tanggal: new Date().toISOString(),
    alamat_pengiriman: input.alamat_pengiriman,
    customer_lat: input.customer_coords.latitude,
    customer_lng: input.customer_coords.longitude,
    jarak_km: input.jarak_km,
    estimasi_menit: input.estimasi_menit,
    ongkir: input.ongkir,
    biaya_layanan: input.biaya_layanan,
    subtotal: input.subtotal,
    total: input.total,
    metode_bayar: input.metode_bayar,
    status: 'diterima',
    items: input.items,
    courier_location: {
      latitude: input.restaurant.latitude,
      longitude: input.restaurant.longitude,
    },
    synced_to_server: synced,
  };

  const updated = [newOrder, ...existing.filter((o) => o.order_id !== newOrder.order_id)];
  await AsyncStorage.setItem(KEYS.ORDERS_LOCAL, JSON.stringify(updated));
  return newOrder;
}

// ============================================================================
// FUNGSI KHUSUS ADMIN (CRUD SPASIAL RESTORAN & MENU) DAN KURIR (UPDATE ORDER)
// ============================================================================
async function postApi(action: string, payload: Record<string, unknown>): Promise<any | null> {
  try {
    const base = await getApiBaseUrl();
    return await fetchJsonWithTimeout(
      `${base}?action=${action}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      2600
    );
  } catch {
    return null;
  }
}

export async function saveRestaurantsLocal(list: Restaurant[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.RESTAURANTS_CACHE, JSON.stringify(list));
}

export async function syncRestaurantToServer(rest: Restaurant, isNew: boolean): Promise<number | null> {
  const json = await postApi('save_restaurant', {
    restaurant_id: isNew ? 0 : rest.restaurant_id,
    nama: rest.nama,
    kategori: rest.kategori,
    alamat: rest.alamat,
    rating: rest.rating,
    review_count: rest.review_count,
    latitude: rest.latitude,
    longitude: rest.longitude,
    foto_url: rest.foto_url,
    is_open: rest.is_open,
  });
  return json && json.status === 'success' ? Number(json.restaurant_id) : null;
}

export async function deleteRestaurantOnServer(restaurantId: number): Promise<void> {
  await postApi('delete_restaurant', { restaurant_id: restaurantId });
}

export async function syncFoodToServer(food: FoodMenu, isNew: boolean): Promise<number | null> {
  const json = await postApi('save_food', {
    food_id: isNew ? 0 : food.food_id,
    restaurant_id: food.restaurant_id,
    nama_makanan: food.nama_makanan,
    kategori_menu: food.kategori_menu,
    deskripsi: food.deskripsi,
    harga: food.harga,
    foto: food.foto,
  });
  return json && json.status === 'success' ? Number(json.food_id) : null;
}

export async function deleteFoodOnServer(foodId: number): Promise<void> {
  await postApi('delete_food', { food_id: foodId });
}

/**
 * Update sebagian data pesanan (status / kurir / posisi GPS kurir).
 * Dipakai Admin (proses pesanan) dan Kurir (ambil, update posisi, selesaikan).
 */
export async function updateOrderApi(orderId: number, patch: Partial<Order>): Promise<Order[]> {
  await postApi('update_tracking', {
    order_id: orderId,
    status: patch.status,
    courier_id: patch.courier_id,
    latitude: patch.courier_location?.latitude,
    longitude: patch.courier_location?.longitude,
  });

  const raw = await AsyncStorage.getItem(KEYS.ORDERS_LOCAL);
  const orders: Order[] = raw ? JSON.parse(raw) : [...SEED_ORDERS];
  const updated = orders.map((o) => (o.order_id === orderId ? { ...o, ...patch } : o));
  await AsyncStorage.setItem(KEYS.ORDERS_LOCAL, JSON.stringify(updated));
  return updated;
}

export async function updateOrderTrackingApi(
  orderId: number,
  status: OrderStatus,
  courierCoords: Coordinates
): Promise<Order[]> {
  try {
    const base = await getApiBaseUrl();
    await fetchJsonWithTimeout(`${base}?action=update_tracking`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        order_id: orderId,
        status,
        latitude: courierCoords.latitude,
        longitude: courierCoords.longitude,
      }),
    });
  } catch {
    // Update lokal
  }

  const raw = await AsyncStorage.getItem(KEYS.ORDERS_LOCAL);
  const orders: Order[] = raw ? JSON.parse(raw) : [...SEED_ORDERS];
  const updated = orders.map((o) =>
    o.order_id === orderId ? { ...o, status, courier_location: courierCoords } : o
  );
  await AsyncStorage.setItem(KEYS.ORDERS_LOCAL, JSON.stringify(updated));
  return updated;
}
