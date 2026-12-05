import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Order, OrderStatus } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface AdminOrdersScreenProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: number, nextStatus: OrderStatus) => Promise<void>;
}

const FILTERS: { key: 'all' | OrderStatus; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'diterima', label: 'Diterima' },
  { key: 'dimasak', label: 'Dimasak' },
  { key: 'siap', label: 'Siap Diambil' },
  { key: 'diantar', label: 'Diantar' },
  { key: 'selesai', label: 'Selesai' },
];

const BADGE_STYLE: Record<OrderStatus, { bg: string; fg: string; label: string }> = {
  diterima: { bg: COLORS.amber100, fg: '#92400E', label: 'Baru Masuk' },
  dimasak: { bg: COLORS.sky100, fg: COLORS.ocean900, label: 'Sedang Dimasak' },
  siap: { bg: COLORS.coral100, fg: '#9A3412', label: 'Siap Diambil Kurir' },
  diantar: { bg: '#DBEAFE', fg: '#1E40AF', label: 'Diantar Kurir' },
  selesai: { bg: COLORS.emerald100, fg: COLORS.onSuccess, label: 'Selesai' },
};

export const AdminOrdersScreen: React.FC<AdminOrdersScreenProps> = ({
  orders,
  onUpdateOrderStatus,
}) => {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const handleAdvance = async (ord: Order, next: OrderStatus, label: string) => {
    await onUpdateOrderStatus(ord.order_id, next);
    Alert.alert('Status Diperbarui', `${ord.kode_order} sekarang berstatus "${label}".`);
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
        <View>
          <Text style={styles.brandMini}>KONTROL DAPUR &amp; PENUGASAN</Text>
          <Text style={styles.pageTitle}>Pesanan Masuk ({orders.length})</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="inbox" size={34} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>Belum ada pesanan pada filter status ini.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((ord) => {
              const b = BADGE_STYLE[ord.status];
              return (
                <View key={ord.order_id} style={styles.orderCard}>
                  <View style={styles.cardTop}>
                    <View>
                      <Text style={styles.code}>{ord.kode_order}</Text>
                      <Text style={styles.restName}>{ord.restaurant_nama}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: b.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: b.fg }]}>{b.label}</Text>
                    </View>
                  </View>

                  <View style={styles.itemsBox}>
                    {ord.items.map((it, idx) => (
                      <Text key={`${ord.order_id}-${idx}`} style={styles.itemLine}>
                        • {it.jumlah}x {it.nama_makanan} ({formatRupiah(it.harga * it.jumlah)})
                      </Text>
                    ))}
                  </View>

                  <View style={styles.metaRow}>
                    <MaterialIcons name="location-on" size={15} color={COLORS.sky500} />
                    <Text style={styles.metaAddr} numberOfLines={1}>
                      {ord.alamat_pengiriman} ({ord.jarak_km} km)
                    </Text>
                  </View>

                  <View style={styles.totalLine}>
                    <Text style={styles.payMethod}>{ord.metode_bayar}</Text>
                    <Text style={styles.totalVal}>{formatRupiah(ord.total)}</Text>
                  </View>

                  {/* Tombol Aksi Jobdesk Admin */}
                  {ord.status === 'diterima' && (
                    <TouchableOpacity
                      onPress={() => handleAdvance(ord, 'dimasak', 'Sedang Dimasak')}
                      style={styles.ctaPrimary}
                    >
                      <MaterialIcons name="soup-kitchen" size={17} color={COLORS.onPrimary} />
                      <Text style={styles.ctaPrimaryText}>Proses &amp; Mulai Masak</Text>
                    </TouchableOpacity>
                  )}

                  {ord.status === 'dimasak' && (
                    <TouchableOpacity
                      onPress={() => handleAdvance(ord, 'siap', 'Siap Diambil Kurir')}
                      style={[styles.ctaPrimary, { backgroundColor: COLORS.sky500 }]}
                    >
                      <MaterialIcons name="inventory-2" size={17} color={COLORS.onPrimary} />
                      <Text style={styles.ctaPrimaryText}>Tandai Siap Diambil Kurir</Text>
                    </TouchableOpacity>
                  )}

                  {ord.status === 'siap' && (
                    <View style={styles.infoNote}>
                      <MaterialIcons name="two-wheeler" size={15} color={COLORS.ocean900} />
                      <Text style={styles.infoNoteText}>
                        Menunggu Kurir mengambil &amp; mengantar pesanan ini.
                      </Text>
                    </View>
                  )}

                  {ord.status === 'diantar' && (
                    <View style={styles.infoNote}>
                      <MaterialIcons name="navigation" size={15} color={COLORS.sky500} />
                      <Text style={styles.infoNoteText}>
                        Sedang diantar oleh {ord.courier_nama} ({ord.courier_plat}).
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 14 },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.ocean900, borderColor: COLORS.ocean900 },
  filterText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  filterTextActive: { color: COLORS.onPrimary },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 10,
    ...SHADOWS.sm,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  code: { fontSize: 11, fontWeight: '800', color: COLORS.sky500 },
  restName: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.full },
  statusBadgeText: { fontSize: 10, fontWeight: '800' },
  itemsBox: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 3,
  },
  itemLine: { fontSize: 12, color: COLORS.textPrimary, fontWeight: '600' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaAddr: { fontSize: 12, color: COLORS.textSecondary, flex: 1 },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  payMethod: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  totalVal: { fontSize: 16, fontWeight: '800', color: COLORS.ocean900 },
  ctaPrimary: {
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  ctaPrimaryText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  infoNoteText: { fontSize: 11, fontWeight: '700', color: COLORS.ocean900, flex: 1 },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
});
