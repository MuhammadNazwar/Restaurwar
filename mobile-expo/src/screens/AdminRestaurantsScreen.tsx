import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { FOOD_CATEGORIES } from '../data/seedBandung';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, FoodMenu, Restaurant } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface AdminRestaurantsScreenProps {
  restaurants: Restaurant[];
  onSaveRestaurant: (rest: Restaurant, isNew: boolean) => Promise<void>;
  onDeleteRestaurant: (restaurantId: number) => Promise<void>;
  onToggleOpen: (restaurantId: number) => Promise<void>;
  onSaveFood: (restaurantId: number, food: FoodMenu, isNew: boolean) => Promise<void>;
  onDeleteFood: (restaurantId: number, foodId: number) => Promise<void>;
}

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
const DEFAULT_REST_IMG =
  'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80';

export const AdminRestaurantsScreen: React.FC<AdminRestaurantsScreenProps> = ({
  restaurants,
  onSaveRestaurant,
  onDeleteRestaurant,
  onToggleOpen,
  onSaveFood,
  onDeleteFood,
}) => {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  // Modal Tambah/Edit Restoran
  const [restModalVisible, setRestModalVisible] = useState(false);
  const [editingRestId, setEditingRestId] = useState<number | null>(null);
  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Sunda');
  const [alamat, setAlamat] = useState('');
  const [coords, setCoords] = useState<Coordinates>({ latitude: -6.9175, longitude: 107.6191 });
  const [fotoUrl, setFotoUrl] = useState(DEFAULT_REST_IMG);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);

  // Modal Kelola Menu
  const [menuRestId, setMenuRestId] = useState<number | null>(null);
  const [foodName, setFoodName] = useState('');
  const [foodPrice, setFoodPrice] = useState('25000');
  const [foodDesc, setFoodDesc] = useState('');

  const activeMenuRest = restaurants.find((r) => r.restaurant_id === menuRestId) || null;

  const filtered = restaurants.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return r.nama.toLowerCase().includes(q) || r.kategori.toLowerCase().includes(q);
  });

  const openCreateModal = () => {
    setEditingRestId(null);
    setNama('');
    setKategori('Sunda');
    setAlamat('Jl. ');
    setCoords({ latitude: -6.9175, longitude: 107.6191 });
    setFotoUrl(DEFAULT_REST_IMG);
    setRestModalVisible(true);
  };

  const openEditModal = (r: Restaurant) => {
    setEditingRestId(r.restaurant_id);
    setNama(r.nama);
    setKategori(r.kategori);
    setAlamat(r.alamat);
    setCoords({ latitude: r.latitude, longitude: r.longitude });
    setFotoUrl(r.foto_url);
    setRestModalVisible(true);
  };

  const handleSubmitRest = async () => {
    if (!nama.trim() || !alamat.trim()) {
      Alert.alert('Validasi', 'Nama restoran dan alamat wajib diisi.');
      return;
    }
    const existing = restaurants.find((r) => r.restaurant_id === editingRestId);
    const payload: Restaurant = {
      restaurant_id: existing ? existing.restaurant_id : Date.now(),
      nama: nama.trim(),
      kategori,
      alamat: alamat.trim(),
      rating: existing ? existing.rating : 4.7,
      review_count: existing ? existing.review_count : 10,
      latitude: coords.latitude,
      longitude: coords.longitude,
      foto_url: fotoUrl.trim() || DEFAULT_REST_IMG,
      is_open: existing ? existing.is_open : true,
      approval_status: existing ? existing.approval_status : 'approved',
      menus: existing ? existing.menus : [],
    };
    await onSaveRestaurant(payload, !existing);
    setRestModalVisible(false);
    Alert.alert('Tersimpan', `Data restoran "${payload.nama}" berhasil disimpan.`);
  };

  const handleAddFood = async () => {
    if (!activeMenuRest) return;
    const priceNum = parseInt(foodPrice.replace(/[^0-9]/g, ''), 10) || 0;
    if (!foodName.trim() || priceNum <= 0) {
      Alert.alert('Validasi', 'Nama menu dan harga (Rp) wajib diisi.');
      return;
    }
    const newFood: FoodMenu = {
      food_id: Date.now(),
      restaurant_id: activeMenuRest.restaurant_id,
      nama_makanan: foodName.trim(),
      kategori_menu: 'Makanan Utama',
      deskripsi: foodDesc.trim() || 'Menu spesial khas restoran Kota Bandung.',
      harga: priceNum,
      foto: DEFAULT_FOOD_IMG,
      is_available: true,
    };
    await onSaveFood(activeMenuRest.restaurant_id, newFood, true);
    setFoodName('');
    setFoodPrice('25000');
    setFoodDesc('');
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: 112 },
        ]}
      >
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandMini}>CRUD SPASIAL GIS</Text>
            <Text style={styles.pageTitle}>Restoran &amp; Menu</Text>
          </View>
          <TouchableOpacity onPress={openCreateModal} style={styles.addBtn}>
            <MaterialIcons name="add" size={18} color={COLORS.onPrimary} />
            <Text style={styles.addBtnText}>Restoran</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={19} color={COLORS.ocean700} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Cari restoran untuk edit atau kelola menu..."
            placeholderTextColor={COLORS.textSecondary}
          />
        </View>

        <View style={{ gap: 12 }}>
          {filtered.map((r) => (
            <View key={r.restaurant_id} style={styles.restCard}>
              <View style={styles.restTop}>
                <Image source={{ uri: r.foto_url }} style={styles.thumb} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={styles.titleLine}>
                    <Text style={styles.restName} numberOfLines={1}>
                      {r.nama}
                    </Text>
                    <TouchableOpacity
                      onPress={() => onToggleOpen(r.restaurant_id)}
                      style={[
                        styles.statusChip,
                        { backgroundColor: r.is_open ? COLORS.emerald100 : COLORS.rose100 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          { color: r.is_open ? COLORS.onSuccess : COLORS.rose500 },
                        ]}
                      >
                        {r.is_open ? 'Buka' : 'Tutup'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.restCat}>
                    {r.kategori} • {r.menus.length} Menu
                  </Text>
                  <Text style={styles.restCoord}>
                    GPS: {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                  </Text>
                </View>
              </View>

              <View style={styles.actionBar}>
                <TouchableOpacity
                  onPress={() => setMenuRestId(r.restaurant_id)}
                  style={styles.actBtnPrimary}
                >
                  <MaterialIcons name="restaurant-menu" size={15} color={COLORS.onPrimary} />
                  <Text style={styles.actBtnPrimaryText}>Menu ({r.menus.length})</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => openEditModal(r)} style={styles.actBtnSoft}>
                  <MaterialIcons name="edit-location-alt" size={15} color={COLORS.ocean900} />
                  <Text style={styles.actBtnSoftText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert('Hapus Restoran', `Hapus "${r.nama}" beserta seluruh menunya?`, [
                      { text: 'Batal', style: 'cancel' },
                      {
                        text: 'Hapus',
                        style: 'destructive',
                        onPress: () => onDeleteRestaurant(r.restaurant_id),
                      },
                    ])
                  }
                  style={styles.actBtnDanger}
                >
                  <MaterialIcons name="delete-outline" size={16} color={COLORS.rose500} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Modal Tambah / Edit Restoran */}
      <Modal
        visible={restModalVisible}
        animationType="slide"
        onRequestClose={() => setRestModalVisible(false)}
      >
        <View style={styles.modalRoot}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 10, 20) }]}>
            <Text style={styles.modalTitle}>
              {editingRestId ? 'Edit Restoran Spasial' : 'Tambah Restoran Baru'}
            </Text>
            <TouchableOpacity onPress={() => setRestModalVisible(false)}>
              <MaterialIcons name="close" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Nama Restoran</Text>
              <TextInput
                style={styles.input}
                value={nama}
                onChangeText={setNama}
                placeholder="Contoh: Warung Sunda Dago"
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Kategori Kuliner</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {FOOD_CATEGORIES.filter((c) => c !== 'Semua').map((cat) => {
                  const active = kategori === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setKategori(cat)}
                      style={[styles.catPill, active && styles.catPillActive]}
                    >
                      <Text style={[styles.catPillText, active && { color: COLORS.onPrimary }]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Alamat Lengkap (Kota Bandung)</Text>
              <TextInput
                style={styles.input}
                value={alamat}
                onChangeText={setAlamat}
                placeholder="Jl. Merdeka No. 10, Kota Bandung"
              />
            </View>

            <View style={styles.coordBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.coordTitle}>Koordinat Geografis (WGS 84)</Text>
                <Text style={styles.coordVal}>
                  Lat: {coords.latitude.toFixed(6)} | Lng: {coords.longitude.toFixed(6)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setMapPickerVisible(true)}
                style={styles.pickMapBtn}
              >
                <MaterialIcons name="add-location-alt" size={16} color={COLORS.onPrimary} />
                <Text style={styles.pickMapBtnText}>Pilih Peta</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={handleSubmitRest} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Simpan Data Restoran</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Picker Koordinat di Peta Bandung */}
      <Modal
        visible={mapPickerVisible}
        animationType="slide"
        onRequestClose={() => setMapPickerVisible(false)}
      >
        <View style={styles.modalRoot}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 10, 20) }]}>
            <Text style={styles.modalTitle}>Ketuk Peta untuk Titik Restoran</Text>
            <TouchableOpacity onPress={() => setMapPickerVisible(false)}>
              <MaterialIcons name="close" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1 }}>
            <LeafletGisMap
              mode="picker"
              userCoords={coords}
              interactive
              onPickLocation={(c) => setCoords(c)}
            />
          </View>
          <View style={[styles.pickerFooter, { paddingBottom: Math.max(insets.bottom + 14, 20) }]}>
            <Text style={styles.coordVal}>
              {coords.latitude.toFixed(6)}, {coords.longitude.toFixed(6)}
            </Text>
            <TouchableOpacity onPress={() => setMapPickerVisible(false)} style={styles.saveBtn}>
              <Text style={styles.saveBtnText}>Gunakan Koordinat Ini</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Kelola Menu Makanan */}
      <Modal
        visible={!!activeMenuRest}
        animationType="slide"
        onRequestClose={() => setMenuRestId(null)}
      >
        <View style={styles.modalRoot}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 10, 20) }]}>
            <Text style={styles.modalTitle} numberOfLines={1}>
              Menu: {activeMenuRest?.nama}
            </Text>
            <TouchableOpacity onPress={() => setMenuRestId(null)}>
              <MaterialIcons name="close" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            {/* Form Tambah Menu Cepat */}
            <View style={styles.addFoodBox}>
              <Text style={styles.label}>Tambah Menu Baru</Text>
              <TextInput
                style={styles.input}
                value={foodName}
                onChangeText={setFoodName}
                placeholder="Nama makanan / minuman"
              />
              <TextInput
                style={styles.input}
                value={foodPrice}
                onChangeText={setFoodPrice}
                placeholder="Harga (contoh: 25000)"
                keyboardType="numeric"
              />
              <TextInput
                style={styles.input}
                value={foodDesc}
                onChangeText={setFoodDesc}
                placeholder="Deskripsi singkat menu"
              />
              <TouchableOpacity onPress={handleAddFood} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>+ Tambahkan Menu</Text>
              </TouchableOpacity>
            </View>

            {/* Daftar Menu Saat Ini */}
            <Text style={styles.label}>
              Daftar Menu ({activeMenuRest?.menus.length ?? 0})
            </Text>
            {(activeMenuRest?.menus || []).map((m) => (
              <View key={m.food_id} style={styles.foodRow}>
                <Image source={{ uri: m.foto }} style={styles.foodThumb} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.foodName}>{m.nama_makanan}</Text>
                  <Text style={styles.foodPrice}>{formatRupiah(m.harga)}</Text>
                </View>
                <TouchableOpacity
                  onPress={() =>
                    activeMenuRest && onDeleteFood(activeMenuRest.restaurant_id, m.food_id)
                  }
                  style={styles.actBtnDanger}
                >
                  <MaterialIcons name="delete-outline" size={17} color={COLORS.rose500} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    ...SHADOWS.sm,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  restCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    gap: 10,
    ...SHADOWS.sm,
  },
  restTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 58, height: 58, borderRadius: RADIUS.md },
  titleLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  restName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  statusChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  statusChipText: { fontSize: 10, fontWeight: '800' },
  restCat: { fontSize: 12, fontWeight: '600', color: COLORS.sky500 },
  restCoord: { fontSize: 11, color: COLORS.textSecondary },
  actionBar: { flexDirection: 'row', gap: 8 },
  actBtnPrimary: {
    flex: 1.3,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  actBtnPrimaryText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
  actBtnSoft: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actBtnSoftText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  actBtnDanger: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRoot: { flex: 1, backgroundColor: COLORS.surface },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  modalBody: { padding: SPACING.lg, gap: 14, paddingBottom: 40 },
  label: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catPillActive: { backgroundColor: COLORS.ocean900, borderColor: COLORS.ocean900 },
  catPillText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  coordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.sky100,
    borderRadius: RADIUS.lg,
    padding: 12,
  },
  coordTitle: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  coordVal: { fontSize: 11, fontWeight: '600', color: COLORS.ocean700, textAlign: 'center' },
  pickMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  pickMapBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
  saveBtn: {
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  pickerFooter: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.lg,
    gap: 10,
  },
  addFoodBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  foodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
  },
  foodThumb: { width: 48, height: 48, borderRadius: RADIUS.sm },
  foodName: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  foodPrice: { fontSize: 12, fontWeight: '800', color: COLORS.sky500 },
});
