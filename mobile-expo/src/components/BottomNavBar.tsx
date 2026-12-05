import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SHADOWS } from '../theme/tokens';
import { UserRole } from '../types/models';

export type MainTabKey =
  | 'home'
  | 'map'
  | 'cart'
  | 'orders'
  | 'profile'
  | 'admin_dash'
  | 'admin_approval'
  | 'admin_orders'
  | 'admin_account'
  | 'seller_partner'
  | 'seller_products'
  | 'seller_orders'
  | 'seller_account'
  | 'delivery_tasks'
  | 'delivery_nav'
  | 'delivery_account';

interface TabDef {
  key: MainTabKey;
  label: string;
  icon: keyof typeof MaterialIcons.glyphMap;
  badgeKey?: 'cart' | 'pending_orders' | 'pending_sellers';
}

const TABS_BY_ROLE: Record<UserRole, TabDef[]> = {
  customer: [
    { key: 'home', label: 'Beranda', icon: 'grid-view' },
    { key: 'map', label: 'Peta', icon: 'explore' },
    { key: 'cart', label: 'Troli', icon: 'shopping-bag', badgeKey: 'cart' },
    { key: 'orders', label: 'Lacak', icon: 'two-wheeler' },
    { key: 'profile', label: 'Akun', icon: 'person' },
  ],
  admin: [
    { key: 'admin_dash', label: 'Dashboard', icon: 'dashboard' },
    { key: 'admin_approval', label: 'Persetujuan', icon: 'verified-user', badgeKey: 'pending_sellers' },
    { key: 'admin_orders', label: 'Pesanan', icon: 'receipt-long', badgeKey: 'pending_orders' },
    { key: 'admin_account', label: 'Akun', icon: 'person' },
  ],
  seller: [
    { key: 'seller_partner', label: 'Usaha', icon: 'storefront' },
    { key: 'seller_products', label: 'Produk', icon: 'restaurant-menu' },
    { key: 'seller_orders', label: 'Pesanan', icon: 'receipt-long', badgeKey: 'pending_orders' },
    { key: 'seller_account', label: 'Akun', icon: 'person' },
  ],
  delivery: [
    { key: 'delivery_tasks', label: 'Tugas', icon: 'assignment', badgeKey: 'pending_orders' },
    { key: 'delivery_nav', label: 'Navigasi', icon: 'navigation' },
    { key: 'delivery_account', label: 'Akun', icon: 'person' },
  ],
};

interface BottomNavBarProps {
  role: UserRole;
  activeTab: MainTabKey;
  cartCount: number;
  pendingOrderCount?: number;
  pendingSellerCount?: number;
  onSelectTab: (tab: MainTabKey) => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  role,
  activeTab,
  cartCount,
  pendingOrderCount = 0,
  pendingSellerCount = 0,
  onSelectTab,
}) => {
  const insets = useSafeAreaInsets();
  const tabs = TABS_BY_ROLE[role] || TABS_BY_ROLE.customer;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom + 10, 14) }]}
    >
      <View style={styles.dock}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          const badgeCount =
            tab.badgeKey === 'cart'
              ? cartCount
              : tab.badgeKey === 'pending_orders'
              ? pendingOrderCount
              : tab.badgeKey === 'pending_sellers'
              ? pendingSellerCount
              : 0;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.85}
              onPress={() => onSelectTab(tab.key)}
              style={[styles.pillItem, isActive && styles.pillItemActive]}
            >
              <View style={styles.iconWrap}>
                <MaterialIcons
                  name={tab.icon}
                  size={21}
                  color={isActive ? COLORS.onPrimary : '#93C5FD'}
                />
                {badgeCount > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </Text>
                  </View>
                )}
              </View>
              {isActive && (
                <Text style={styles.activeLabel} numberOfLines={1}>
                  {tab.label}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 50,
    alignItems: 'center',
  },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: '#072E4D',
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.28)',
    ...SHADOWS.lg,
  },
  pillItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 13,
    borderRadius: RADIUS.full,
    gap: 6,
  },
  pillItemActive: {
    backgroundColor: COLORS.sky500,
    paddingHorizontal: 16,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.coral500,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#072E4D',
  },
  badgeText: {
    color: COLORS.onPrimary,
    fontSize: 9,
    fontWeight: '800',
  },
  activeLabel: {
    color: COLORS.onPrimary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.1,
  },
});
