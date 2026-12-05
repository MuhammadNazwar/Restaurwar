import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Order, Restaurant, User } from '../types/models';
import { formatRupiah } from '../utils/gis';
import { checkBackendHealth, getApiBaseUrl, setApiBaseUrl } from '../services/api';

interface ProfileStatsScreenProps {
  user: User;
  restaurants: Restaurant[];
  orders: Order[];
  onOpenOrderTracking: (orderId: number) => void;
  onSyncServer: () => void;
  onLogout: () => void;
}

const ROLE_LABEL: Record<string, string> = {
  customer: 'Customer',
  admin: 'Admin',
  seller: 'Seller Partner',
  delivery: 'Delivery Partner',
};

export const ProfileStatsScreen: React.FC<ProfileStatsScreenProps> = ({
  user,
  restaurants,
  orders,
  onOpenOrderTracking,
  onSyncServer,
  onLogout,
}) => {
  const insets = useSafeAreaInsets();
  const [apiUrl, setApiUrl] = useState('');
  const [serverStatus, setServerStatus] = useState('Memeriksa server Laragon...');

  useEffect(() => {
    getApiBaseUrl().then(setApiUrl);
    checkBackendHealth().then((r) => setServerStatus(r.message));
  }, []);

  const totalFoods = useMemo(
    () => restaurants.reduce((acc, r) => acc + r.menus.length, 0),
    [restaurants]
  );
  const totalSpend = useMemo(
    () => orders.reduce((acc, o) => acc + (o.total || 0), 0),
    [orders]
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

  const initials = useMemo(() => {
    const parts = (user.nama || 'RW').trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [user.nama]);

  const handleSaveApiUrl = async () => {
    await setApiBaseUrl(apiUrl);
    const health = await checkBackendHealth();
    setServerStatus(health.message);
    onSyncServer();
    Alert.alert(health.online ? 'Server Terhubung' : 'Mode Offline', health.message);
  };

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
        {/* Light Editorial Profile Header */}
        <View style={styles.profileCard}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.userName} numberOfLines={1}>
              {user.nama}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user.email}
            </Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>
                {ROLE_LABEL[user.role] || 'Pelanggan'} • Kota Bandung
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Keluar Akun', 'Yakin ingin keluar dari Restaurwar?', [
                { text: 'Batal', style: 'cancel' },
                { text: 'Keluar', style: 'destructive', onPress: onLogout },
              ])
            }
            style={styles.logoutPill}
          >
            <MaterialIcons name="logout" size={18} color={COLORS.rose500} />
          </TouchableOpacity>
        </View>

        {/* Bento Analytics Mosaic (1 Wide Ocean Card + 2 Split Cards) */}
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Statistik GIS Restaurwar</Text>

          <LinearGradient
            colors={[COLORS.ocean900, '#0D527F']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.bentoWide}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.bentoWideLabel}>TOTAL TRANSAKSI BELANJA</Text>
              <Text style={styles.bentoWideVal}>{formatRupiah(totalSpend)}</Text>
            </View>
            <View style={styles.bentoWideBadge}>
              <Text style={styles.bentoWideNum}>{orders.length}</Text>
              <Text style={styles.bentoWideUnit}>Order</Text>
            </View>
          </LinearGradient>

          <View style={styles.bentoSplit}>
            <View style={styles.bentoMini}>
              <MaterialIcons name="storefront" size={20} color={COLORS.ocean900} />
              <Text style={styles.bentoMiniVal}>{restaurants.length}</Text>
              <Text style={styles.bentoMiniLbl}>Restoran Bandung</Text>
            </View>
            <View style={[styles.bentoMini, { backgroundColor: COLORS.sky100, borderColor: '#BAE6FD' }]}>
              <MaterialIcons name="restaurant-menu" size={20} color={COLORS.sky500} />
              <Text style={styles.bentoMiniVal}>{totalFoods}</Text>
              <Text style={styles.bentoMiniLbl}>Menu Tersedia</Text>
            </View>
          </View>
        </View>

        {/* Category Distribution Bars */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sebaran Restoran per Kategori</Text>
          <View style={{ gap: 10 }}>
            {categoryStats.slice(0, 5).map((cat) => (
              <View key={cat.kategori} style={{ gap: 4 }}>
                <View style={styles.barRow}>
                  <Text style={styles.barLabel}>{cat.kategori}</Text>
                  <Text style={styles.barCount}>{cat.jumlah} lokasi</Text>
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

        {/* Riwayat Pesanan */}
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Riwayat Pesanan</Text>
          {orders.slice(0, 5).map((ord) => {
            const isDone = ord.status === 'selesai';
            return (
              <TouchableOpacity
                key={ord.order_id}
                activeOpacity={0.85}
                onPress={() => onOpenOrderTracking(ord.order_id)}
                style={styles.historyCard}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.ordCode}>{ord.kode_order}</Text>
                  <Text style={styles.ordRest} numberOfLines={1}>
                    {ord.restaurant_nama}
                  </Text>
                  <Text style={styles.ordMeta}>
                    {ord.jarak_km} km • {formatRupiah(ord.total)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.ordBadge,
                    { backgroundColor: isDone ? COLORS.emerald100 : COLORS.sky100 },
                  ]}
                >
                  <Text
                    style={[
                      styles.ordBadgeText,
                      { color: isDone ? COLORS.onSuccess : COLORS.ocean900 },
                    ]}
                  >
                    {isDone ? 'Selesai' : 'Lacak →'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Backend REST API Laragon */}
        <View style={styles.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialIcons name="dns" size={18} color={COLORS.ocean900} />
            <Text style={styles.cardTitle}>Server REST API (Laragon)</Text>
          </View>
          <Text style={styles.serverStatus}>{serverStatus}</Text>
          <TextInput
            style={styles.apiInput}
            value={apiUrl}
            onChangeText={setApiUrl}
            placeholder="http://192.168.1.x/restaurwar/backend-api/api.php"
            placeholderTextColor={COLORS.textSecondary}
            autoCapitalize="none"
          />
          <TouchableOpacity onPress={handleSaveApiUrl} style={styles.saveApiBtn}>
            <Text style={styles.saveApiBtnText}>Simpan &amp; Uji Koneksi</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: 18,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    ...SHADOWS.sm,
  },
  avatarRing: {
    padding: 3,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.sky500,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '800', color: COLORS.onPrimary },
  userName: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  userEmail: { fontSize: 11, color: COLORS.textSecondary },
  rolePill: {
    alignSelf: 'flex-start',
    marginTop: 3,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  rolePillText: { fontSize: 10, fontWeight: '700', color: COLORS.ocean900 },
  logoutPill: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  bentoWide: {
    borderRadius: RADIUS.xl,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.md,
  },
  bentoWideLabel: { fontSize: 10, fontWeight: '800', color: COLORS.sky400, letterSpacing: 0.8 },
  bentoWideVal: { fontSize: 24, fontWeight: '800', color: COLORS.onPrimary },
  bentoWideBadge: {
    backgroundColor: 'rgba(14, 165, 233, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
  },
  bentoWideNum: { fontSize: 18, fontWeight: '800', color: COLORS.onPrimary },
  bentoWideUnit: { fontSize: 10, fontWeight: '700', color: COLORS.sky100 },
  bentoSplit: { flexDirection: 'row', gap: 10 },
  bentoMini: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 3,
    ...SHADOWS.sm,
  },
  bentoMiniVal: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary },
  bentoMiniLbl: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
    ...SHADOWS.sm,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.textPrimary },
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
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    ...SHADOWS.sm,
  },
  ordCode: { fontSize: 11, fontWeight: '800', color: COLORS.sky500 },
  ordRest: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  ordMeta: { fontSize: 12, color: COLORS.textSecondary },
  ordBadge: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  ordBadgeText: { fontSize: 11, fontWeight: '800' },
  serverStatus: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.ocean700,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.md,
  },
  apiInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceLow,
  },
  saveApiBtn: {
    backgroundColor: COLORS.ocean900,
    paddingVertical: 11,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  saveApiBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
});
