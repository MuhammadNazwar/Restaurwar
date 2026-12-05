import React, { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { ApprovalStatus, Restaurant } from '../types/models';

interface AdminApprovalScreenProps {
  restaurants: Restaurant[];
  onApproveSeller: (restaurantId: number) => Promise<void>;
  onRejectSeller: (restaurantId: number) => Promise<void>;
}

const FILTER_TABS: { key: ApprovalStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'Menunggu' },
  { key: 'approved', label: 'Disetujui' },
  { key: 'rejected', label: 'Ditolak' },
  { key: 'all', label: 'Semua' },
];

const STATUS_BADGE: Record<ApprovalStatus, { bg: string; fg: string; text: string }> = {
  pending: { bg: COLORS.amber100, fg: '#92400E', text: 'Menunggu Persetujuan' },
  approved: { bg: COLORS.emerald100, fg: COLORS.onSuccess, text: 'Partner Disetujui' },
  rejected: { bg: COLORS.rose100, fg: COLORS.rose500, text: 'Ditolak' },
};

export const AdminApprovalScreen: React.FC<AdminApprovalScreenProps> = ({
  restaurants,
  onApproveSeller,
  onRejectSeller,
}) => {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<ApprovalStatus | 'all'>('pending');

  const pendingCount = useMemo(
    () => restaurants.filter((r) => r.approval_status === 'pending').length,
    [restaurants]
  );

  const list = useMemo(() => {
    if (filter === 'all') return restaurants;
    return restaurants.filter((r) => r.approval_status === filter);
  }, [restaurants, filter]);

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
            <Text style={styles.brandMini}>PERSETUJUAN PARTNER</Text>
            <Text style={styles.pageTitle}>Verifikasi Usaha Seller</Text>
          </View>
          <View style={styles.pendingPill}>
            <Text style={styles.pendingPillText}>{pendingCount} Pending</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setFilter(tab.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {list.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialIcons name="verified-user" size={40} color={COLORS.sky500} />
            <Text style={styles.emptyTitle}>Tidak Ada Pengajuan</Text>
            <Text style={styles.emptySub}>
              {filter === 'pending'
                ? 'Semua pendaftaran partner Seller sudah diproses.'
                : 'Belum ada data usaha pada filter ini.'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {list.map((r) => {
              const badge = STATUS_BADGE[r.approval_status] || STATUS_BADGE.approved;
              return (
                <View key={r.restaurant_id} style={styles.card}>
                  <View style={styles.cardTop}>
                    <Image source={{ uri: r.foto_url }} style={styles.thumb} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                        <Text style={[styles.badgeText, { color: badge.fg }]}>
                          {badge.text}
                        </Text>
                      </View>
                      <Text style={styles.restName}>{r.nama}</Text>
                      <Text style={styles.restCat}>
                        {r.kategori} • {r.menus.length} Produk
                      </Text>
                    </View>
                  </View>

                  <View style={styles.infoBox}>
                    <View style={styles.infoLine}>
                      <MaterialIcons name="location-on" size={15} color={COLORS.sky500} />
                      <Text style={styles.infoText}>{r.alamat}</Text>
                    </View>
                    <View style={styles.infoLine}>
                      <MaterialIcons name="gps-fixed" size={14} color={COLORS.ocean700} />
                      <Text style={styles.coordText}>
                        Koordinat: {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                      </Text>
                    </View>
                  </View>

                  {r.approval_status === 'pending' && (
                    <View style={styles.btnRow}>
                      <TouchableOpacity
                        onPress={() =>
                          Alert.alert(
                            'Tolak Pendaftaran?',
                            `Tolak pengajuan partner "${r.nama}"?`,
                            [
                              { text: 'Batal', style: 'cancel' },
                              {
                                text: 'Tolak',
                                style: 'destructive',
                                onPress: () => onRejectSeller(r.restaurant_id),
                              },
                            ]
                          )
                        }
                        style={styles.rejectBtn}
                      >
                        <MaterialIcons name="close" size={16} color={COLORS.rose500} />
                        <Text style={styles.rejectBtnText}>Tolak</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          onApproveSeller(r.restaurant_id);
                          Alert.alert(
                            'Usaha Disetujui!',
                            `"${r.nama}" resmi menjadi partner Restaurwar dan tampil di halaman Customer.`
                          );
                        }}
                        style={styles.approveBtn}
                      >
                        <MaterialIcons name="check-circle" size={16} color={COLORS.onPrimary} />
                        <Text style={styles.approveBtnText}>Setujui Usaha</Text>
                      </TouchableOpacity>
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
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  pendingPill: {
    backgroundColor: COLORS.amber100,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  pendingPillText: { fontSize: 11, fontWeight: '800', color: '#92400E' },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.ocean900, borderColor: COLORS.ocean900 },
  filterText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  filterTextActive: { color: COLORS.onPrimary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
    ...SHADOWS.sm,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 64, height: 64, borderRadius: RADIUS.md },
  badge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText: { fontSize: 10, fontWeight: '800' },
  restName: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  restCat: { fontSize: 12, fontWeight: '600', color: COLORS.sky500 },
  infoBox: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    padding: 10,
    gap: 5,
  },
  infoLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoText: { fontSize: 12, color: COLORS.textPrimary, flex: 1 },
  coordText: { fontSize: 11, fontWeight: '700', color: COLORS.ocean700 },
  btnRow: { flexDirection: 'row', gap: 10 },
  rejectBtn: {
    flex: 0.9,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  rejectBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.rose500 },
  approveBtn: {
    flex: 1.4,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  approveBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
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
