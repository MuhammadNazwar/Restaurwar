import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { User, UserRole } from '../types/models';
import { DEFAULT_BANDUNG_LOCATION } from '../utils/gis';
import { registerApi } from '../services/api';

interface RegisterScreenProps {
  onRegisterSuccess: (user: User) => void;
  onBackToLogin: () => void;
}

const ROLES: { key: UserRole; label: string }[] = [
  { key: 'customer', label: 'Customer' },
  { key: 'seller', label: 'Seller' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'admin', label: 'Admin' },
];

export const RegisterScreen: React.FC<RegisterScreenProps> = ({
  onRegisterSuccess,
  onBackToLogin,
}) => {
  const insets = useSafeAreaInsets();
  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('customer');
  const [alamat, setAlamat] = useState(DEFAULT_BANDUNG_LOCATION.alamat);
  const [coords, setCoords] = useState({
    latitude: DEFAULT_BANDUNG_LOCATION.latitude,
    longitude: DEFAULT_BANDUNG_LOCATION.longitude,
  });
  const [detectingGps, setDetectingGps] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleDetectGps = async () => {
    setDetectingGps(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin GPS Ditolak', 'Menggunakan koordinat default Kota Bandung.');
        setDetectingGps(false);
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      setCoords({ latitude: lat, longitude: lng });

      try {
        const rev = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (rev && rev[0]) {
          const r = rev[0];
          const formatted = [r.street, r.district, r.city || 'Kota Bandung'].filter(Boolean).join(', ');
          if (formatted) setAlamat(formatted);
        }
      } catch {
        setAlamat(`Lokasi GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
      }
    } catch {
      Alert.alert('GPS Tidak Tersedia', 'Koordinat default Kota Bandung tetap digunakan.');
    }
    setDetectingGps(false);
  };

  const handleRegister = async () => {
    if (!nama.trim() || !email.trim() || password.length < 6) {
      Alert.alert('Validasi', 'Nama lengkap, email, dan kata sandi (min 6 karakter) wajib diisi.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Validasi', 'Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setSubmitting(true);
    const res = await registerApi({
      nama,
      email,
      password,
      role,
      alamat_default: alamat,
      latitude: coords.latitude,
      longitude: coords.longitude,
    });
    setSubmitting(false);
    if (res.ok && res.user) {
      Alert.alert('Akun Terdaftar', `Selamat datang di Restaurwar, ${res.user.nama}!`);
      onRegisterSuccess(res.user);
    } else {
      Alert.alert('Gagal Mendaftar', res.message || 'Silakan coba lagi.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top + 10, 20) }]}>
        <TouchableOpacity onPress={onBackToLogin} style={styles.backPill}>
          <MaterialIcons name="arrow-back" size={19} color={COLORS.ocean900} />
          <Text style={styles.backText}>Kembali</Text>
        </TouchableOpacity>
        <Text style={styles.stepPill}>AKUN BARU</Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ gap: 4 }}>
          <Text style={styles.title}>Gabung ke Restaurwar</Text>
          <Text style={styles.subtitle}>
            Lengkapi identitas &amp; titik GPS Anda di Kota Bandung.
          </Text>
        </View>

        {/* Bento GPS Card (Dark Ocean) */}
        <View style={styles.gpsBento}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.gpsBentoLabel}>TITIK KOORDINAT GPS</Text>
            <Text style={styles.gpsBentoAddr} numberOfLines={1}>
              {alamat}
            </Text>
            <Text style={styles.gpsBentoCoords}>
              {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleDetectGps}
            disabled={detectingGps}
            style={styles.gpsRefreshBtn}
          >
            {detectingGps ? (
              <ActivityIndicator size="small" color={COLORS.onPrimary} />
            ) : (
              <MaterialIcons name="my-location" size={20} color={COLORS.onPrimary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="person-outline" size={18} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={nama}
                onChangeText={setNama}
                placeholder="Nama lengkap Anda"
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Username / Email</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="alternate-email" size={18} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="nama@rastaurwar.id"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Kata Sandi</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="lock-outline" size={18} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Minimal 6 karakter"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Konfirmasi Kata Sandi</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="lock-outline" size={18} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Ulangi kata sandi"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Hak Akses</Text>
            <View style={styles.roleRow}>
              {ROLES.map((item) => {
                const active = role === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => setRole(item.key)}
                    style={[styles.roleChip, active && styles.roleChipActive]}
                  >
                    <Text style={[styles.roleChipText, active && styles.roleChipTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleRegister}
            disabled={submitting}
            style={styles.ctaBtn}
          >
            {submitting ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <>
                <Text style={styles.ctaText}>Daftar &amp; Mulai Pesan</Text>
                <View style={styles.ctaArrow}>
                  <MaterialIcons name="check" size={18} color={COLORS.onPrimary} />
                </View>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: 12,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  backText: { fontSize: 12, fontWeight: '700', color: COLORS.ocean900 },
  stepPill: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.sky500,
    letterSpacing: 0.8,
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    gap: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  gpsBento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.ocean900,
    borderRadius: RADIUS.lg,
    padding: 16,
    ...SHADOWS.sm,
  },
  gpsBentoLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.sky400,
    letterSpacing: 0.8,
  },
  gpsBentoAddr: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  gpsBentoCoords: {
    fontSize: 11,
    color: COLORS.sky100,
    fontWeight: '600',
  },
  gpsRefreshBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    gap: 14,
    ...SHADOWS.sm,
  },
  fieldGroup: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceLow,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    height: 46,
  },
  input: { flex: 1, fontSize: 13, color: COLORS.textPrimary },
  roleRow: { flexDirection: 'row', gap: 8 },
  roleChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceLow,
    alignItems: 'center',
  },
  roleChipActive: {
    backgroundColor: COLORS.ocean900,
    borderColor: COLORS.ocean900,
  },
  roleChipText: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  roleChipTextActive: { color: COLORS.onPrimary },
  ctaBtn: {
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 22,
    paddingRight: 8,
    marginTop: 6,
  },
  ctaText: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  ctaArrow: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky500,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
