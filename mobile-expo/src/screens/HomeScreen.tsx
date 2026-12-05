import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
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
import { LocationPickerModal } from '../components/LocationPickerModal';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, Restaurant, SavedLocation } from '../types/models';
import { formatRupiahSingkat } from '../utils/gis';

interface HomeScreenProps {
  restaurants: Restaurant[];
  locationLabel: string;
  userCoords: Coordinates;
  savedLocations: SavedLocation[];
  isOffline: boolean;
  onRefreshGps: () => void;
  onSelectSavedLocation: (loc: SavedLocation) => void;
  onSaveNewLocation: (loc: SavedLocation) => void;
  onDeleteSavedLocation: (id: string) => void;
  onOpenMapTab: () => void;
  onOpenRestaurant: (restaurant: Restaurant) => void;
}

const CATEGORY_TILES: {
  key: string;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { key: 'Semua', label: 'Semua', icon: 'apps' },
  { key: 'Sunda', label: 'Sunda', icon: 'rice-bowl' },
  { key: 'Bakso & Mie', label: 'Mie/Bakso', icon: 'ramen-dining' },
  { key: 'Sate', label: 'Sate', icon: 'outdoor-grill' },
  { key: 'Jajanan', label: 'Jajanan', icon: 'bakery-dining' },
  { key: 'Ayam', label: 'Ayam', icon: 'set-meal' },
  { key: 'Jepang', label: 'Jepang', icon: 'bento' },
  { key: 'Western', label: 'Western', icon: 'lunch-dining' },
  { key: 'Kopi', label: 'Kopi', icon: 'local-cafe' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  restaurants,
  locationLabel,
  userCoords,
  savedLocations,
  isOffline,
  onRefreshGps,
  onSelectSavedLocation,
  onSaveNewLocation,
  onDeleteSavedLocation,
  onOpenMapTab,
  onOpenRestaurant,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [locationModalVisible, setLocationModalVisible] = useState(false);

  const nearbyCount3Km = useMemo(
    () => restaurants.filter((r) => (r.distance_km ?? 99) <= 3).length,
    [restaurants]
  );

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((r) => {
      const matchCat =
        selectedCategory === 'Semua' ||
        r.kategori.toLowerCase() === selectedCategory.toLowerCase();
      if (!matchCat) return false;
      if (!q) return true;
      const inRest =
        r.nama.toLowerCase().includes(q) ||
        r.kategori.toLowerCase().includes(q) ||
        r.alamat.toLowerCase().includes(q);
      const inMenu = r.menus.some((m) => m.nama_makanan.toLowerCase().includes(q));
      return inRest || inMenu;
    });
  }, [restaurants, searchQuery, selectedCategory]);

  const featuredNearest = useMemo(
    () => [...restaurants].sort((a, b) => (a.distance_km ?? 99) - (b.distance_km ?? 99)).slice(0, 4),
    [restaurants]
  );

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 12, 24),
            paddingBottom: 108, // Ruang untuk Floating Pill Dock
          },
        ]}
      >
        {/* Minimalist Light Top Header (Bukan blok biru standar!) */}
        <View style={styles.topHeader}>
          <View>
            <Text style={styles.brandMini}>RESTAURWAR BANDUNG</Text>
            <Text style={styles.greetingTitle}>Mau makan apa hari ini?</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setLocationModalVisible(true)}
            style={styles.gpsPillBtn}
          >
            <MaterialIcons name="gps-fixed" size={15} color={COLORS.sky500} />
            <Text style={styles.gpsPillText} numberOfLines={1}>
              {locationLabel.split(',')[0]}
            </Text>
            <MaterialIcons name="expand-more" size={16} color={COLORS.ocean900} />
          </TouchableOpacity>
        </View>

        {/* Pill Search Bar */}
        <View style={styles.searchPill}>
          <MaterialIcons name="search" size={20} color={COLORS.ocean700} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cari nasi timbel, batagor, ramen, bakso..."
            placeholderTextColor={COLORS.textSecondary}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="close" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Bento Summary Row — 2 Kartu Bersebelahan (Signature Gaya A) */}
        <View style={styles.bentoRow}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={onOpenMapTab}
            style={{ flex: 1.45 }}
          >
            <LinearGradient
              colors={[COLORS.ocean900, '#0D527F']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.bentoPrimary}
            >
              <View style={styles.bentoTopLine}>
                <View style={styles.bentoRadarIcon}>
                  <MaterialIcons name="radar" size={18} color={COLORS.sky400} />
                </View>
                <Text style={styles.bentoTag}>RADAR GIS 3 KM</Text>
              </View>
              <Text style={styles.bentoBigNum}>{nearbyCount3Km} Restoran</Text>
              <Text style={styles.bentoSub}>Terdeteksi di sekitar lokasi GPS Anda</Text>
              <View style={styles.bentoLinkRow}>
                <Text style={styles.bentoLinkText}>Buka Peta Interaktif</Text>
                <MaterialIcons name="arrow-forward" size={14} color={COLORS.sky400} />
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.bentoSecondary}>
            <View style={styles.promoPill}>
              <Text style={styles.promoPillText}>FREE ONGKIR</Text>
            </View>
            <Text style={styles.bentoSecTitle}>Radius &lt; 0.5 km</Text>
            <Text style={styles.bentoSecSub}>
              {isOffline ? 'Cache Lokal Aktif' : 'MySQL & OSRM Live'}
            </Text>
            <TouchableOpacity onPress={onRefreshGps} style={styles.bentoGpsMiniBtn}>
              <MaterialIcons name="my-location" size={13} color={COLORS.onPrimary} />
              <Text style={styles.bentoGpsMiniText}>Refresh GPS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Category Icon Tiles (Squircle Grid Horizontal) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catTileRow}
        >
          {CATEGORY_TILES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                activeOpacity={0.85}
                onPress={() => setSelectedCategory(cat.key)}
                style={styles.catTileWrap}
              >
                <View style={[styles.catSquircle, active && styles.catSquircleActive]}>
                  <MaterialIcons
                    name={cat.icon}
                    size={22}
                    color={active ? COLORS.onPrimary : COLORS.ocean900}
                  />
                </View>
                <Text style={[styles.catLabel, active && styles.catLabelActive]} numberOfLines={1}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Section 1: Pilihan Terdekat (Full-Photo Poster Cards) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Pilihan Terdekat (Haversine)</Text>
              <Text style={styles.sectionCaption}>Diurutkan otomatis dari titik GPS Anda</Text>
            </View>
            <TouchableOpacity onPress={onOpenMapTab} style={styles.seeMapBtn}>
              <Text style={styles.seeMapText}>Peta →</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.posterList}
          >
            {featuredNearest.map((rest) => (
              <TouchableOpacity
                key={rest.restaurant_id}
                activeOpacity={0.9}
                onPress={() => onOpenRestaurant(rest)}
                style={styles.posterCard}
              >
                <Image source={{ uri: rest.foto_url }} style={styles.posterImg} />
                <LinearGradient
                  colors={['rgba(7,46,77,0.08)', 'rgba(7,46,77,0.88)']}
                  style={styles.posterGradient}
                />
                <View style={styles.posterTopBadges}>
                  <View style={styles.posterDistPill}>
                    <MaterialIcons name="near-me" size={11} color={COLORS.onPrimary} />
                    <Text style={styles.posterDistText}>
                      {(rest.distance_km ?? 0).toFixed(1)} km
                    </Text>
                  </View>
                  <View style={styles.posterStarPill}>
                    <MaterialIcons name="star" size={12} color={COLORS.coral500} />
                    <Text style={styles.posterStarText}>{rest.rating.toFixed(1)}</Text>
                  </View>
                </View>

                <View style={styles.posterBottom}>
                  <Text style={styles.posterCat}>{rest.kategori.toUpperCase()}</Text>
                  <Text style={styles.posterName} numberOfLines={1}>
                    {rest.nama}
                  </Text>
                  <Text style={styles.posterMeta}>
                    {rest.est_minutes} mnt • Mulai {formatRupiahSingkat(rest.min_harga ?? 20000)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Section 2: Eksplorasi Kota Bandung (2-Column Editorial Grid!) */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Eksplorasi Kota Bandung</Text>
            <Text style={styles.countPill}>{filteredRestaurants.length} Tempat</Text>
          </View>

          {filteredRestaurants.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialIcons name="search-off" size={28} color={COLORS.textSecondary} />
              <Text style={styles.emptyText}>Tidak ada restoran sesuai kata kunci.</Text>
            </View>
          ) : (
            <View style={styles.gridTwoCol}>
              {filteredRestaurants.map((rest) => (
                <TouchableOpacity
                  key={rest.restaurant_id}
                  activeOpacity={0.88}
                  onPress={() => onOpenRestaurant(rest)}
                  style={styles.gridCard}
                >
                  <View style={styles.gridImgWrap}>
                    <Image source={{ uri: rest.foto_url }} style={styles.gridImg} />
                    <View style={styles.gridDistBadge}>
                      <Text style={styles.gridDistText}>
                        {(rest.distance_km ?? 0).toFixed(1)} km
                      </Text>
                    </View>
                  </View>
                  <View style={styles.gridBody}>
                    <View style={styles.gridTopRow}>
                      <Text style={styles.gridCat} numberOfLines={1}>
                        {rest.kategori}
                      </Text>
                      <View style={styles.gridRatingRow}>
                        <MaterialIcons name="star" size={12} color={COLORS.coral500} />
                        <Text style={styles.gridRatingText}>{rest.rating.toFixed(1)}</Text>
                      </View>
                    </View>
                    <Text style={styles.gridName} numberOfLines={2}>
                      {rest.nama}
                    </Text>
                    <Text style={styles.gridMeta} numberOfLines={1}>
                      {rest.est_minutes} mnt • {rest.menus.length} menu
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Pilih & Simpan Titik Lokasi di Mana Saja */}
      <LocationPickerModal
        visible={locationModalVisible}
        currentCoords={userCoords}
        savedLocations={savedLocations}
        onClose={() => setLocationModalVisible(false)}
        onRefreshGps={onRefreshGps}
        onSelectLocation={onSelectSavedLocation}
        onSaveNewLocation={onSaveNewLocation}
        onDeleteLocation={onDeleteSavedLocation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: 18,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandMini: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.sky500,
    letterSpacing: 1,
  },
  greetingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  gpsPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 148,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  gpsPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ocean900,
    flexShrink: 1,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    height: 46,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bentoPrimary: {
    borderRadius: RADIUS.xl,
    padding: 15,
    gap: 4,
    justifyContent: 'space-between',
    minHeight: 136,
    ...SHADOWS.md,
  },
  bentoTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bentoRadarIcon: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoTag: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.sky400,
    letterSpacing: 0.7,
  },
  bentoBigNum: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.onPrimary,
    marginTop: 4,
  },
  bentoSub: {
    fontSize: 11,
    color: COLORS.sky100,
    lineHeight: 15,
  },
  bentoLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  bentoLinkText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.sky400,
  },
  bentoSecondary: {
    flex: 1,
    backgroundColor: COLORS.sky100,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    padding: 13,
    justifyContent: 'space-between',
    minHeight: 136,
  },
  promoPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.coral500,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  promoPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.onPrimary,
  },
  bentoSecTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.ocean900,
    marginTop: 4,
  },
  bentoSecSub: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.ocean700,
  },
  bentoGpsMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: COLORS.ocean900,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: RADIUS.full,
    marginTop: 6,
  },
  bentoGpsMiniText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  catTileRow: {
    gap: 12,
    paddingVertical: 2,
  },
  catTileWrap: {
    alignItems: 'center',
    width: 60,
    gap: 6,
  },
  catSquircle: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  catSquircleActive: {
    backgroundColor: COLORS.ocean900,
    borderColor: COLORS.ocean900,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catLabelActive: {
    color: COLORS.ocean900,
    fontWeight: '800',
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  sectionCaption: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  seeMapBtn: {
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  seeMapText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.ocean900,
  },
  countPill: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ocean700,
    backgroundColor: COLORS.sky100,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  posterList: {
    gap: 12,
  },
  posterCard: {
    width: 220,
    height: 185,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: COLORS.ocean900,
    ...SHADOWS.md,
  },
  posterImg: {
    width: '100%',
    height: '100%',
  },
  posterGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  posterTopBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  posterDistPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.sky500,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  posterDistText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.onPrimary,
  },
  posterStarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  posterStarText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  posterBottom: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    gap: 2,
  },
  posterCat: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.sky400,
    letterSpacing: 0.8,
  },
  posterName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.onPrimary,
  },
  posterMeta: {
    fontSize: 11,
    color: COLORS.sky100,
  },
  gridTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.sm,
  },
  gridImgWrap: {
    position: 'relative',
    height: 108,
    width: '100%',
  },
  gridImg: {
    width: '100%',
    height: '100%',
  },
  gridDistBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(10, 61, 98, 0.88)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  gridDistText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.onPrimary,
  },
  gridBody: {
    padding: 10,
    gap: 4,
  },
  gridTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gridCat: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.sky500,
    flex: 1,
  },
  gridRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  gridRatingText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  gridName: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 17,
  },
  gridMeta: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  emptyBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyText: { fontSize: 13, color: COLORS.textSecondary },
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
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detectGpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.sky100,
    padding: 12,
    borderRadius: RADIUS.md,
  },
  detectGpsTitle: { fontSize: 13, fontWeight: '700', color: COLORS.ocean900 },
  detectGpsSub: { fontSize: 11, color: COLORS.ocean700 },
  presetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetLabel: { fontSize: 13, fontWeight: '700', color: COLORS.textPrimary },
  presetAddr: { fontSize: 11, color: COLORS.textSecondary },
});
