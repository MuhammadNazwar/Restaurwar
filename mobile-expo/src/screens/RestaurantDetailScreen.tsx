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
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { CartItem, FoodMenu, Restaurant } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface RestaurantDetailScreenProps {
  restaurant: Restaurant;
  cart: CartItem[];
  onBack: () => void;
  onOpenOnMap: () => void;
  onAddToCart: (food: FoodMenu, restaurant: Restaurant, catatan?: string) => void;
  onUpdateCartQty: (foodId: number, delta: number) => void;
  onGoToCart: () => void;
}

export const RestaurantDetailScreen: React.FC<RestaurantDetailScreenProps> = ({
  restaurant,
  cart,
  onBack,
  onOpenOnMap,
  onAddToCart,
  onUpdateCartQty,
  onGoToCart,
}) => {
  const insets = useSafeAreaInsets();
  const [modalFood, setModalFood] = useState<FoodMenu | null>(null);
  const [noteInput, setNoteInput] = useState('');

  const getQtyInCart = (foodId: number) =>
    cart.find((c) => c.food.food_id === foodId)?.jumlah ?? 0;

  const totalItems = cart.reduce((acc, c) => acc + c.jumlah, 0);
  const totalPrice = cart.reduce((acc, c) => acc + c.food.harga * c.jumlah, 0);

  return (
    <View style={styles.root}>
      {/* Light Editorial Top App Bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 8, 18) }]}>
        <TouchableOpacity onPress={onBack} style={styles.roundBtn}>
          <MaterialIcons name="arrow-back" size={20} color={COLORS.ocean900} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle} numberOfLines={1}>
          {restaurant.kategori} • Bandung
        </Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={onOpenOnMap} style={styles.roundBtn}>
            <MaterialIcons name="map" size={19} color={COLORS.ocean900} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              Alert.alert(
                restaurant.nama,
                `${restaurant.alamat}\nKoordinat: ${restaurant.latitude.toFixed(5)}, ${restaurant.longitude.toFixed(5)}`
              )
            }
            style={styles.roundBtn}
          >
            <MaterialIcons name="share" size={19} color={COLORS.ocean900} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: totalItems > 0 ? 110 : 32 },
        ]}
      >
        {/* Signature Inset Rounded Photo Frame */}
        <View style={styles.insetPhotoWrap}>
          <Image source={{ uri: restaurant.foto_url }} style={styles.insetPhoto} />
          <View style={styles.photoOpenBadge}>
            <View style={styles.greenDot} />
            <Text style={styles.photoOpenText}>
              {restaurant.is_open ? 'Buka Sekarang' : 'Tutup'}
            </Text>
          </View>
        </View>

        {/* Restaurant Title & Bento 3-Stat Strip */}
        <View style={{ gap: 8 }}>
          <Text style={styles.restName}>{restaurant.nama}</Text>
          <Text style={styles.restAddr}>{restaurant.alamat}</Text>

          <View style={styles.statStrip}>
            <View style={styles.statItem}>
              <MaterialIcons name="star" size={16} color={COLORS.coral500} />
              <Text style={styles.statVal}>{restaurant.rating.toFixed(1)}</Text>
              <Text style={styles.statLbl}>({restaurant.review_count}+)</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <MaterialIcons name="near-me" size={16} color={COLORS.sky500} />
              <Text style={styles.statVal}>{(restaurant.distance_km ?? 0).toFixed(2)} km</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <MaterialIcons name="schedule" size={16} color={COLORS.ocean900} />
              <Text style={styles.statVal}>{restaurant.est_minutes} mnt</Text>
            </View>
          </View>
        </View>

        {/* Menu List */}
        <View style={{ gap: 12 }}>
          <View style={styles.menuHeadingRow}>
            <Text style={styles.menuHeading}>Katalog Menu</Text>
            <Text style={styles.menuCountPill}>{restaurant.menus.length} Pilihan</Text>
          </View>

          {restaurant.menus.map((food) => {
            const qty = getQtyInCart(food.food_id);
            return (
              <TouchableOpacity
                key={food.food_id}
                activeOpacity={0.9}
                onPress={() => {
                  setModalFood(food);
                  setNoteInput('');
                }}
                style={styles.menuCard}
              >
                <Image source={{ uri: food.foto }} style={styles.menuImg} />
                <View style={styles.menuBody}>
                  <Text style={styles.menuCat}>{food.kategori_menu}</Text>
                  <Text style={styles.menuName} numberOfLines={1}>
                    {food.nama_makanan}
                  </Text>
                  <Text style={styles.menuDesc} numberOfLines={2}>
                    {food.deskripsi}
                  </Text>
                  <View style={styles.menuActionRow}>
                    <View style={styles.pricePill}>
                      <Text style={styles.pricePillText}>{formatRupiah(food.harga)}</Text>
                    </View>

                    {qty > 0 ? (
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          onPress={() => onUpdateCartQty(food.food_id, -1)}
                          style={styles.stepBtnLight}
                        >
                          <Text style={styles.stepBtnLightTxt}>−</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepQtyTxt}>{qty}</Text>
                        <TouchableOpacity
                          onPress={() => onUpdateCartQty(food.food_id, 1)}
                          style={styles.stepBtnDark}
                        >
                          <Text style={styles.stepBtnDarkTxt}>+</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => onAddToCart(food, restaurant)}
                        style={styles.plusCircleBtn}
                      >
                        <MaterialIcons name="add" size={20} color={COLORS.onPrimary} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Floating Capsule Checkout Bar */}
      {totalItems > 0 && (
        <View style={[styles.floatBarWrap, { bottom: Math.max(insets.bottom + 12, 16) }]}>
          <TouchableOpacity activeOpacity={0.9} onPress={onGoToCart} style={styles.floatBar}>
            <View style={styles.floatLeft}>
              <View style={styles.floatBadge}>
                <Text style={styles.floatBadgeText}>{totalItems}</Text>
              </View>
              <View>
                <Text style={styles.floatSub}>Total Keranjang</Text>
                <Text style={styles.floatTotal}>{formatRupiah(totalPrice)}</Text>
              </View>
            </View>
            <View style={styles.floatCta}>
              <Text style={styles.floatCtaText}>Checkout</Text>
              <MaterialIcons name="arrow-forward" size={16} color={COLORS.onPrimary} />
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal Detail Menu */}
      <Modal
        visible={!!modalFood}
        transparent
        animationType="slide"
        onRequestClose={() => setModalFood(null)}
      >
        <View style={styles.modalOverlay}>
          {modalFood && (
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {modalFood.nama_makanan}
                </Text>
                <TouchableOpacity onPress={() => setModalFood(null)} style={styles.roundBtn}>
                  <MaterialIcons name="close" size={18} color={COLORS.textPrimary} />
                </TouchableOpacity>
              </View>

              <Image source={{ uri: modalFood.foto }} style={styles.modalImg} />
              <Text style={styles.modalDesc}>{modalFood.deskripsi}</Text>

              <View style={{ gap: 6 }}>
                <Text style={styles.noteLabel}>Catatan Khusus (Opsional)</Text>
                <TextInput
                  style={styles.noteInput}
                  value={noteInput}
                  onChangeText={setNoteInput}
                  placeholder="Contoh: sambal dipisah, tanpa seledri"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  onAddToCart(modalFood, restaurant, noteInput.trim() || undefined);
                  setModalFood(null);
                }}
                style={styles.modalCta}
              >
                <Text style={styles.modalCtaText}>
                  Tambah ke Keranjang • {formatRupiah(modalFood.harga)}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
  },
  topBarTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
    flex: 1,
    textAlign: 'center',
  },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: 16,
  },
  insetPhotoWrap: {
    height: 196,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    position: 'relative',
    ...SHADOWS.md,
  },
  insetPhoto: { width: '100%', height: '100%' },
  photoOpenBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  greenDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.emerald500 },
  photoOpenText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  restName: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  restAddr: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 18 },
  statStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    marginTop: 4,
    ...SHADOWS.sm,
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statVal: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  statLbl: { fontSize: 11, color: COLORS.textSecondary },
  statDivider: { width: 1, height: 18, backgroundColor: COLORS.border },
  menuHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuHeading: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  menuCountPill: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ocean900,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    ...SHADOWS.sm,
  },
  menuImg: { width: 84, height: 84, borderRadius: RADIUS.md },
  menuBody: { flex: 1, gap: 3 },
  menuCat: { fontSize: 10, fontWeight: '700', color: COLORS.sky500 },
  menuName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  menuDesc: { fontSize: 11, color: COLORS.textSecondary, lineHeight: 16 },
  menuActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  pricePill: {
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  pricePillText: { fontSize: 12, fontWeight: '800', color: COLORS.ocean900 },
  plusCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.full,
    padding: 3,
  },
  stepBtnLight: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnLightTxt: { fontSize: 14, fontWeight: '800', color: COLORS.ocean900 },
  stepQtyTxt: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary, minWidth: 14, textAlign: 'center' },
  stepBtnDark: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDarkTxt: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  floatBarWrap: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
  },
  floatBar: {
    backgroundColor: '#072E4D',
    borderRadius: RADIUS.full,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOWS.lg,
  },
  floatLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  floatBadge: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.coral500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatBadgeText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  floatSub: { fontSize: 10, color: COLORS.sky100 },
  floatTotal: { fontSize: 15, fontWeight: '800', color: COLORS.onPrimary },
  floatCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.sky500,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
  },
  floatCtaText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    gap: 12,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary, flex: 1 },
  modalImg: { width: '100%', height: 175, borderRadius: RADIUS.lg },
  modalDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  noteLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  noteInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceLow,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  modalCta: {
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalCtaText: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
});
