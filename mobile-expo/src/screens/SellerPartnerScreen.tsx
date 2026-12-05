import React, { useMemo, useState } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { FOOD_CATEGORIES } from '../data/seedBandung';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { ApprovalStatus, Coordinates, Restaurant, User } from '../types/models';

interface SellerPartnerScreenProps {
  user: User;
  restaurants: Restaurant[];
  onRegisterPartnerStore: (rest: Restaurant) => Promise<void>;
  onToggleOpen: (restaurantId: number) => Promise<void>;
  onGoToProducts: () => void;
}

const DEFAULT_STORE_IMG =
  'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80';

const STATUS_INFO: Record<ApprovalStatus, { bg: string; fg: string; label: string }> = {
  pending: { bg: COLORS.amber100, fg: '#92400E', label: 'Menunggu Persetujuan Admin' },
  approved: { bg: COLORS.emerald100, fg: COLORS.onSuccess, label: 'Disetujui (Aktif)' },
  rejected: { bg: COLORS.rose100, fg: COLORS.rose500, label: 'Ditolak Admin' },
};

export const SellerPartnerScreen: React.FC<SellerPartnerScreenProps> = ({
  user,
  restaurants,
  onRegisterPartnerStore,
  onToggleOpen,
  onGoToProducts,
}) => {
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const [mapPickerVisible, setMapPickerVisible] = useState(false);

  const [nama, setNama] = useState('');
  const [kategori, setKategori] = useState('Sunda');
  const [alamat, setAlamat] = useState('');
  const [coords, setCoords] = useState<Coordinates>({
    latitude: -6.9175,
    longitude: 107.6191,
  });

  const myStores = useMemo(
    () => restaurants.filter((r) => !r.owner_user_id || r.owner_user_id === user.user_id),
    [restaurants, user.user_id]
  );

  const approvedCount = myStores.filter((r) => r.approval_status === 'approved').length;
  const pendingCount = myStores.filter((r) => r.approval_status === 'pending').length;

  const handleSubmitRegistration = async () => {
    if (!nama.trim() || !alamat.trim()) {
      Alert.alert('Form Belum Lengkap', 'Isi nama usaha dan alamat lengkap lokasi Anda.');
      return;
    }

    const newStore: Restaurant = {
      restaurant_id: Date.now(),
      owner_user_id: user.user_id,
      nama: nama.trim(),
      kategori,
      alamat: alamat.trim(),
      rating: 4.8,
      review_count: 1,
      latitude: coords.latitude,
      longitude: coords.longitude,
      foto_url: DEFAULT_STORE_IMG,
      is_open: true,
      approval_status: 'pending',
      menus: [],
    };

    await onRegisterPartnerStore(newStore);
    setModalVisible(false);
    setNama('');
    setAlamat('');
    Alert.alert(
      'Pendaftaran Terkirim!',
      `Pengajuan partner "${newStore.nama}" sedang menunggu persetujuan Admin Restaurwar.`
    );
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
            <Text style={styles.brandMini}>PARTNER RESTAURWAR</Text>
            <Text style={styles.pageTitle}>Usaha &amp; Kemitraan</Text>
          </View>
          <TouchableOpacity onPress={() => setModalVisible(true)} style={styles.addBtn}>
            <MaterialIcons name="add-business" size={17} color={COLORS.onPrimary} />
            <Text style={styles.addBtnText}>Daftar Usaha</Text>
          </TouchableOpacity>
        </View>

        {/* Bento Banner Seller Partner */}
        <LinearGradient
          colors={[COLORS.ocean900, '#0D527F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroBanner}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.heroTag}>PROGRAM PARTNER RESTAURWAR</Text>
            <Text style={styles.heroTitle}>Jual Produk Kuliner Anda</Text>
            <Text style={styles.heroSub}>
              {approvedCount} usaha aktif disetujui • {pendingCount} menunggu persetujuan Admin
            </Text>
          </View>
          <TouchableOpacity onPress={onGoToProducts} style={styles.heroBtn}>
            <Text style={styles.heroBtnText}>Produk →</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Daftar Usaha Milik Seller */}
        <View style={{ gap: 12 }}>
          <Text style={styles.sectionTitle}>Daftar Usaha Terdaftar ({myStores.length})</Text>
          {myStores.map((store) => {
            const st = STATUS_INFO[store.approval_status] || STATUS_INFO.approved;
            return (
              <View key={store.restaurant_id} style={styles.storeCard}>
                <View style={styles.storeTop}>
                  <Image source={{ uri: store.foto_url }} style={styles.storeImg} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={[styles.statusBadge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: st.fg }]}>{st.label}</Text>
                    </View>
                    <Text style={styles.storeName}>{store.nama}</Text>
                    <Text style={styles.storeCat}>
                      {store.kategori} • {store.menus.length} Produk
                    </Text>
                  </View>
                </View>

                <Text style={styles.storeAddr}>{store.alamat}</Text>
                <Text style={styles.storeCoord}>
                  Titik Peta: {store.latitude.toFixed(5)}, {store.longitude.toFixed(5)}
                </Text>

                {store.approval_status === 'approved' && (
                  <View style={styles.storeActions}>
                    <TouchableOpacity
                      onPress={() => onToggleOpen(store.restaurant_id)}
                      style={[
                        styles.toggleOpenBtn,
                        { backgroundColor: store.is_open ? COLORS.emerald100 : COLORS.rose100 },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: store.is_open ? COLORS.onSuccess : COLORS.rose500,
                        }}
                      >
                        {store.is_open ? 'Status: Buka (Ketuk Tutup)' : 'Status: Tutup (Ketuk Buka)'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={onGoToProducts} style={styles.manageProdBtn}>
                      <Text style={styles.manageProdText}>Kelola Produk</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Modal Daftarkan Usaha Sebagai Partner Restaurwar */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalRoot}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 10, 20) }]}>
            <Text style={styles.modalTitle}>Daftar Partner Usaha Restaurwar</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <MaterialIcons name="close" size={22} color={COLORS.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Nama Usaha / Restoran</Text>
              <TextInput
                style={styles.input}
                value={nama}
                onChangeText={setNama}
                placeholder="Contoh: Kedai Ayam Bakar Dago"
              />
            </View>

            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Kategori Produk</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}
              >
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
              <Text style={styles.label}>Alamat Lokasi Usaha</Text>
              <TextInput
                style={styles.input}
                value={alamat}
                onChangeText={setAlamat}
                placeholder="Jl. Ir. H. Juanda No. 120, Kota Bandung"
              />
            </View>

            <View style={styles.coordBox}>
              <View style={{ flex: 1 }}>
                <Text style={styles.coordTitle}>Titik Lokasi Usaha di Peta</Text>
                <Text style={styles.coordVal}>
                  {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setMapPickerVisible(true)}
                style={styles.pickBtn}
              >
                <MaterialIcons name="add-location-alt" size={16} color={COLORS.onPrimary} />
                <Text style={styles.pickBtnText}>Pilih di Peta</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity onPress={handleSubmitRegistration} style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>Ajukan Kemitraan ke Admin</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      {/* Modal Picker Koordinat Peta */}
      <Modal
        visible={mapPickerVisible}
        animationType="slide"
        onRequestClose={() => setMapPickerVisible(false)}
      >
        <View style={styles.modalRoot}>
          <View style={[styles.modalHeader, { paddingTop: Math.max(insets.top + 10, 20) }]}>
            <Text style={styles.modalTitle}>Ketuk Peta Lokasi Usaha Anda</Text>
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
            <TouchableOpacity onPress={() => setMapPickerVisible(false)} style={styles.submitBtn}>
              <Text style={styles.submitBtnText}>Gunakan Titik Lokasi Ini</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  addBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  heroBanner: {
    borderRadius: RADIUS.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.md,
  },
  heroTag: { fontSize: 10, fontWeight: '800', color: COLORS.sky400, letterSpacing: 0.8 },
  heroTitle: { fontSize: 18, fontWeight: '800', color: COLORS.onPrimary },
  heroSub: { fontSize: 11, color: COLORS.sky100 },
  heroBtn: {
    backgroundColor: COLORS.sky500,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  heroBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  storeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  storeTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  storeImg: { width: 62, height: 62, borderRadius: RADIUS.md },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: RADIUS.full },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  storeName: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  storeCat: { fontSize: 12, fontWeight: '600', color: COLORS.sky500 },
  storeAddr: { fontSize: 12, color: COLORS.textSecondary },
  storeCoord: { fontSize: 11, fontWeight: '700', color: COLORS.ocean700 },
  storeActions: { flexDirection: 'row', gap: 8 },
  toggleOpenBtn: {
    flex: 1.3,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  manageProdBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
  },
  manageProdText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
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
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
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
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  pickBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
  submitBtn: {
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  pickerFooter: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.lg,
    gap: 10,
  },
});
