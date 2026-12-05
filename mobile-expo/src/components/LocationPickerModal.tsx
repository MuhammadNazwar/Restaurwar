import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletGisMap } from './LeafletGisMap';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { Coordinates, SavedLocation } from '../types/models';

interface LocationPickerModalProps {
  visible: boolean;
  currentCoords: Coordinates;
  savedLocations: SavedLocation[];
  onClose: () => void;
  onRefreshGps: () => void;
  onSelectLocation: (loc: SavedLocation) => void;
  onSaveNewLocation: (loc: SavedLocation) => void;
  onDeleteLocation: (id: string) => void;
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  visible,
  currentCoords,
  savedLocations,
  onClose,
  onRefreshGps,
  onSelectLocation,
  onSaveNewLocation,
  onDeleteLocation,
}) => {
  const insets = useSafeAreaInsets();
  const [pickedCoords, setPickedCoords] = useState<Coordinates>(currentCoords);
  const [labelInput, setLabelInput] = useState('');
  const [alamatInput, setAlamatInput] = useState('');

  const handleApplyAndSave = () => {
    const finalLabel = labelInput.trim() || 'Lokasi Tersimpan';
    const finalAlamat =
      alamatInput.trim() ||
      `Titik Peta (${pickedCoords.latitude.toFixed(4)}, ${pickedCoords.longitude.toFixed(4)})`;

    const newLoc: SavedLocation = {
      id: 'loc-' + Date.now(),
      label: finalLabel,
      alamat: finalAlamat,
      latitude: pickedCoords.latitude,
      longitude: pickedCoords.longitude,
    };
    onSaveNewLocation(newLoc);
    onSelectLocation(newLoc);
    setLabelInput('');
    setAlamatInput('');
    onClose();
    Alert.alert('Lokasi Disimpan & Diterapkan', `"${finalLabel}" berhasil disimpan ke daftar titik lokasi Anda.`);
  };

  const handleApplyOnly = () => {
    onSelectLocation({
      id: 'temp-' + Date.now(),
      label: labelInput.trim() || 'Titik Peta Pilihan',
      alamat:
        alamatInput.trim() ||
        `Titik Peta (${pickedCoords.latitude.toFixed(4)}, ${pickedCoords.longitude.toFixed(4)})`,
      latitude: pickedCoords.latitude,
      longitude: pickedCoords.longitude,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={[styles.header, { paddingTop: Math.max(insets.top + 10, 20) }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerSub}>ATUR TITIK LOKASI DI MANA SAJA</Text>
            <Text style={styles.headerTitle}>Ketuk Peta &amp; Simpan Titik</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <MaterialIcons name="close" size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Peta Interaktif: Customer bisa ketuk di mana saja */}
        <View style={styles.mapBox}>
          <LeafletGisMap
            mode="picker"
            userCoords={pickedCoords}
            interactive
            onPickLocation={(c) => setPickedCoords(c)}
          />
          <TouchableOpacity
            onPress={() => {
              onRefreshGps();
              setPickedCoords(currentCoords);
            }}
            style={styles.gpsFab}
          >
            <MaterialIcons name="my-location" size={18} color={COLORS.onPrimary} />
            <Text style={styles.gpsFabText}>GPS Saya</Text>
          </TouchableOpacity>
          <View style={styles.coordChip}>
            <Text style={styles.coordChipText}>
              {pickedCoords.latitude.toFixed(5)}, {pickedCoords.longitude.toFixed(5)}
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={[
            styles.body,
            { paddingBottom: Math.max(insets.bottom + 18, 24) },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Form Simpan Titik Baru */}
          <View style={styles.saveBox}>
            <Text style={styles.sectionTitle}>Simpan Titik Lokasi Ini</Text>
            <TextInput
              style={styles.input}
              value={labelInput}
              onChangeText={setLabelInput}
              placeholder="Nama Lokasi (misal: Rumah, Kos, Kantor, Kampus)"
              placeholderTextColor={COLORS.textSecondary}
            />
            <TextInput
              style={styles.input}
              value={alamatInput}
              onChangeText={setAlamatInput}
              placeholder="Detail Alamat / Patokan (opsional)"
              placeholderTextColor={COLORS.textSecondary}
            />
            <View style={styles.btnRow}>
              <TouchableOpacity onPress={handleApplyOnly} style={styles.btnSoft}>
                <Text style={styles.btnSoftText}>Pakai Saja</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleApplyAndSave} style={styles.btnPrimary}>
                <MaterialIcons name="bookmark-add" size={16} color={COLORS.onPrimary} />
                <Text style={styles.btnPrimaryText}>Simpan &amp; Terapkan</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Daftar Titik Lokasi Tersimpan */}
          <View style={{ gap: 8 }}>
            <Text style={styles.sectionTitle}>
              Lokasi Tersimpan ({savedLocations.length})
            </Text>
            {savedLocations.map((loc) => (
              <View key={loc.id} style={styles.savedRow}>
                <TouchableOpacity
                  style={styles.savedMain}
                  onPress={() => {
                    onSelectLocation(loc);
                    onClose();
                  }}
                >
                  <MaterialIcons name="bookmark" size={18} color={COLORS.sky500} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.savedLabel}>{loc.label}</Text>
                    <Text style={styles.savedAddr} numberOfLines={1}>
                      {loc.alamat}
                    </Text>
                    <Text style={styles.savedCoord}>
                      {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                    </Text>
                  </View>
                </TouchableOpacity>
                {savedLocations.length > 1 && (
                  <TouchableOpacity
                    onPress={() => onDeleteLocation(loc.id)}
                    style={styles.delBtn}
                  >
                    <MaterialIcons name="delete-outline" size={17} color={COLORS.rose500} />
                  </TouchableOpacity>
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: 10,
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerSub: { fontSize: 10, fontWeight: '800', color: COLORS.sky500, letterSpacing: 0.8 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.textPrimary },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBox: { height: 240, position: 'relative' },
  gpsFab: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.ocean900,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    ...SHADOWS.sm,
  },
  gpsFabText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimary },
  coordChip: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  coordChipText: { fontSize: 11, fontWeight: '800', color: COLORS.ocean900 },
  body: { padding: SPACING.lg, gap: 16 },
  saveBox: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
    ...SHADOWS.sm,
  },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textPrimary },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  btnSoft: {
    flex: 0.9,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSoftText: { fontSize: 12, fontWeight: '800', color: COLORS.ocean900 },
  btnPrimary: {
    flex: 1.3,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  btnPrimaryText: { fontSize: 12, fontWeight: '800', color: COLORS.onPrimary },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 11,
  },
  savedMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  savedLabel: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  savedAddr: { fontSize: 11, color: COLORS.textSecondary },
  savedCoord: { fontSize: 10, fontWeight: '600', color: COLORS.ocean700 },
  delBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.rose100,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
