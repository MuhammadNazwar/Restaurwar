import React, { useEffect, useState } from 'react';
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
import { LeafletGisMap } from '../components/LeafletGisMap';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, Order, OrderStatus } from '../types/models';
import { fetchOsrmRoute, formatRupiah } from '../utils/gis';

interface OrderTrackingScreenProps {
  orders: Order[];
  activeOrderId: number | null;
  onSelectOrder: (orderId: number) => void;
  onAdvanceOrderStatus: (orderId: number, nextStatus: OrderStatus, nextCourierCoords: Coordinates) => void;
  onExploreRestaurants: () => void;
}

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'diterima', label: 'Diterima' },
  { key: 'dimasak', label: 'Dimasak' },
  { key: 'diantar', label: 'Diantar' },
  { key: 'selesai', label: 'Tiba' },
];

const STATUS_INDEX: Record<OrderStatus, number> = {
  diterima: 0,
  dimasak: 1,
  siap: 1,
  diantar: 2,
  selesai: 3,
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  diterima: 'Diterima',
  dimasak: 'Dimasak',
  siap: 'Siap Diambil',
  diantar: 'Diantar',
  selesai: 'Selesai',
};

export const OrderTrackingScreen: React.FC<OrderTrackingScreenProps> = ({
  orders,
  activeOrderId,
  onSelectOrder,
  onAdvanceOrderStatus,
  onExploreRestaurants,
}) => {
  const insets = useSafeAreaInsets();
  const order = orders.find((o) => o.order_id === activeOrderId) || orders[0] || null;

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [routeDistKm, setRouteDistKm] = useState<number>(order?.jarak_km ?? 1.2);
  const [routeDurMin, setRouteDurMin] = useState<number>(order?.estimasi_menit ?? 11);
  const [progressFraction, setProgressFraction] = useState<number>(0.45);
  const [courierPin, setCourierPin] = useState<Coordinates | null>(order?.courier_location ?? null);

  useEffect(() => {
    if (!order) return;
    let mounted = true;
    const initProgress =
      order.status === 'diterima'
        ? 0
        : order.status === 'dimasak' || order.status === 'siap'
        ? 0.1
        : order.status === 'diantar'
        ? 0.5
        : 1;
    setProgressFraction(initProgress);

    fetchOsrmRoute(
      { latitude: order.restaurant_lat, longitude: order.restaurant_lng },
      { latitude: order.customer_lat, longitude: order.customer_lng }
    ).then((res) => {
      if (!mounted) return;
      setRouteCoords(res.coords);
      setRouteDistKm(res.distanceKm);
      setRouteDurMin(res.durationMin);
      const idx = Math.min(res.coords.length - 1, Math.round(initProgress * (res.coords.length - 1)));
      const pt = res.coords[idx];
      setCourierPin({ latitude: pt[0], longitude: pt[1] });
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
      <View style={styles.root}>
        <View style={styles.emptyWrap}>
          <MaterialIcons name="two-wheeler" size={48} color={COLORS.sky500} />
          <Text style={styles.emptyTitle}>Belum Ada Pengantaran Aktif</Text>
          <Text style={styles.emptySub}>
            Buat pesanan makanan dulu untuk melacak rute jalan OSRM dan pergerakan kurir.
          </Text>
          <TouchableOpacity onPress={onExploreRestaurants} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Mulai Pesan</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const currentIdx = STATUS_INDEX[order.status];
  const progressPct = Math.round(((currentIdx + 1) / 4) * 100);
  const remainingKm =
    order.status === 'selesai'
      ? 0
      : Math.max(0.1, Number((routeDistKm * (1 - progressFraction)).toFixed(1)));
  const remainingMin =
    order.status === 'selesai'
      ? 0
      : Math.max(1, Math.round(routeDurMin * (1 - progressFraction)));

  const handleSimulateCourierMove = () => {
    const coords =
      routeCoords.length >= 2
        ? routeCoords
        : [
            [order.restaurant_lat, order.restaurant_lng] as [number, number],
            [order.customer_lat, order.customer_lng] as [number, number],
          ];

    let nextFraction = progressFraction;
    let nextStatus: OrderStatus = order.status;

    if (order.status === 'diterima') {
      nextStatus = 'dimasak';
      nextFraction = 0.1;
    } else if (order.status === 'dimasak' || order.status === 'siap') {
      nextStatus = 'diantar';
      nextFraction = 0.45;
    } else if (order.status === 'diantar' && progressFraction < 0.78) {
      nextStatus = 'diantar';
      nextFraction = 0.8;
    } else if (order.status === 'diantar') {
      nextStatus = 'selesai';
      nextFraction = 1;
    } else {
      nextStatus = 'diantar';
      nextFraction = 0.35;
    }

    const ptIdx = Math.min(coords.length - 1, Math.round(nextFraction * (coords.length - 1)));
    const nextCoords: Coordinates = {
      latitude: coords[ptIdx][0],
      longitude: coords[ptIdx][1],
    };

    setProgressFraction(nextFraction);
    setCourierPin(nextCoords);
    onAdvanceOrderStatus(order.order_id, nextStatus, nextCoords);
  };

  return (
    <View style={styles.root}>
      {/* Full-Height Interactive Tracking Map */}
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
          name: 'Lokasi Anda',
        }}
        courierPin={courierPin}
      />

      {/* Floating Top Header & Order Switcher */}
      <View style={[styles.floatingTop, { top: Math.max(insets.top + 8, 18) }]}>
        <View style={styles.topCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.topOrderCode}>{order.kode_order}</Text>
            <Text style={styles.topRestName} numberOfLines={1}>
              {order.restaurant_nama}
            </Text>
          </View>
          <View style={styles.etaBadge}>
            <MaterialIcons name="schedule" size={14} color={COLORS.sky400} />
            <Text style={styles.etaBadgeText}>
              {order.status === 'selesai' ? 'Tiba' : `${remainingMin} mnt • ${remainingKm} km`}
            </Text>
          </View>
        </View>

        {orders.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {orders.slice(0, 6).map((o) => {
              const active = o.order_id === order.order_id;
              return (
                <TouchableOpacity
                  key={o.order_id}
                  onPress={() => onSelectOrder(o.order_id)}
                  style={[styles.orderPill, active && styles.orderPillActive]}
                >
                  <Text style={[styles.orderPillText, active && styles.orderPillTextActive]}>
                    {o.kode_order} • {STATUS_LABEL[o.status]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Floating Bottom Tracking Card (Di atas Floating Pill Dock) */}
      <View
        style={[
          styles.floatingBottomCard,
          { bottom: Math.max(insets.bottom + 82, 92) },
        ]}
      >
        {/* Linear Progress Bar + 4 Compact Labels */}
        <View style={{ gap: 6 }}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
          <View style={styles.stepLabelRow}>
            {STEPS.map((st, idx) => {
              const reached = idx <= currentIdx;
              return (
                <Text
                  key={st.key}
                  style={[styles.stepTxt, reached && styles.stepTxtActive]}
                >
                  {st.label}
                </Text>
              );
            })}
          </View>
        </View>

        {/* Signature Dark Ocean Courier Banner */}
        <View style={styles.courierBanner}>
          <Image source={{ uri: order.courier_foto }} style={styles.courierImg} />
          <View style={{ flex: 1 }}>
            <Text style={styles.courierName} numberOfLines={1}>
              {order.courier_nama}
            </Text>
            <Text style={styles.courierSub} numberOfLines={1}>
              {order.courier_plat} • {formatRupiah(order.total)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Hubungi Kurir', `Menghubungi ${order.courier_nama} (${order.courier_telp})...`)
            }
            style={styles.courierBtn}
          >
            <MaterialIcons name="phone" size={17} color={COLORS.onPrimary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Chat Kurir', `${order.courier_nama}: "Pesanan sedang diantar menuju lokasi Anda!"`)
            }
            style={styles.courierBtn}
          >
            <MaterialIcons name="chat" size={17} color={COLORS.onPrimary} />
          </TouchableOpacity>
        </View>

        {/* Action Button */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleSimulateCourierMove}
          style={styles.simBtn}
        >
          <MaterialIcons name="play-circle-filled" size={19} color={COLORS.onPrimary} />
          <Text style={styles.simBtnText}>
            {order.status === 'selesai'
              ? 'Ulangi Simulasi Pergerakan Kurir'
              : 'Simulasi Gerak Kurir / Lanjut Status'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface, position: 'relative' },
  floatingTop: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    gap: 8,
  },
  topCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    ...SHADOWS.md,
  },
  topOrderCode: { fontSize: 10, fontWeight: '800', color: COLORS.sky500 },
  topRestName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  etaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  etaBadgeText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
  orderPill: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  orderPillActive: {
    backgroundColor: COLORS.ocean900,
    borderColor: COLORS.ocean900,
  },
  orderPillText: { fontSize: 11, fontWeight: '700', color: COLORS.textPrimary },
  orderPillTextActive: { color: COLORS.onPrimary },
  floatingBottomCard: {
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
  progressTrack: {
    height: 6,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceLow,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky500,
  },
  stepLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepTxt: { fontSize: 10, fontWeight: '600', color: COLORS.textSecondary },
  stepTxtActive: { color: COLORS.ocean900, fontWeight: '800' },
  courierBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.ocean900,
    borderRadius: RADIUS.lg,
    padding: 10,
  },
  courierImg: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.sky400,
  },
  courierName: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
  courierSub: { fontSize: 11, color: COLORS.sky100 },
  courierBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(14, 165, 233, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  simBtn: {
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky500,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  simBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingBottom: 100,
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  emptySub: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
  emptyBtn: {
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADIUS.full,
  },
  emptyBtnText: { fontSize: 13, fontWeight: '800', color: COLORS.onPrimary },
});
