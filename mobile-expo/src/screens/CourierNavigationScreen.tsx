import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, Order, OrderStatus } from '../types/models';
import { fetchOsrmRoute, formatRupiah } from '../utils/gis';

interface CourierNavigationScreenProps {
  orders: Order[];
  activeOrderId: number | null;
  onUpdateCourierProgress: (
    orderId: number,
    nextStatus: OrderStatus,
    courierCoords: Coordinates
  ) => Promise<void>;
  onGoToTasks: () => void;
}

export const CourierNavigationScreen: React.FC<CourierNavigationScreenProps> = ({
  orders,
  activeOrderId,
  onUpdateCourierProgress,
  onGoToTasks,
}) => {
  const insets = useSafeAreaInsets();
  const order =
    orders.find((o) => o.order_id === activeOrderId) ||
    orders.find((o) => o.status === 'diantar') ||
    orders.find((o) => o.status !== 'selesai') ||
    orders[0] ||
    null;

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [routeDistKm, setRouteDistKm] = useState(order?.jarak_km ?? 1.2);
  const [routeDurMin, setRouteDurMin] = useState(order?.estimasi_menit ?? 10);
  const [stepPct, setStepPct] = useState(0.25);
  const [courierPin, setCourierPin] = useState<Coordinates | null>(order?.courier_location ?? null);

  useEffect(() => {
    if (!order) return;
    let mounted = true;
    const initPct = order.status === 'selesai' ? 1 : order.status === 'diantar' ? 0.35 : 0;
    setStepPct(initPct);

    fetchOsrmRoute(
      { latitude: order.restaurant_lat, longitude: order.restaurant_lng },
      { latitude: order.customer_lat, longitude: order.customer_lng }
    ).then((res) => {
      if (!mounted) return;
      setRouteCoords(res.coords);
      setRouteDistKm(res.distanceKm);
      setRouteDurMin(res.durationMin);
      const idx = Math.min(res.coords.length - 1, Math.round(initPct * (res.coords.length - 1)));
      setCourierPin({ latitude: res.coords[idx][0], longitude: res.coords[idx][1] });
    });

    return () => {
      mounted = false;
    };
  }, [
    order?.order_id,
    order?.restaurant_lat,
    order?.restaurant_lng,
    order?.customer_lat,
    order?.customer_lng,
  ]);

  if (!order) {
    return (
      <View style={styles.emptyWrap}>
        <MaterialIcons name="navigation" size={44} color={COLORS.sky500} />
        <Text style={styles.emptyTitle}>Tidak Ada Navigasi Aktif</Text>
        <Text style={styles.emptySub}>
          Ambil salah satu pesanan di tab Tugas untuk memulai navigasi OSRM.
        </Text>
        <TouchableOpacity onPress={onGoToTasks} style={styles.emptyBtn}>
          <Text style={styles.emptyBtnText}>Lihat Daftar Tugas</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const handleSendNextLocation = async () => {
    const coords =
      routeCoords.length >= 2
        ? routeCoords
        : [
            [order.restaurant_lat, order.restaurant_lng] as [number, number],
            [order.customer_lat, order.customer_lng] as [number, number],
          ];
    const nextPct = Math.min(0.92, stepPct + 0.25);
    const idx = Math.min(coords.length - 1, Math.round(nextPct * (coords.length - 1)));
    const nextCoords: Coordinates = {
      latitude: coords[idx][0],
      longitude: coords[idx][1],
    };
    setStepPct(nextPct);
    setCourierPin(nextCoords);
    await onUpdateCourierProgress(order.order_id, 'diantar', nextCoords);
  };

  const handleSendRealGps = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        handleSendNextLocation();
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const liveCoords = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      };
      setCourierPin(liveCoords);
      await onUpdateCourierProgress(order.order_id, 'diantar', liveCoords);
      Alert.alert(
        'Posisi GPS Terkirim',
        `Koordinat kurir (${liveCoords.latitude}, ${liveCoords.longitude}) telah dikirim ke pelanggan.`
      );
    } catch {
      handleSendNextLocation();
    }
  };

  const handleCompleteDelivery = async () => {
    const destCoords: Coordinates = {
      latitude: order.customer_lat,
      longitude: order.customer_lng,
    };
    setStepPct(1);
    setCourierPin(destCoords);
    await onUpdateCourierProgress(order.order_id, 'selesai', destCoords);
    Alert.alert(
      'Pengantaran Selesai!',
      `${order.kode_order} telah ditandai Tiba & Selesai. Ongkir ditambahkan ke pendapatan Anda.`
    );
  };

  return (
    <View style={styles.root}>
      <LeafletGisMap
        mode="tracking"
        userCoords={{ latitude: order.customer_lat, longitude: order.customer_lng }}
        routeCoords={routeCoords}
        restaurantPin={{
          latitude: order.restaurant_lat,
          longitude: order.restaurant_lng,
          name: order.restaurant_nama,
        }}
        customerPin={{
          latitude: order.customer_lat,
          longitude: order.customer_lng,
          name: 'Pelanggan',
        }}
        courierPin={courierPin}
      />

      {/* Floating Top Navigation Info */}
      <View style={[styles.topCard, { top: Math.max(insets.top + 8, 18) }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTag}>NAVIGASI OSRM • {order.kode_order}</Text>
          <Text style={styles.topDest} numberOfLines={1}>
            Tujuan: {order.alamat_pengiriman}
          </Text>
        </View>
        <View style={styles.distBadge}>
          <Text style={styles.distText}>
            {routeDistKm} km • {routeDurMin} mnt
          </Text>
        </View>
      </View>

      {/* Floating Bottom Courier Controls (Di atas Floating Pill Dock) */}
      <View
        style={[
          styles.controlCard,
          { bottom: Math.max(insets.bottom + 82, 92) },
        ]}
      >
        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.restName} numberOfLines={1}>
              {order.restaurant_nama}
            </Text>
            <Text style={styles.subInfo}>
              {order.metode_bayar} • Tagihan {formatRupiah(order.total)}
            </Text>
          </View>
          <TouchableOpacity onPress={handleSendRealGps} style={styles.gpsIconBtn}>
            <MaterialIcons name="my-location" size={18} color={COLORS.ocean900} />
          </TouchableOpacity>
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSendNextLocation}
            style={styles.moveBtn}
          >
            <MaterialIcons name="navigation" size={16} color={COLORS.ocean900} />
            <Text style={styles.moveBtnText}>Update Posisi</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleCompleteDelivery}
            disabled={order.status === 'selesai'}
            style={[
              styles.doneBtn,
              order.status === 'selesai' && { backgroundColor: COLORS.emerald500 },
            ]}
          >
            <MaterialIcons name="check-circle" size={16} color={COLORS.onPrimary} />
            <Text style={styles.doneBtnText}>
              {order.status === 'selesai' ? 'Sudah Selesai' : 'Selesaikan Antar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface, position: 'relative' },
  topCard: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    ...SHADOWS.md,
  },
  topTag: { fontSize: 10, fontWeight: '800', color: COLORS.sky500 },
  topDest: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  distBadge: {
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  distText: { fontSize: 10, fontWeight: '800', color: COLORS.onPrimary },
  controlCard: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
    ...SHADOWS.lg,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  restName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  subInfo: { fontSize: 12, color: COLORS.textSecondary },
  gpsIconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRow: { flexDirection: 'row', gap: 8 },
  moveBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  moveBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.ocean900 },
  doneBtn: {
    flex: 1.2,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  doneBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingBottom: 100,
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center' },
  emptyBtn: {
    marginTop: 6,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
});
