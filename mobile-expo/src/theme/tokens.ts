// Design System Tokens — Restaurwar ("Ocean Sky Culinary")
// 100% konsisten dengan desain Google Stitch (Screen 1A – Screen 7)

export const COLORS = {
  // Primary — Biru Laut (Deep Ocean)
  ocean900: '#0A3D62',
  ocean700: '#125B8C',
  primary: '#0A3D62',
  primaryHover: '#125B8C',
  onPrimary: '#FFFFFF',

  // Secondary — Biru Langit (Sky Cerulean)
  sky500: '#0EA5E9',
  sky400: '#38BDF8',
  sky100: '#E0F2FE',
  secondary: '#0EA5E9',
  primaryContainer: '#E0F2FE',
  onPrimaryContainer: '#0A3D62',

  // Accent Kuliner — Warm Coral (digunakan hemat & profesional)
  coral500: '#F97316',
  coral100: '#FFEDE6',
  accent: '#F97316',
  onAccent: '#341100',

  // Semantik Status
  emerald500: '#10B981',
  emerald100: '#D1FAE5',
  onSuccess: '#002114',
  amber500: '#F59E0B',
  amber100: '#FEF3C7',
  rose500: '#EF4444',
  rose100: '#FEE2E2',

  // Netral & Permukaan
  surface: '#F8FAFC',
  card: '#FFFFFF',
  surfaceLow: '#F1F5F9',
  surfaceContainer: '#E2E8F0',
  border: '#E2E8F0',
  outline: '#CBD5E1',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: '#0A3D62',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#0A3D62',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0A3D62',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
} as const;
