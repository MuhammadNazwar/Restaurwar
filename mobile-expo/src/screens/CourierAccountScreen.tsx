import React, { useMemo } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Order, User } from '../types/models';
import { formatRupiah } from '../utils/gis';

interface CourierAccountScreenProps {
  user: User;
  orders: Order[];
  onLogout: () => void;
}

export const CourierAccountScreen: React.FC<CourierAccountScreenProps> = ({
  user,
  orders,
  onLogout,
}) => {
  const insets = useSafeAreaInsets();

  const completed = useMemo(() => orders.filter((o) => o.status === 'selesai'), [orders]);
  const totalKm = useMemo(
    () => completed.reduce((s, o) => s + (o.jarak_km || 0), 0).toFixed(1),
    [completed]
  );
  const totalFee = useMemo(
    () => completed.reduce((s, o) => s + Math.max(5000, o.ongkir || 8000), 0),
    [completed]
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
        {/* Profile Card Kurir */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <MaterialIcons name="two-wheeler" size={26} color={COLORS.onPrimary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.name}>{user.nama}</Text>
            <Text style={styles.email}>{user.email}</Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Kurir Aktif • D 4821 JKL</Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Keluar Akun Kurir', 'Apakah Anda yakin ingin keluar?', [
                { text: 'Batal', style: 'cancel' },
                { text: 'Keluar', style: 'destructive', onPress: onLogout },
              ])
            }
            style={styles.logoutBtn}
          >
            <MaterialIcons name="logout" size={18} color={COLORS.rose500} />
          </TouchableOpacity>
        </View>

        {/* Bento Ringkasan Kurir */}
        <LinearGradient
          colors={[COLORS.ocean900, '#0D527F']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.summaryBanner}
        >
          <View style={styles.sumCol}>
            <Text style={styles.sumVal}>{completed.length}</Text>
            <Text style={styles.sumLbl}>Order Selesai</Text>
          </View>
          <View style={styles.sumDivider} />
          <View style={styles.sumCol}>
            <Text style={styles.sumVal}>{totalKm} km</Text>
            <Text style={styles.sumLbl}>Total Jarak</Text>
          </View>
          <View style={styles.sumDivider} />
          <View style={styles.sumCol}>
            <Text style={styles.sumVal}>{formatRupiah(totalFee)}</Text>
            <Text style={styles.sumLbl}>Total Ongkir</Text>
          </View>
        </LinearGradient>

        {/* Riwayat Pengantaran Selesai */}
        <View style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Riwayat Pengantaran Selesai</Text>
          {completed.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Belum ada riwayat pengantaran selesai.</Text>
            </View>
          ) : (
            completed.map((ord) => (
              <View key={ord.order_id} style={styles.histCard}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.ordCode}>{ord.kode_order}</Text>
                  <Text style={styles.ordRest} numberOfLines={1}>
                    {ord.restaurant_nama}
                  </Text>
                  <Text style={styles.ordMeta} numberOfLines={1}>
                    {ord.jarak_km} km • {ord.alamat_pengiriman}
                  </Text>
                </View>
                <View style={styles.feePill}>
                  <Text style={styles.feeText}>
                    +{formatRupiah(Math.max(5000, ord.ongkir || 8000))}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: { paddingHorizontal: SPACING.lg, gap: 16 },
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
  avatar: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '800', color: COLORS.textPrimary },
  email: { fontSize: 11, color: COLORS.textSecondary },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 3,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: COLORS.ocean900 },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBanner: {
    borderRadius: RADIUS.xl,
    paddingVertical: 18,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    ...SHADOWS.md,
  },
  sumCol: { alignItems: 'center', gap: 2, flex: 1 },
  sumVal: { fontSize: 16, fontWeight: '800', color: COLORS.onPrimary },
  sumLbl: { fontSize: 10, fontWeight: '600', color: COLORS.sky100 },
  sumDivider: { width: 1, height: 28, backgroundColor: 'rgba(255,255,255,0.2)' },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  histCard: {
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
  ordMeta: { fontSize: 11, color: COLORS.textSecondary },
  feePill: {
    backgroundColor: COLORS.emerald100,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  feeText: { fontSize: 11, fontWeight: '800', color: COLORS.onSuccess },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: COLORS.textSecondary },
});
