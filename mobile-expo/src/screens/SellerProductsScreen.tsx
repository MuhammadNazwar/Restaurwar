import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { FoodMenu, Restaurant, User } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface SellerProductsScreenProps {
  user: User;
  restaurants: Restaurant[];
  onSaveFood: (restaurantId: number, food: FoodMenu, isNew: boolean) => Promise<void>;
  onDeleteFood: (restaurantId: number, foodId: number) => Promise<void>;
}

const DEFAULT_FOOD_IMG =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';

export const SellerProductsScreen: React.FC<SellerProductsScreenProps> = ({
  user,
  restaurants,
  onSaveFood,
  onDeleteFood,
}) => {
  const insets = useSafeAreaInsets();
  const myStores = useMemo(
    () => restaurants.filter((r) => !r.owner_user_id || r.owner_user_id === user.user_id),
    [restaurants, user.user_id]
  );

  const [selectedStoreId, setSelectedStoreId] = useState<number>(
    myStores[0]?.restaurant_id ?? restaurants[0]?.restaurant_id ?? 1
  );
  const activeStore = myStores.find((s) => s.restaurant_id === selectedStoreId) || myStores[0] || null;

  const [namaProduk, setNamaProduk] = useState('');
  const [kategoriMenu, setKategoriMenu] = useState('Makanan Utama');
  const [harga, setHarga] = useState('25000');
  const [deskripsi, setDeskripsi] = useState('');

  const handleAddProduct = async () => {
    if (!activeStore) return;
    const priceNum = parseInt(harga.replace(/[^0-9]/g, ''), 10) || 0;
    if (!namaProduk.trim() || priceNum <= 0) {
      Alert.alert('Validasi', 'Nama produk dan harga (Rp) wajib diisi.');
      return;
    }

    const newFood: FoodMenu = {
      food_id: Date.now(),
      restaurant_id: activeStore.restaurant_id,
      nama_makanan: namaProduk.trim(),
      kategori_menu: kategoriMenu,
      deskripsi: deskripsi.trim() || 'Produk kuliner segar siap diantar dari Kota Bandung.',
      harga: priceNum,
      foto: DEFAULT_FOOD_IMG,
      is_available: true,
    };

    await onSaveFood(activeStore.restaurant_id, newFood, true);
    setNamaProduk('');
    setHarga('25000');
    setDeskripsi('');
    Alert.alert('Produk Ditambahkan', `"${newFood.nama_makanan}" berhasil ditambahkan ke etalase.`);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: 112 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <Text style={styles.brandMini}>ETALASE PRODUK SELLER</Text>
          <Text style={styles.pageTitle}>Produk yang Dijual</Text>
        </View>

        {/* Pilih Usaha Seller */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {myStores.map((st) => {
            const active = st.restaurant_id === activeStore?.restaurant_id;
            return (
              <TouchableOpacity
                key={st.restaurant_id}
                onPress={() => setSelectedStoreId(st.restaurant_id)}
                style={[styles.storeChip, active && styles.storeChipActive]}
              >
                <Text style={[styles.storeChipText, active && styles.storeChipTextActive]}>
                  {st.nama}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {activeStore && activeStore.approval_status === 'pending' && (
          <View style={styles.pendingBanner}>
            <MaterialIcons name="hourglass-top" size={18} color="#92400E" />
            <Text style={styles.pendingText}>
              Usaha ini masih menunggu persetujuan Admin. Anda dapat menyiapkan produk terlebih dahulu.
            </Text>
          </View>
        )}

        {/* Form Tambah Produk */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tambah Produk Baru</Text>
          <TextInput
            style={styles.input}
            value={namaProduk}
            onChangeText={setNamaProduk}
            placeholder="Nama makanan atau minuman"
            placeholderTextColor={COLORS.textSecondary}
          />
          <View style={styles.row2}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={kategoriMenu}
              onChangeText={setKategoriMenu}
              placeholder="Makanan / Minuman"
              placeholderTextColor={COLORS.textSecondary}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={harga}
              onChangeText={setHarga}
              placeholder="Harga (Rp)"
              keyboardType="numeric"
              placeholderTextColor={COLORS.textSecondary}
            />
          </View>
          <TextInput
            style={styles.input}
            value={deskripsi}
            onChangeText={setDeskripsi}
            placeholder="Deskripsi singkat produk..."
            placeholderTextColor={COLORS.textSecondary}
          />
          <TouchableOpacity onPress={handleAddProduct} style={styles.addBtn}>
            <MaterialIcons name="add-circle-outline" size={17} color={COLORS.onPrimary} />
            <Text style={styles.addBtnText}>Simpan Produk ke Etalase</Text>
          </TouchableOpacity>
        </View>

        {/* Daftar Produk Saat Ini */}
        <View style={{ gap: 10 }}>
          <Text style={styles.cardTitle}>
            Daftar Produk ({activeStore?.menus.length ?? 0})
          </Text>
          {(activeStore?.menus || []).map((food) => (
            <View key={food.food_id} style={styles.foodCard}>
              <Image source={{ uri: food.foto }} style={styles.foodImg} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.foodCat}>{food.kategori_menu}</Text>
                <Text style={styles.foodName}>{food.nama_makanan}</Text>
                <Text style={styles.foodPrice}>{formatRupiah(food.harga)}</Text>
              </View>
              <TouchableOpacity
                onPress={() =>
                  activeStore &&
                  Alert.alert('Hapus Produk', `Hapus "${food.nama_makanan}"?`, [
                    { text: 'Batal', style: 'cancel' },
                    {
                      text: 'Hapus',
                      style: 'destructive',
                      onPress: () => onDeleteFood(activeStore.restaurant_id, food.food_id),
                    },
                  ])
                }
                style={styles.delBtn}
              >
                <MaterialIcons name="delete-outline" size={18} color={COLORS.rose500} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 14 },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  storeChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  storeChipActive: { backgroundColor: COLORS.ocean900, borderColor: COLORS.ocean900 },
  storeChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  storeChipTextActive: { color: COLORS.onPrimary },
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.amber100,
    padding: 12,
    borderRadius: RADIUS.lg,
  },
  pendingText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#92400E' },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  row2: { flexDirection: 'row', gap: 8 },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  addBtn: {
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  foodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
    ...SHADOWS.sm,
  },
  foodImg: { width: 58, height: 58, borderRadius: RADIUS.md },
  foodCat: { fontSize: 10, fontWeight: '700', color: COLORS.sky500 },
  foodName: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  foodPrice: { fontSize: 13, fontWeight: '800', color: COLORS.ocean900 },
  delBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
