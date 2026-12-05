import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { LocationPickerModal } from '../components/LocationPickerModal';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { CartItem, Coordinates, Restaurant, SavedLocation } from '../types/models';
import {
  estimasiMenitDariJarak,
  formatRupiah,
  haversineKm,
  hitungOngkirGis,
} from '../utils/gis';

interface CartCheckoutScreenProps {
  cart: CartItem[];
  restaurants: Restaurant[];
  deliveryAddress: string;
  deliveryCoords: Coordinates;
  savedLocations: SavedLocation[];
  onRefreshGps: () => void;
  onSelectSavedLocation: (loc: SavedLocation) => void;
  onSaveNewLocation: (loc: SavedLocation) => void;
  onDeleteSavedLocation: (id: string) => void;
  onUpdateCartQty: (foodId: number, delta: number) => void;
  onExploreRestaurants: () => void;
  onConfirmCheckout: (params: {
    restaurant: Restaurant;
    jarakKm: number;
    estimasiMenit: number;
    ongkir: number;
    biayaLayanan: number;
    subtotal: number;
    total: number;
    metodeBayar: string;
  }) => Promise<void>;
}

const PAYMENT_TILES: { label: string; short: string; icon: keyof typeof MaterialIcons.glyphMap }[] = [
  { label: 'Tunai / COD', short: 'COD', icon: 'payments' },
  { label: 'QRIS (Simulasi)', short: 'QRIS', icon: 'qr-code-2' },
  { label: 'Transfer Bank (Simulasi)', short: 'Transfer', icon: 'account-balance' },
];

