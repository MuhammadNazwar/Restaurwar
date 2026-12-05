import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, Order, Restaurant } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface AdminDashboardScreenProps {
  restaurants: Restaurant[];
  orders: Order[];
  centerCoords: Coordinates;
  onGoToApproval: () => void;
  onGoToOrders: () => void;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({
  restaurants,
  orders,
  centerCoords,
  onGoToApproval,
  onGoToOrders,
}) => {
  const insets = useSafeAreaInsets();

  const totalMenus = useMemo(
    () => restaurants.reduce((sum, r) => sum + r.menus.length, 0),
    [restaurants]
  );
  const totalOmzet = useMemo(
    () => orders.reduce((sum, o) => sum + (o.total || 0), 0),
    [orders]
  );
  const pendingApprovalCount = useMemo(
    () => restaurants.filter((r) => r.approval_status === 'pending').length,
    [restaurants]
  );
  const approvedRestaurantsCount = useMemo(
    () => restaurants.filter((r) => r.approval_status === 'approved').length,
    [restaurants]
  );

  const categoryStats = useMemo(() => {
    const map: Record<string, number> = {};
    restaurants.forEach((r) => {
      map[r.kategori] = (map[r.kategori] || 0) + 1;
    });
    const list = Object.entries(map)
      .map(([kategori, jumlah]) => ({ kategori, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah);
    const maxVal = Math.max(1, ...list.map((i) => i.jumlah));
    return list.map((item, idx) => ({
      ...item,
      pct: Math.round((item.jumlah / maxVal) * 100),
      color: idx === 0 ? COLORS.ocean900 : idx === 1 ? COLORS.sky500 : COLORS.sky400,
    }));
  }, [restaurants]);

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
        {/* Header Admin */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.brandMini}>ADMIN PANEL • BANDUNG GIS</Text>
            <Text style={styles.pageTitle}>Dashboard Operasional</Text>
          </View>
          <View style={styles.adminBadge}>
            <MaterialIcons name="admin-panel-settings" size={16} color={COLORS.ocean900} />
            <Text style={styles.adminBadgeText}>Admin</Text>
          </View>
        </View>

        {/* Bento Omzet Banner */}
        <LinearGradient
          colors={[COLORS.ocean900, '#0D527F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.omzetCard}
        >
          <View style={styles.omzetTop}>
            <Text style={styles.omzetTag}>VERIFIKASI PARTNER SELLER</Text>
            <View style={styles.liveChip}>
              <Text style={styles.liveChipText}>{pendingApprovalCount} Menunggu</Text>
            </View>
          </View>
          <Text style={styles.omzetValue}>{formatRupiah(totalOmzet)}</Text>
          <View style={styles.omzetActions}>
            <TouchableOpacity onPress={onGoToApproval} style={styles.omzetBtnPrimary}>
              <MaterialIcons name="verified-user" size={15} color={COLORS.onPrimary} />
              <Text style={styles.omzetBtnText}>Setujui Seller ({pendingApprovalCount})</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onGoToOrders} style={styles.omzetBtnGhost}>
              <MaterialIcons name="receipt-long" size={15} color={COLORS.sky400} />
              <Text style={styles.omzetBtnGhostText}>Pesanan ({orders.length})</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* 3 Mini KPI Tiles */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <MaterialIcons name="storefront" size={20} color={COLORS.ocean900} />
            <Text style={styles.kpiNum}>{approvedRestaurantsCount}</Text>
            <Text style={styles.kpiLbl}>Disetujui</Text>
          </View>
          <View style={[styles.kpiBox, { backgroundColor: COLORS.sky100, borderColor: '#BAE6FD' }]}>
            <MaterialIcons name="restaurant-menu" size={20} color={COLORS.sky500} />
            <Text style={styles.kpiNum}>{totalMenus}</Text>
            <Text style={styles.kpiLbl}>Total Menu</Text>
          </View>
          <View style={styles.kpiBox}>
            <MaterialIcons name="hourglass-top" size={20} color={COLORS.coral500} />
            <Text style={styles.kpiNum}>{pendingApprovalCount}</Text>
            <Text style={styles.kpiLbl}>Pending Seller</Text>
          </View>
        </View>

        {/* Peta Persebaran Spasial Restoran Kota Bandung */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>Peta Persebaran Restoran</Text>
              <Text style={styles.cardSub}>Visualisasi spasial {restaurants.length} titik di Kota Bandung</Text>
            </View>
            <TouchableOpacity onPress={onGoToApproval} style={styles.smallPill}>
              <Text style={styles.smallPillText}>Approval →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.mapFrame}>
            <LeafletGisMap
              mode="explore"
              userCoords={centerCoords}
              restaurants={restaurants}
              radiusKm={0}
              interactive
            />
          </View>
        </View>

        {/* Distribusi Kategori */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sebaran Kategori Kuliner</Text>
          <View style={{ gap: 10 }}>
            {categoryStats.slice(0, 6).map((cat) => (
              <View key={cat.kategori} style={{ gap: 4 }}>
                <View style={styles.barRow}>
                  <Text style={styles.barLabel}>{cat.kategori}</Text>
                  <Text style={styles.barCount}>{cat.jumlah} Restoran</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${cat.pct}%`, backgroundColor: cat.color },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandMini: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 1 },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, letterSpacing: -0.3 },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  adminBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  omzetCard: {
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 10,
    ...SHADOWS.md,
  },
  omzetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  omzetTag: { fontSize: 10, fontWeight: '800', color: COLORS.sky400, letterSpacing: 0.8 },
  liveChip: {
    backgroundColor: COLORS.coral500,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  liveChipText: { fontSize: 10, fontWeight: '800', color: COLORS.onPrimary },
  omzetValue: { fontSize: 28, fontWeight: '800', color: COLORS.onPrimary },
  omzetActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  omzetBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.sky500,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  omzetBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  omzetBtnGhost: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  omzetBtnGhostText: { fontSize: 12, fontWeight: '800', color: COLORS.sky100 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiBox: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    gap: 3,
    ...SHADOWS.sm,
  },
  kpiNum: { fontSize: 21, fontWeight: '800', color: COLORS.textPrimary },
  kpiLbl: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    gap: 12,
    ...SHADOWS.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
  cardSub: { fontSize: 11, color: COLORS.textSecondary },
  smallPill: {
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  smallPillText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  mapFrame: {
    height: 225,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  barRow: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  barCount: { fontSize: 12, color: COLORS.textSecondary },
  barTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceLow,
    overflow: 'hidden',
  },
  barFill: { height: '100%', borderRadius: RADIUS.full },
});
