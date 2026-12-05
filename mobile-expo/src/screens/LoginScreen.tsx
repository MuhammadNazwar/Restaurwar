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
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/tokens';
import { User, UserRole } from '../types/models';
import { loginApi } from '../services/api';

interface LoginScreenProps {
  onLoginSuccess: (user: User) => void;
  onGoToRegister: () => void;
}

const ROLE_PRESETS: {
  key: UserRole;
  label: string;
  desc: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  email: string;
  pass: string;
}[] = [
  {
    key: 'customer',
    label: 'Customer',
    desc: 'Beli & Lokasi',
    icon: 'person',
    email: 'Customer@rastaurwar.id',
    pass: 'Customer130305',
  },
  {
    key: 'admin',
    label: 'Admin',
    desc: 'Setujui Seller',
    icon: 'verified-user',
    email: 'Admin@rastaurwar.id',
    pass: 'Admin130305',
  },
  {
    key: 'seller',
    label: 'Seller',
    desc: 'Partner & Menu',
    icon: 'storefront',
    email: 'Seller@rastaurwar.id',
    pass: 'Seller130305',
  },
  {
    key: 'delivery',
    label: 'Delivery',
    desc: 'Antar Order',
    icon: 'two-wheeler',
    email: 'Delivery@rastaurwar.id',
    pass: 'Delivery130305',
  },
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onGoToRegister }) => {
  const insets = useSafeAreaInsets();
  const [selectedRole, setSelectedRole] = useState<UserRole>('customer');
  const [email, setEmail] = useState('Customer@rastaurwar.id');
  const [password, setPassword] = useState('Customer130305');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSelectRole = (role: UserRole) => {
    setSelectedRole(role);
    const preset = ROLE_PRESETS.find((r) => r.key === role);
    if (preset) {
      setEmail(preset.email);
      setPassword(preset.pass);
    }
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Form Belum Lengkap', 'Masukkan username dan password terlebih dahulu.');
      return;
    }
    setLoading(true);
    const res = await loginApi(email, password, selectedRole);
    setLoading(false);
    if (res.ok && res.user) {
      onLoginSuccess(res.user);
    } else {
      Alert.alert('Gagal Masuk', res.message || 'Username atau password tidak sesuai.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.decoCircleLarge} pointerEvents="none" />
      <View style={styles.decoCircleSmall} pointerEvents="none" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 20, 40),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandSection}>
          <View style={styles.brandPill}>
            <View style={styles.brandDotIcon}>
              <MaterialIcons name="explore" size={16} color={COLORS.onPrimary} />
            </View>
            <Text style={styles.brandPillText}>RESTAURWAR • BANDUNG GIS</Text>
          </View>

          <Text style={styles.headline}>
            Kuliner Bandung,{'\n'}
            <Text style={styles.headlineAccent}>Dipetakan Presisi.</Text>
          </Text>
          <Text style={styles.subHeadline}>
            Platform pemesanan makanan berbasis GIS untuk Customer, Seller Partner, Admin, dan Delivery.
          </Text>
        </View>

        {/* 4 Role Selector Grid (2x2) */}
        <View style={{ gap: 8 }}>
          <Text style={styles.sectionMiniLabel}>PILIH ROLE AKSES</Text>
          <View style={styles.roleGrid}>
            {ROLE_PRESETS.map((r) => {
              const active = selectedRole === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  activeOpacity={0.85}
                  onPress={() => handleSelectRole(r.key)}
                  style={[styles.roleCard, active && styles.roleCardActive]}
                >
                  <View style={[styles.roleIconWrap, active && styles.roleIconWrapActive]}>
                    <MaterialIcons
                      name={r.icon}
                      size={18}
                      color={active ? COLORS.onPrimary : COLORS.ocean900}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.roleTitle, active && styles.roleTitleActive]}>
                      {r.label}
                    </Text>
                    <Text style={[styles.roleDesc, active && styles.roleDescActive]}>
                      {r.desc}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Form Card */}
        <View style={styles.formCard}>
          <View style={{ gap: 6 }}>
            <Text style={styles.inputLabel}>Username / Email</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="alternate-email" size={19} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Customer@rastaurwar.id"
                placeholderTextColor={COLORS.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.inputLabel}>Kata Sandi</Text>
            <View style={styles.inputBox}>
              <MaterialIcons name="lock-outline" size={19} color={COLORS.ocean700} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Masukkan kata sandi"
                placeholderTextColor={COLORS.textSecondary}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <MaterialIcons
                  name={showPassword ? 'visibility' : 'visibility-off'}
                  size={19}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={handleSubmit}
            disabled={loading}
            style={styles.ctaBtn}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.onPrimary} />
            ) : (
              <>
                <Text style={styles.ctaText}>Masuk ke Restaurwar</Text>
                <View style={styles.ctaArrowCircle}>
                  <MaterialIcons name="arrow-forward" size={18} color={COLORS.onPrimary} />
                </View>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerMuted}>Pengguna baru? </Text>
          <TouchableOpacity onPress={onGoToRegister}>
            <Text style={styles.footerAction}>Buat Akun Sekarang</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surface, position: 'relative' },
  decoCircleLarge: {
    position: 'absolute',
    top: -90,
    right: -75,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(14, 165, 233, 0.14)',
  },
  decoCircleSmall: {
    position: 'absolute',
    top: 40,
    right: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(10, 61, 98, 0.08)',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'space-between',
    gap: 18,
  },
  brandSection: { gap: 8 },
  brandPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 14,
    borderRadius: RADIUS.full,
    ...SHADOWS.sm,
  },
  brandDotIcon: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.ocean900,
    letterSpacing: 0.7,
  },
  headline: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textPrimary,
    lineHeight: 34,
    letterSpacing: -0.5,
    marginTop: 4,
  },
  headlineAccent: { color: COLORS.sky500 },
  subHeadline: { fontSize: 12, lineHeight: 18, color: COLORS.textSecondary },
  sectionMiniLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.8,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  roleCard: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: 11,
    ...SHADOWS.sm,
  },
  roleCardActive: {
    backgroundColor: COLORS.ocean900,
    borderColor: COLORS.ocean900,
  },
  roleIconWrap: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.sky100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleIconWrapActive: { backgroundColor: COLORS.sky500 },
  roleTitle: { fontSize: 13, fontWeight: '800', color: COLORS.textPrimary },
  roleTitleActive: { color: COLORS.onPrimary },
  roleDesc: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '600' },
  roleDescActive: { color: COLORS.sky100 },
  formCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    gap: 14,
    ...SHADOWS.md,
  },
  inputLabel: { fontSize: 12, fontWeight: '700', color: COLORS.textPrimary },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: { flex: 1, fontSize: 13, fontWeight: '500', color: COLORS.textPrimary },
  ctaBtn: {
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.ocean900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 22,
    paddingRight: 8,
    marginTop: 4,
    ...SHADOWS.md,
  },
  ctaText: { fontSize: 14, fontWeight: '800', color: COLORS.onPrimary },
  ctaArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.sky500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerMuted: { fontSize: 13, color: COLORS.textSecondary },
  footerAction: { fontSize: 13, fontWeight: '800', color: COLORS.sky500 },
});
