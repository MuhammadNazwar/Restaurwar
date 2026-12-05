import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from '../components/LeafletGisMap';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, Restaurant } from '../types/models';
import { fetchOsrmRoute } from '../utils/gis';

interface MapGisScreenProps {
  restaurants: Restaurant[];
  userCoords: Coordinates;
  onRefreshGps: () => void;
  onOpenRestaurant: (restaurant: Restaurant) => void;
}

const RADIUS_RAIL = [
  { label: 'All', km: 0 },
  { label: '1k', km: 1 },
  { label: '2k', km: 2 },
  { label: '3k', km: 3 },
  { label: '5k', km: 5 },
];

export const MapGisScreen: React.FC<MapGisScreenProps> = ({
  restaurants,
  userCoords,
  onRefreshGps,
  onOpenRestaurant,
}) => {
  const insets = useSafeAreaInsets();
  const [searchText, setSearchText] = useState('');
  const [radiusKm, setRadiusKm] = useState<number>(3);
  const [selectedId, setSelectedId] = useState<number | null>(restaurants[0]?.restaurant_id ?? null);
  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);
  const [routeInfo, setRouteInfo] = useState<{ km: number; min: number } | null>(null);
  const [loadingRouteId, setLoadingRouteId] = useState<number | null>(null);
  const [recenterSignal, setRecenterSignal] = useState(0);

  const visibleRestaurants = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return restaurants.filter((r) => {
      const inRadius = radiusKm === 0 || (r.distance_km ?? 0) <= radiusKm;
      const matchQ =
        !q || r.nama.toLowerCase().includes(q) || r.kategori.toLowerCase().includes(q);
      return inRadius && matchQ;
    });
  }, [restaurants, radiusKm, searchText]);

  const selectedRestaurant = useMemo(() => {
    return (
      visibleRestaurants.find((r) => r.restaurant_id === selectedId) ||
      visibleRestaurants[0] ||
      restaurants[0] ||
      null
    );
  }, [visibleRestaurants, restaurants, selectedId]);

  useEffect(() => {
    setRouteCoords([]);
    setRouteInfo(null);
  }, [selectedRestaurant?.restaurant_id, radiusKm]);

  const handleShowRoute = async (rest: Restaurant) => {
    setSelectedId(rest.restaurant_id);
    setLoadingRouteId(rest.restaurant_id);
    const res = await fetchOsrmRoute(userCoords, {
      latitude: rest.latitude,
      longitude: rest.longitude,
    });
    setRouteCoords(res.coords);
    setRouteInfo({ km: res.distanceKm, min: res.durationMin });
    setLoadingRouteId(null);
  };

  return (
    <View style={styles.root}>
      {/* Full-Screen OpenStreetMap Interactive Canvas */}
      <LeafletGisMap
        mode="explore"
        userCoords={userCoords}
        restaurants={visibleRestaurants}
        selectedRestaurantId={selectedRestaurant?.restaurant_id ?? null}
        radiusKm={radiusKm}
        routeCoords={routeCoords}
        recenterSignal={recenterSignal}
        onSelectRestaurant={(id) => setSelectedId(id)}
      />

      {/* Floating Top Pill Search & GPS Recenter */}
      <View style={[styles.topBar, { top: Math.max(insets.top + 10, 18) }]}>
        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={19} color={COLORS.ocean700} />
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Cari restoran di peta Bandung..."
            placeholderTextColor={COLORS.textSecondary}
          />
          <View style={styles.countTag}>
            <Text style={styles.countTagText}>{visibleRestaurants.length}</Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => {
            onRefreshGps();
            setRecenterSignal((n) => n + 1);
          }}
          style={styles.recenterFab}
        >
          <MaterialIcons name="my-location" size={20} color={COLORS.onPrimary} />
        </TouchableOpacity>
      </View>

      {/* Signature Vertical Radius Rail (Sisi Kanan Peta) */}
      <View style={[styles.verticalRail, { top: Math.max(insets.top + 72, 82) }]}>
        <Text style={styles.railHeading}>KM</Text>
        {RADIUS_RAIL.map((opt) => {
          const active = radiusKm === opt.km;
          return (
            <TouchableOpacity
              key={opt.label}
              activeOpacity={0.85}
              onPress={() => setRadiusKm(opt.km)}
              style={[styles.railBtn, active && styles.railBtnActive]}
            >
              <Text style={[styles.railBtnText, active && styles.railBtnTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Floating Route Info Banner (muncul saat Rute OSRM aktif) */}
      {routeInfo && selectedRestaurant && (
        <View style={[styles.routeBanner, { top: Math.max(insets.top + 66, 74) }]}>
          <MaterialIcons name="alt-route" size={16} color={COLORS.sky400} />
          <Text style={styles.routeBannerText} numberOfLines={1}>
            Rute OSRM: {routeInfo.km} km • {routeInfo.min} mnt
          </Text>
        </View>
      )}

      {/* Horizontal Swipeable Restaurant Carousel (Di atas Floating Pill Dock) */}
      <View
        style={[
          styles.carouselWrap,
          { bottom: Math.max(insets.bottom + 82, 92) },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.carouselContent}
        >
          {visibleRestaurants.map((rest) => {
            const isSelected = rest.restaurant_id === selectedRestaurant?.restaurant_id;
            const isLoadingThis = loadingRouteId === rest.restaurant_id;
            return (
              <TouchableOpacity
                key={rest.restaurant_id}
                activeOpacity={0.92}
                onPress={() => setSelectedId(rest.restaurant_id)}
                style={[styles.carouselCard, isSelected && styles.carouselCardActive]}
              >
                <View style={styles.cardTopRow}>
                  <Image source={{ uri: rest.foto_url }} style={styles.cardThumb} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={styles.cardBadgeLine}>
                      <View style={styles.distChip}>
                        <Text style={styles.distChipText}>
                          {(rest.distance_km ?? 0).toFixed(2)} km
                        </Text>
                      </View>
                      <View style={styles.starRow}>
                        <MaterialIcons name="star" size={13} color={COLORS.coral500} />
                        <Text style={styles.starText}>{rest.rating.toFixed(1)}</Text>
                      </View>
                    </View>
                    <Text style={styles.cardName} numberOfLines={1}>
                      {rest.nama}
                    </Text>
                    <Text style={styles.cardAddr} numberOfLines={1}>
                      {rest.kategori} • ~{rest.est_minutes} mnt
                    </Text>
                  </View>
                </View>

                <View style={styles.cardBtnRow}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => handleShowRoute(rest)}
                    style={styles.routeBtn}
                  >
                    {isLoadingThis ? (
                      <ActivityIndicator size="small" color={COLORS.ocean900} />
                    ) : (
                      <>
                        <MaterialIcons name="directions" size={15} color={COLORS.ocean900} />
                        <Text style={styles.routeBtnText}>Rute OSRM</Text>
                      </>
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => onOpenRestaurant(rest)}
                    style={styles.menuBtn}
                  >
                    <Text style={styles.menuBtnText}>Buka Menu →</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface, position: 'relative' },
  topBar: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.md,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  countTag: {
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  countTagText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  recenterFab: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md,
  },
  verticalRail: {
    position: 'absolute',
    right: SPACING.lg,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: RADIUS.full,
    paddingVertical: 8,
    paddingHorizontal: 5,
    gap: 5,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.md,
  },
  railHeading: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.6,
  },
  railBtn: {
    width: 36,
    height: 32,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtnActive: {
    backgroundColor: COLORS.ocean900,
  },
  railBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  railBtnTextActive: {
    color: COLORS.onPrimary,
  },
  routeBanner: {
    position: 'absolute',
    left: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    ...SHADOWS.md,
  },
  routeBannerText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  carouselWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
  },
  carouselContent: {
    paddingHorizontal: SPACING.lg,
    gap: 12,
  },
  carouselCard: {
    width: 286,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: RADIUS.xl,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 13,
    gap: 10,
    ...SHADOWS.lg,
  },
  carouselCardActive: {
    borderColor: COLORS.sky500,
    borderWidth: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardThumb: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
  },
  cardBadgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  distChip: {
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  distChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.ocean900,
  },
  starRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  starText: { fontSize: 11, fontWeight: '800', color: COLORS.textPrimary },
  cardName: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  cardAddr: { fontSize: 11, color: COLORS.textSecondary },
  cardBtnRow: { flexDirection: 'row', gap: 8 },
  routeBtn: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  routeBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  menuBtn: {
    flex: 1.15,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBtnText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
});