export const CartCheckoutScreen: React.FC<CartCheckoutScreenProps> = ({
  cart,
  restaurants,
  deliveryAddress,
  deliveryCoords,
  savedLocations,
  onRefreshGps,
  onSelectSavedLocation,
  onSaveNewLocation,
  onDeleteSavedLocation,
  onUpdateCartQty,
  onExploreRestaurants,
  onConfirmCheckout,
}) => {
  const insets = useSafeAreaInsets();
  const [paymentMethod, setPaymentMethod] = useState('Tunai / COD');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const activeRestaurant = useMemo(() => {
    if (cart.length === 0) return null;
    return restaurants.find((r) => r.restaurant_id === cart[0].restaurant_id) || restaurants[0];
  }, [cart, restaurants]);

  const jarakKm = useMemo(() => {
    if (!activeRestaurant) return 0;
    return haversineKm(deliveryCoords, {
      latitude: activeRestaurant.latitude,
      longitude: activeRestaurant.longitude,
    });
  }, [activeRestaurant, deliveryCoords]);

  const estimasiMenit = estimasiMenitDariJarak(jarakKm);
  const subtotal = cart.reduce((acc, item) => acc + item.food.harga * item.jumlah, 0);
  const ongkir = hitungOngkirGis(jarakKm, subtotal);
  const biayaLayanan = cart.length > 0 ? 2000 : 0;
  const total = subtotal + ongkir + biayaLayanan;

  const handleOrderPress = async () => {
    if (!activeRestaurant || cart.length === 0) return;
    setSubmitting(true);
    await onConfirmCheckout({
      restaurant: activeRestaurant,
      jarakKm,
      estimasiMenit,
      ongkir,
      biayaLayanan,
      subtotal,
      total,
      metodeBayar: paymentMethod,
    });
    setSubmitting(false);
  };

  if (cart.length === 0) {
    return (
      <View style={styles.root}>
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 12, 24) }]}>
          <Text style={styles.brandMini}>CHECKOUT GIS</Text>
          <Text style={styles.pageTitle}>Troli Pesanan</Text>
        </View>
        <View style={styles.emptyWrap}>
          <View style={styles.emptyCircle}>
            <MaterialIcons name="shopping-bag" size={40} color={COLORS.sky500} />
          </View>
          <Text style={styles.emptyTitle}>Troli Masih Kosong</Text>
          <Text style={styles.emptySub}>
            Jelajahi 10 restoran di Kota Bandung dan tambahkan menu pilihanmu.
          </Text>
          <TouchableOpacity onPress={onExploreRestaurants} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Cari Makanan Terdekat</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: 112,
          },
        ]}
      >
        <View>
          <Text style={styles.brandMini}>CHECKOUT GIS</Text>
          <Text style={styles.pageTitle}>Troli &amp; Pengantaran</Text>
        </View>

        {/* 1. Bento Delivery Map Card */}
        <View style={styles.card}>
          <View style={styles.mapPreviewWrap}>
            <LeafletGisMap mode="picker" userCoords={deliveryCoords} interactive={false} />
            <TouchableOpacity
              onPress={() => setPickerVisible(true)}
              style={styles.mapEditPill}
            >
              <MaterialIcons name="edit-location-alt" size={14} color={COLORS.onPrimary} />
              <Text style={styles.mapEditPillText}>Pilih / Simpan Titik</Text>
            </TouchableOpacity>
            <View style={styles.mapDistPill}>
              <Text style={styles.mapDistText}>{jarakKm.toFixed(2)} km • ~{estimasiMenit} mnt</Text>
            </View>
          </View>
          <View style={{ gap: 2 }}>
            <Text style={styles.addrHeading}>Alamat Pengantaran</Text>
            <Text style={styles.addrText}>{deliveryAddress}</Text>
          </View>
        </View>

        {/* 2. Order Items */}
        <View style={styles.card}>
          <View style={styles.restHeadRow}>
            <MaterialIcons name="storefront" size={18} color={COLORS.ocean900} />
            <Text style={styles.restHeadName} numberOfLines={1}>
              {activeRestaurant?.nama}
            </Text>
          </View>

          {cart.map((item) => (
            <View key={item.food.food_id} style={styles.itemRow}>
              <Image source={{ uri: item.food.foto }} style={styles.itemImg} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {item.food.nama_makanan}
                </Text>
                <Text style={styles.itemPrice}>{formatRupiah(item.food.harga)}</Text>
                {!!item.catatan && (
                  <Text style={styles.itemNote} numberOfLines={1}>
                    “{item.catatan}”
                  </Text>
                )}
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  onPress={() => onUpdateCartQty(item.food.food_id, -1)}
                  style={styles.stepMinus}
                >
                  <Text style={styles.stepMinusTxt}>−</Text>
                </TouchableOpacity>
                <Text style={styles.stepQty}>{item.jumlah}</Text>
                <TouchableOpacity
                  onPress={() => onUpdateCartQty(item.food.food_id, 1)}
                  style={styles.stepPlus}
                >
                  <Text style={styles.stepPlusTxt}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        {/* 3. Signature 3-Column Payment Tiles */}
        <View style={{ gap: 8 }}>
          <Text style={styles.miniHeading}>METODE PEMBAYARAN (SIMULASI)</Text>
          <View style={styles.payGrid}>
            {PAYMENT_TILES.map((pm) => {
              const active = paymentMethod === pm.label;
              return (
                <TouchableOpacity
                  key={pm.label}
                  activeOpacity={0.85}
                  onPress={() => setPaymentMethod(pm.label)}
                  style={[styles.payTile, active && styles.payTileActive]}
                >
                  <MaterialIcons
                    name={pm.icon}
                    size={22}
                    color={active ? COLORS.onPrimary : COLORS.ocean900}
                  />
                  <Text style={[styles.payTileText, active && styles.payTileTextActive]}>
                    {pm.short}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* 4. Digital Receipt Card */}
        <View style={styles.receiptCard}>
          <View style={styles.receiptRow}>
            <Text style={styles.receiptLbl}>Subtotal Menu</Text>
            <Text style={styles.receiptVal}>{formatRupiah(subtotal)}</Text>
          </View>
          <View style={styles.receiptRow}>
            <Text style={styles.receiptLbl}>Ongkir GIS ({jarakKm.toFixed(2)} km)</Text>
            <Text style={[styles.receiptVal, ongkir === 0 && { color: COLORS.emerald500 }]}>
              {ongkir === 0 ? 'GRATIS' : formatRupiah(ongkir)}
            </Text>
          </View>
          <View style={styles.receiptRow}>
            <Text style={styles.receiptLbl}>Biaya Layanan</Text>
            <Text style={styles.receiptVal}>{formatRupiah(biayaLayanan)}</Text>
          </View>

          <View style={styles.dashedLine} />

          <View style={styles.receiptRow}>
            <Text style={styles.totalLbl}>Total Bayar</Text>
            <Text style={styles.totalVal}>{formatRupiah(total)}</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleOrderPress}
            disabled={submitting}
            style={styles.orderBtn}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <>
                <Text style={styles.orderBtnText}>Konfirmasi Pesanan</Text>
                <View style={styles.orderBtnPrice}>
                  <Text style={styles.orderBtnPriceText}>{formatRupiah(total)}</Text>
                </View>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modal Pilih & Simpan Titik Pengantaran di Mana Saja */}
      <LocationPickerModal
        visible={pickerVisible}
        currentCoords={deliveryCoords}
        savedLocations={savedLocations}
        onClose={() => setPickerVisible(false)}
        onRefreshGps={onRefreshGps}
        onSelectLocation={onSelectSavedLocation}
        onSaveNewLocation={onSaveNewLocation}
        onDeleteLocation={onDeleteSavedLocation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  topBar: { paddingHorizontal: SPACING.lg, paddingBottom: 10 },
  brandMini: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.sky500,
    letterSpacing: 1,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
    ...SHADOWS.sm,
  },
  mapPreviewWrap: {
    height: 120,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  mapEditPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  mapEditPillText: { fontSize: 11, fontWeight: '700', color: COLORS.onPrimary },
  mapDistPill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  mapDistText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  addrHeading: { fontSize: 11, fontWeight: '700', color: COLORS.sky500 },
  addrText: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '600', lineHeight: 18 },
  restHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  restHeadName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemImg: { width: 52, height: 52, borderRadius: RADIUS.md },
  itemName: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  itemPrice: { fontSize: 12, fontWeight: '800', color: COLORS.ocean700 },
  itemNote: { fontSize: 11, color: COLORS.textSecondary, fontStyle: 'italic' },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.full,
    padding: 3,
  },
  stepMinus: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinusTxt: { fontSize: 14, fontWeight: '800', color: COLORS.ocean900 },
  stepQty: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary, minWidth: 14, textAlign: 'center' },
  stepPlus: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPlusTxt: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  miniHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.7,
  },
  payGrid: { flexDirection: 'row', gap: 10 },
  payTile: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 6,
    ...SHADOWS.sm,
  },
  payTileActive: {
    backgroundColor: COLORS.ocean900,
    borderColor: COLORS.ocean900,
  },
  payTileText: { fontSize: 12, fontWeight: '800', color: COLORS.textPrimary },
  payTileTextActive: { color: COLORS.onPrimary },
  receiptCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
    ...SHADOWS.sm,
  },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  receiptLbl: { fontSize: 13, color: COLORS.textSecondary },
  receiptVal: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  dashedLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderBottomColor: COLORS.outline,
    marginVertical: 4,
  },
  totalLbl: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  totalVal: { fontSize: 19, fontWeight: '800', color: COLORS.ocean900 },
  orderBtn: {
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 8,
    marginTop: 6,
    ...SHADOWS.md,
  },
  orderBtnText: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  orderBtnPrice: {
    backgroundColor: COLORS.sky500,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
  },
  orderBtnPriceText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingBottom: 100,
    gap: 12,
  },
  emptyCircle: {
    width: 82,
    height: 82,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  emptyBtn: {
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  pickerRoot: { flex: 1, backgroundColor: COLORS.surface },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 12,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  pickerFooter: {
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.lg,
    gap: 10,
  },
  pickerCoords: { fontSize: 12, fontWeight: '700', color: COLORS.ocean900, textAlign: 'center' },
});
