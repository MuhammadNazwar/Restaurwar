import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Order } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface CourierTasksScreenProps {
  orders: Order[];
  isWorking: boolean;
  onToggleWorking: (nextVal: boolean) => void;
  onTakeAndNavigateOrder: (order: Order) => Promise<void>;
  onOpenNavigation: (orderId: number) => void;
}

const STATUS_TAG: Record<string, { label: string; bg: string; fg: string }> = {
  diterima: { label: 'Menunggu Dapur', bg: COLORS.amber100, fg: '#92400E' },
  dimasak: { label: 'Sedang Dimasak', bg: COLORS.sky100, fg: COLORS.ocean900 },
  siap: { label: 'Siap Diambil', bg: COLORS.coral100, fg: '#9A3412' },
  diantar: { label: 'Sedang Anda Antar', bg: COLORS.emerald100, fg: COLORS.onSuccess },
  selesai: { label: 'Selesai', bg: COLORS.emerald100, fg: COLORS.onSuccess },
};

export const CourierTasksScreen: React.FC<CourierTasksScreenProps> = ({
  orders,
  isWorking,
  onToggleWorking,
  onTakeAndNavigateOrder,
  onOpenNavigation,
}) => {
  const insets = useSafeAreaInsets();

  const activeTasks = useMemo(
    () => orders.filter((o) => o.status !== 'selesai'),
    [orders]
  );
  const completedTasks = useMemo(
    () => orders.filter((o) => o.status === 'selesai'),
    [orders]
  );
  const totalEarnings = useMemo(
    () => completedTasks.reduce((sum, o) => sum + Math.max(5000, o.ongkir || 8000), 0),
    [completedTasks]
  );

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 12, 24), paddingBottom: 112 },
        ]}
      >
        {/* Header Delivery + Toggle On/Off (Bekerja / Istirahat) */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandMini}>DELIVERY PARTNER • RESTAURWAR</Text>
            <Text style={styles.pageTitle}>Pengantaran</Text>
          </View>

          <View style={[styles.onlinePill, !isWorking && styles.offlinePill]}>
            <Text style={[styles.onlineText, !isWorking && { color: COLORS.rose500 }]}>
              {isWorking ? 'ON • Bekerja' : 'OFF • Istirahat'}
            </Text>
            <Switch
              value={isWorking}
              onValueChange={onToggleWorking}
              trackColor={{ false: COLORS.rose100, true: COLORS.sky500 }}
              thumbColor={isWorking ? COLORS.onPrimary : COLORS.rose500}
            />
          </View>
        </View>

        {/* Bento Pendapatan Delivery */}
        <LinearGradient
          colors={[COLORS.ocean900, '#0D527F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.earnCard}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.earnTag}>PENDAPATAN PENGANTARAN</Text>
            <Text style={styles.earnVal}>{formatRupiah(totalEarnings)}</Text>
            <Text style={styles.earnSub}>
              {completedTasks.length} pengantaran selesai •{' '}
              {isWorking ? `${activeTasks.length} pesanan tersedia` : 'Sedang Istirahat'}
            </Text>
          </View>
          <View style={styles.plateBox}>
            <MaterialIcons name="two-wheeler" size={22} color={COLORS.sky400} />
            <Text style={styles.plateText}>D 4821 JKL</Text>
          </View>
        </LinearGradient>

        {/* JIKA ISTIRAHAT (OFF): TIDAK ADA PEMILIHAN PESANAN */}
        {!isWorking ? (
          <View style={styles.restModeCard}>
            <View style={styles.restIconCircle}>
              <MaterialIcons name="coffee" size={38} color={COLORS.ocean900} />
            </View>
            <Text style={styles.restTitle}>Anda Sedang Istirahat (OFF)</Text>
            <Text style={styles.restDesc}>
              Mode istirahat aktif. Daftar pemilihan pesanan dinonaktifkan sementara agar Anda dapat beristirahat dengan tenang.
            </Text>
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => onToggleWorking(true)}
              style={styles.wakeBtn}
            >
              <MaterialIcons name="play-arrow" size={18} color={COLORS.onPrimary} />
              <Text style={styles.wakeBtnText}>Aktifkan Mode Bekerja (ON)</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* JIKA BEKERJA (ON): TAMPILKAN PILIHAN PRODUK/PESANAN YANG BISA DIAMBIL */
          <View style={{ gap: 12 }}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Pilih Pesanan untuk Diambil</Text>
              <Text style={styles.countTag}>{activeTasks.length} Order</Text>
            </View>

            {activeTasks.length === 0 ? (
              <View style={styles.emptyCard}>
                <MaterialIcons name="check-circle-outline" size={38} color={COLORS.emerald500} />
                <Text style={styles.emptyTitle}>Semua Pesanan Selesai!</Text>
                <Text style={styles.emptySub}>
                  Belum ada pesanan makanan/minuman yang perlu diambil saat ini.
                </Text>
              </View>
            ) : (
              activeTasks.map((ord) => {
                const tag = STATUS_TAG[ord.status] || STATUS_TAG.siap;
                const isDelivering = ord.status === 'diantar';
                return (
                  <View key={ord.order_id} style={styles.taskCard}>
                    <View style={styles.taskTop}>
                      <View>
                        <Text style={styles.taskCode}>{ord.kode_order}</Text>
                        <Text style={styles.taskDist}>
                          Jarak {ord.jarak_km} km • Ongkir {formatRupiah(Math.max(5000, ord.ongkir))}
                        </Text>
                      </View>
                      <View style={[styles.tagPill, { backgroundColor: tag.bg }]}>
                        <Text style={[styles.tagText, { color: tag.fg }]}>{tag.label}</Text>
                      </View>
                    </View>

                    {/* Daftar Produk Makanan/Minuman yang Diambil */}
                    <View style={styles.itemsBox}>
                      <Text style={styles.itemsLabel}>PRODUK YANG DIAMBIL:</Text>
                      {ord.items.map((it, idx) => (
                        <Text key={`${ord.order_id}-it-${idx}`} style={styles.itemLine}>
                          • {it.jumlah}x {it.nama_makanan}
                        </Text>
                      ))}
                    </View>

                    {/* Rute Jemput -> Antar */}
                    <View style={styles.routeBox}>
                      <View style={styles.stopRow}>
                        <View style={[styles.stopDot, { backgroundColor: COLORS.ocean900 }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.stopLabel}>JEMPUT DI SELLER</Text>
                          <Text style={styles.stopTitle} numberOfLines={1}>
                            {ord.restaurant_nama}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.stopConnector} />

                      <View style={styles.stopRow}>
                        <View style={[styles.stopDot, { backgroundColor: COLORS.emerald500 }]} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.stopLabel}>ANTAR KE CUSTOMER</Text>
                          <Text style={styles.stopTitle} numberOfLines={2}>
                            {ord.alamat_pengiriman}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {isDelivering ? (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => onOpenNavigation(ord.order_id)}
                        style={[styles.ctaBtn, { backgroundColor: COLORS.sky500 }]}
                      >
                        <MaterialIcons name="navigation" size={17} color={COLORS.onPrimary} />
                        <Text style={styles.ctaText}>Lanjutkan Navigasi Pengantaran →</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => onTakeAndNavigateOrder(ord)}
                        style={styles.ctaBtn}
                      >
                        <MaterialIcons name="two-wheeler" size={17} color={COLORS.onPrimary} />
                        <Text style={styles.ctaText}>Pilih &amp; Ambil Pesanan Ini →</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.sky100,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  offlinePill: { backgroundColor: COLORS.rose100 },
  onlineText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  earnCard: {
    borderRadius: RADIUS.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.md,
  },
  earnTag: { fontSize: 10, fontWeight: '800', color: COLORS.sky400, letterSpacing: 0.8 },
  earnVal: { fontSize: 26, fontWeight: '800', color: COLORS.onPrimary },
  earnSub: { fontSize: 11, color: COLORS.sky100 },
  plateBox: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    gap: 4,
  },
  plateText: { fontSize: 10, fontWeight: '800', color: COLORS.onPrimary },
  restModeCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 26,
    alignItems: 'center',
    gap: 10,
    ...SHADOWS.sm,
  },
  restIconCircle: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary, textAlign: 'center' },
  restDesc: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  wakeBtn: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  wakeBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  countTag: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.ocean900,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  taskCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 11,
    ...SHADOWS.sm,
  },
  taskTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  taskCode: { fontSize: 14, fontWeight: '800', color: COLORS.ocean900 },
  taskDist: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  tagPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  tagText: { fontSize: 10, fontWeight: '800' },
  itemsBox: {
    backgroundColor: COLORS.sky100,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 3,
  },
  itemsLabel: { fontSize: 9, fontWeight: '800', color: COLORS.ocean700, letterSpacing: 0.6 },
  itemLine: { fontSize: 12, fontWeight: '700', color: COLORS.ocean900 },
  routeBox: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 4,
  },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stopDot: { width: 10, height: 10, borderRadius: 5 },
  stopConnector: {
    width: 2,
    height: 14,
    backgroundColor: COLORS.outline,
    marginLeft: 4,
  },
  stopLabel: { fontSize: 9, fontWeight: '800', color: COLORS.textSecondary, letterSpacing: 0.6 },
  stopTitle: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  ctaBtn: {
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ctaText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 12, color: COLORS.textSecondary, textAlign: 'center' },
});
