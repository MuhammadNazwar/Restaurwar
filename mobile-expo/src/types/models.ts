// 4 Role Baku Restaurwar:
// 1. customer : Membeli makanan/minuman, simpan & pilih titik lokasi di mana saja
// 2. admin    : Menyetujui / menolak pendaftaran Seller partner Restaurwar
// 3. seller   : Mendaftar partner usaha, kelola produk jualan, proses order toko
// 4. delivery : Pengantar makanan/minuman, On/Off bekerja & istirahat, pilih order
export type UserRole = 'customer' | 'admin' | 'seller' | 'delivery';

export type OrderStatus = 'diterima' | 'dimasak' | 'siap' | 'diantar' | 'selesai';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface SavedLocation {
  id: string;
  label: string;
  alamat: string;
  latitude: number;
  longitude: number;
}

export interface User {
  user_id: number;
  nama: string;
  email: string;
  role: UserRole;
  alamat_default: string;
  latitude: number;
  longitude: number;
}

export interface FoodMenu {
  food_id: number;
  restaurant_id: number;
  nama_makanan: string;
  kategori_menu: string;
  deskripsi: string;
  harga: number;
  foto: string;
  is_available?: boolean;
}

export interface Restaurant {
  restaurant_id: number;
  owner_user_id?: number;
  nama: string;
  kategori: string;
  alamat: string;
  rating: number;
  review_count: number;
  latitude: number;
  longitude: number;
  foto_url: string;
  is_open: boolean;
  approval_status: ApprovalStatus;
  rejection_reason?: string;
  menus: FoodMenu[];
  // Dihitung dinamis dari posisi GPS / lokasi tersimpan pengguna
  distance_km?: number;
  est_minutes?: number;
  min_harga?: number;
}

export interface CartItem {
  food: FoodMenu;
  restaurant_id: number;
  restaurant_nama: string;
  jumlah: number;
  catatan?: string;
}

export interface Courier {
  courier_id: number;
  nama: string;
  nomor_telepon: string;
  plat_kendaraan: string;
  foto_url: string;
  status_kurir: 'tersedia' | 'mengantar';
}

export interface OrderItemSummary {
  food_id: number;
  nama_makanan: string;
  jumlah: number;
  harga: number;
  catatan?: string;
}

export interface Order {
  order_id: number;
  kode_order: string;
  user_id: number;
  restaurant_id: number;
  restaurant_nama: string;
  restaurant_alamat: string;
  restaurant_lat: number;
  restaurant_lng: number;
  restaurant_foto: string;
  courier_id: number;
  courier_nama: string;
  courier_telp: string;
  courier_plat: string;
  courier_foto: string;
  tanggal: string;
  alamat_pengiriman: string;
  customer_lat: number;
  customer_lng: number;
  jarak_km: number;
  estimasi_menit: number;
  ongkir: number;
  biaya_layanan: number;
  subtotal: number;
  total: number;
  metode_bayar: string;
  status: OrderStatus;
  items: OrderItemSummary[];
  courier_location: Coordinates;
  synced_to_server?: boolean;
}

export interface RouteResult {
  coords: [number, number][]; // [lat, lng]
  distanceKm: number;
  durationMin: number;
  isLiveOsrm: boolean;
}
