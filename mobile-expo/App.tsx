import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BottomNavBar, MainTabKey } from './src/components/BottomNavBar';
import { LoginScreen } from './src/screens/LoginScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';

// Customer Screens
import { HomeScreen } from './src/screens/HomeScreen';
import { MapGisScreen } from './src/screens/MapGisScreen';
import { RestaurantDetailScreen } from './src/screens/RestaurantDetailScreen';
import { CartCheckoutScreen } from './src/screens/CartCheckoutScreen';
import { OrderTrackingScreen } from './src/screens/OrderTrackingScreen';
import { ProfileStatsScreen } from './src/screens/ProfileStatsScreen';

// Admin Screens (Jobdesk: Menyetujui Pendaftaran Seller)
import { AdminDashboardScreen } from './src/screens/AdminDashboardScreen';
import { AdminApprovalScreen } from './src/screens/AdminApprovalScreen';
import { AdminOrdersScreen } from './src/screens/AdminOrdersScreen';

// Seller Screens (Jobdesk: Daftar Partner Restaurwar & Jual Produk)
import { SellerPartnerScreen } from './src/screens/SellerPartnerScreen';
import { SellerProductsScreen } from './src/screens/SellerProductsScreen';

// Delivery Screens (Jobdesk: On/Off Kerja-Istirahat & Pilih Pesanan)
import { CourierTasksScreen } from './src/screens/CourierTasksScreen';
import { CourierNavigationScreen } from './src/screens/CourierNavigationScreen';
import { CourierAccountScreen } from './src/screens/CourierAccountScreen';

import { COLORS } from './src/theme/tokens';
import {
  CartItem,
  Coordinates,
  FoodMenu,
  Order,
  OrderStatus,
  Restaurant,
  SavedLocation,
  User,
  UserRole,
} from './src/types/models';
import { DEFAULT_BANDUNG_LOCATION } from './src/utils/gis';
import {
  clearSession,
  createOrderApi,
  deleteFoodOnServer,
  enrichRestaurantsWithGis,
  fetchOrdersApi,
  fetchRestaurantsApi,
  loadDeliveryWorkStatus,
  loadSavedLocations,
  loadSavedSession,
  saveDeliveryWorkStatus,
  saveRestaurantsLocal,
  saveSavedLocations,
  syncFoodToServer,
  syncRestaurantToServer,
  updateOrderApi,
  updateOrderTrackingApi,
} from './src/services/api';
import { SEED_ORDERS, SEED_RESTAURANTS, SEED_SAVED_LOCATIONS } from './src/data/seedBandung';

type AuthScreenMode = 'login' | 'register';

function getDefaultTabForRole(role: UserRole): MainTabKey {
  if (role === 'admin') return 'admin_dash';
  if (role === 'seller') return 'seller_partner';
  if (role === 'delivery') return 'delivery_tasks';
  return 'home';
}

function RestaurwarAppContent() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<AuthScreenMode>('login');

  const [activeTab, setActiveTab] = useState<MainTabKey>('home');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<number | null>(1);

  const [userCoords, setUserCoords] = useState<Coordinates>({
    latitude: DEFAULT_BANDUNG_LOCATION.latitude,
    longitude: DEFAULT_BANDUNG_LOCATION.longitude,
  });
  const [locationLabel, setLocationLabel] = useState(DEFAULT_BANDUNG_LOCATION.label);
  const [deliveryAddress, setDeliveryAddress] = useState(DEFAULT_BANDUNG_LOCATION.alamat);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>(SEED_SAVED_LOCATIONS);
  const [isDeliveryWorking, setIsDeliveryWorking] = useState(true);

  const [restaurants, setRestaurants] = useState<Restaurant[]>(
    enrichRestaurantsWithGis(SEED_RESTAURANTS, {
      latitude: DEFAULT_BANDUNG_LOCATION.latitude,
      longitude: DEFAULT_BANDUNG_LOCATION.longitude,
    })
  );
  const [isOffline, setIsOffline] = useState(true);
  const [orders, setOrders] = useState<Order[]>(SEED_ORDERS);
  const [cart, setCart] = useState<CartItem[]>([
    {
      food: SEED_RESTAURANTS[0].menus[0],
      restaurant_id: SEED_RESTAURANTS[0].restaurant_id,
      restaurant_nama: SEED_RESTAURANTS[0].nama,
      jumlah: 1,
    },
  ]);

  // Customer hanya melihat restoran yang sudah disetujui Admin
  const approvedRestaurants = useMemo(
    () => restaurants.filter((r) => r.approval_status === 'approved'),
    [restaurants]
  );

  const syncDataFromApi = useCallback(async (coords: Coordinates) => {
    const restRes = await fetchRestaurantsApi(coords);
    setRestaurants(
      restRes.data.map((r) => ({
        ...r,
        approval_status: r.approval_status || 'approved',
      }))
    );
    setIsOffline(restRes.isOffline);

    const ordList = await fetchOrdersApi();
    setOrders(ordList);
    if (ordList.length > 0) {
      setActiveOrderId((prev) => prev || ordList[0].order_id);
    }
  }, []);

  const detectRealGps = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coords = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
      };

      setUserCoords(coords);
      setRestaurants((prev) => enrichRestaurantsWithGis(prev, coords));
      try {
        const rev = await Location.reverseGeocodeAsync(coords);
        if (rev && rev[0]) {
          const r = rev[0];
          const shortLabel = [r.street || r.district, r.city || 'Bandung']
            .filter(Boolean)
            .join(', ');
          const fullAddr = [r.street, r.district, r.subregion, r.city]
            .filter(Boolean)
            .join(', ');
          if (shortLabel) setLocationLabel(shortLabel);
          if (fullAddr) setDeliveryAddress(fullAddr);
        }
      } catch {
        setLocationLabel(`GPS (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`);
      }
    } catch {
      // Tetap gunakan koordinat default Bandung
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [savedUser, locs, workState] = await Promise.all([
        loadSavedSession(),
        loadSavedLocations(),
        loadDeliveryWorkStatus(),
      ]);
      setSavedLocations(locs);
      setIsDeliveryWorking(workState);
      if (savedUser) {
        setUser(savedUser);
        setActiveTab(getDefaultTabForRole(savedUser.role));
      }
      await syncDataFromApi(userCoords);
      setBooting(false);
    })();
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedRestaurant) {
        setSelectedRestaurant(null);
        return true;
      }
      const defaultTab = user ? getDefaultTabForRole(user.role) : 'home';
      if (activeTab !== defaultTab) {
        setActiveTab(defaultTab);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selectedRestaurant, activeTab, user]);

  // ---- HANDLERS CUSTOMER: LOKASI DI MANA SAJA & SIMPAN ----
  const handleSelectSavedLocation = (loc: SavedLocation) => {
    const nextCoords = { latitude: loc.latitude, longitude: loc.longitude };
    setUserCoords(nextCoords);
    setLocationLabel(loc.label);
    setDeliveryAddress(loc.alamat);
    setRestaurants((prev) => enrichRestaurantsWithGis(prev, nextCoords));
  };

  const handleSaveNewLocation = async (loc: SavedLocation) => {
    const updated = [loc, ...savedLocations];
    setSavedLocations(updated);
    await saveSavedLocations(updated);
  };

  const handleDeleteSavedLocation = async (id: string) => {
    const updated = savedLocations.filter((l) => l.id !== id);
    setSavedLocations(updated);
    await saveSavedLocations(updated);
  };

  // ---- HANDLERS KERANJANG & CHECKOUT ----
  const handleAddToCart = (food: FoodMenu, rest: Restaurant, catatan?: string) => {
    setCart((prev) => {
      const hasOtherRestaurant = prev.length > 0 && prev[0].restaurant_id !== rest.restaurant_id;
      if (hasOtherRestaurant) {
        Alert.alert(
          'Ganti Restoran di Troli?',
          `Troli saat ini berisi menu dari ${prev[0].restaurant_nama}. Ganti dengan menu dari ${rest.nama}?`,
          [
            { text: 'Batal', style: 'cancel' },
            {
              text: 'Ganti',
              onPress: () => {
                setCart([
                  {
                    food,
                    restaurant_id: rest.restaurant_id,
                    restaurant_nama: rest.nama,
                    jumlah: 1,
                    catatan,
                  },
                ]);
              },
            },
          ]
        );
        return prev;
      }

      const existing = prev.find((c) => c.food.food_id === food.food_id);
      if (existing) {
        return prev.map((c) =>
          c.food.food_id === food.food_id
            ? { ...c, jumlah: c.jumlah + 1, catatan: catatan ?? c.catatan }
            : c
        );
      }
      return [
        ...prev,
        {
          food,
          restaurant_id: rest.restaurant_id,
          restaurant_nama: rest.nama,
          jumlah: 1,
          catatan,
        },
      ];
    });
  };

  const handleUpdateCartQty = (foodId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.food.food_id === foodId ? { ...c, jumlah: c.jumlah + delta } : c))
        .filter((c) => c.jumlah > 0)
    );
  };

  const handleConfirmCheckout = async (params: {
    restaurant: Restaurant;
    jarakKm: number;
    estimasiMenit: number;
    ongkir: number;
    biayaLayanan: number;
    subtotal: number;
    total: number;
    metodeBayar: string;
  }) => {
    if (!user) return;
    const createdOrder = await createOrderApi({
      user,
      restaurant: params.restaurant,
      alamat_pengiriman: deliveryAddress,
      customer_coords: userCoords,
      jarak_km: params.jarakKm,
      estimasi_menit: params.estimasiMenit,
      ongkir: params.ongkir,
      biaya_layanan: params.biayaLayanan,
      subtotal: params.subtotal,
      total: params.total,
      metode_bayar: params.metodeBayar,
      items: cart.map((c) => ({
        food_id: c.food.food_id,
        nama_makanan: c.food.nama_makanan,
        jumlah: c.jumlah,
        harga: c.food.harga,
        catatan: c.catatan,
      })),
    });

    setOrders((prev) => [createdOrder, ...prev.filter((o) => o.order_id !== createdOrder.order_id)]);
    setActiveOrderId(createdOrder.order_id);
    setCart([]);
    setSelectedRestaurant(null);
    setActiveTab('orders');

    Alert.alert(
      'Pesanan Berhasil Dibuat!',
      `Kode Pesanan: ${createdOrder.kode_order}\nMetode: ${params.metodeBayar}\nSeller akan memproses & Delivery siap mengantar.`
    );
  };

  const handleAdvanceOrderStatus = async (
    orderId: number,
    nextStatus: OrderStatus,
    nextCourierCoords: Coordinates
  ) => {
    const updated = await updateOrderTrackingApi(orderId, nextStatus, nextCourierCoords);
    setOrders(updated);
  };

  // ---- HANDLERS ADMIN: PERSETUJUAN SELLER ----
  const handleAdminApproveSeller = async (restaurantId: number) => {
    const target = restaurants.find((r) => r.restaurant_id === restaurantId);
    if (!target) return;
    const updatedRest: Restaurant = { ...target, approval_status: 'approved', is_open: true };
    await syncRestaurantToServer(updatedRest, false);
    const nextList = restaurants.map((r) =>
      r.restaurant_id === restaurantId ? updatedRest : r
    );
    setRestaurants(nextList);
    await saveRestaurantsLocal(nextList);
  };

  const handleAdminRejectSeller = async (restaurantId: number) => {
    const target = restaurants.find((r) => r.restaurant_id === restaurantId);
    if (!target) return;
    const updatedRest: Restaurant = { ...target, approval_status: 'rejected', is_open: false };
    await syncRestaurantToServer(updatedRest, false);
    const nextList = restaurants.map((r) =>
      r.restaurant_id === restaurantId ? updatedRest : r
    );
    setRestaurants(nextList);
    await saveRestaurantsLocal(nextList);
  };

  // ---- HANDLERS SELLER: DAFTAR PARTNER & JUAL PRODUK ----
  const handleSellerRegisterStore = async (rest: Restaurant) => {
    const serverId = await syncRestaurantToServer(rest, true);
    const savedRest: Restaurant = serverId ? { ...rest, restaurant_id: serverId } : rest;
    const nextList = enrichRestaurantsWithGis([savedRest, ...restaurants], userCoords);
    setRestaurants(nextList);
    await saveRestaurantsLocal(nextList);
  };

  const handleSellerToggleOpen = async (restaurantId: number) => {
    const target = restaurants.find((r) => r.restaurant_id === restaurantId);
    if (!target) return;
    const updatedRest: Restaurant = { ...target, is_open: !target.is_open };
    await syncRestaurantToServer(updatedRest, false);
    const nextList = restaurants.map((r) =>
      r.restaurant_id === restaurantId ? updatedRest : r
    );
    setRestaurants(nextList);
    await saveRestaurantsLocal(nextList);
  };

  const handleSellerSaveFood = async (restaurantId: number, food: FoodMenu, isNew: boolean) => {
    const serverFoodId = await syncFoodToServer(food, isNew);
    const savedFood = serverFoodId ? { ...food, food_id: serverFoodId } : food;
    const nextList = restaurants.map((r) => {
      if (r.restaurant_id !== restaurantId) return r;
      const menus = isNew
        ? [...r.menus, savedFood]
        : r.menus.map((m) => (m.food_id === savedFood.food_id ? savedFood : m));
      return { ...r, menus };
    });
    const enriched = enrichRestaurantsWithGis(nextList, userCoords);
    setRestaurants(enriched);
    await saveRestaurantsLocal(enriched);
  };

  const handleSellerDeleteFood = async (restaurantId: number, foodId: number) => {
    await deleteFoodOnServer(foodId);
    const nextList = restaurants.map((r) =>
      r.restaurant_id === restaurantId
        ? { ...r, menus: r.menus.filter((m) => m.food_id !== foodId) }
        : r
    );
    setRestaurants(nextList);
    await saveRestaurantsLocal(nextList);
  };

  const handleUpdateOrderStatus = async (orderId: number, nextStatus: OrderStatus) => {
    const updated = await updateOrderApi(orderId, { status: nextStatus });
    setOrders(updated);
  };

  // ---- HANDLERS DELIVERY: ON/OFF BEKERJA & PILIH ORDER ----
  const handleToggleDeliveryWorking = async (nextVal: boolean) => {
    setIsDeliveryWorking(nextVal);
    await saveDeliveryWorkStatus(nextVal);
  };

  const handleDeliveryTakeOrder = async (ord: Order) => {
    const updated = await updateOrderApi(ord.order_id, {
      status: 'diantar',
      courier_nama: user?.nama || ord.courier_nama,
      courier_location: { latitude: ord.restaurant_lat, longitude: ord.restaurant_lng },
    });
    setOrders(updated);
    setActiveOrderId(ord.order_id);
    setActiveTab('delivery_nav');
  };

  const handleDeliveryUpdateProgress = async (
    orderId: number,
    nextStatus: OrderStatus,
    courierCoords: Coordinates
  ) => {
    const updated = await updateOrderApi(orderId, {
      status: nextStatus,
      courier_location: courierCoords,
    });
    setOrders(updated);
  };

  // ---- AUTH HANDLERS ----
  const handleLoginOrRegisterSuccess = (u: User) => {
    setUser(u);
    setSelectedRestaurant(null);
    setActiveTab(getDefaultTabForRole(u.role));
    syncDataFromApi(userCoords);
  };

  const handleLogout = async () => {
    await clearSession();
    setUser(null);
    setSelectedRestaurant(null);
    setActiveTab('home');
    setAuthMode('login');
  };

  if (booting) {
    return (
      <View style={styles.bootWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Screen 1A & 1B: Login / Registrasi
  if (!user) {
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        {authMode === 'login' ? (
          <LoginScreen
            onLoginSuccess={handleLoginOrRegisterSuccess}
            onGoToRegister={() => setAuthMode('register')}
          />
        ) : (
          <RegisterScreen
            onRegisterSuccess={handleLoginOrRegisterSuccess}
            onBackToLogin={() => setAuthMode('login')}
          />
        )}
      </View>
    );
  }

  const cartBadgeCount = cart.reduce((acc, item) => acc + item.jumlah, 0);
  const pendingOrderCount = orders.filter((o) => o.status !== 'selesai').length;
  const pendingSellerCount = restaurants.filter((r) => r.approval_status === 'pending').length;

  // Screen 4 (Customer): Detail Restoran & Menu Makanan
  if (user.role === 'customer' && selectedRestaurant) {
    const freshRest =
      approvedRestaurants.find((r) => r.restaurant_id === selectedRestaurant.restaurant_id) ||
      selectedRestaurant;
    return (
      <View style={styles.root}>
        <StatusBar style="dark" />
        <RestaurantDetailScreen
          restaurant={freshRest}
          cart={cart}
          onBack={() => setSelectedRestaurant(null)}
          onOpenOnMap={() => {
            setSelectedRestaurant(null);
            setActiveTab('map');
          }}
          onAddToCart={handleAddToCart}
          onUpdateCartQty={handleUpdateCartQty}
          onGoToCart={() => {
            setSelectedRestaurant(null);
            setActiveTab('cart');
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={styles.screenArea}>
        {/* ===================== ROLE: CUSTOMER ===================== */}
        {user.role === 'customer' && activeTab === 'home' && (
          <HomeScreen
            restaurants={approvedRestaurants}
            locationLabel={locationLabel}
            userCoords={userCoords}
            savedLocations={savedLocations}
            isOffline={isOffline}
            onRefreshGps={detectRealGps}
            onSelectSavedLocation={handleSelectSavedLocation}
            onSaveNewLocation={handleSaveNewLocation}
            onDeleteSavedLocation={handleDeleteSavedLocation}
            onOpenMapTab={() => setActiveTab('map')}
            onOpenRestaurant={(r) => setSelectedRestaurant(r)}
          />
        )}

        {user.role === 'customer' && activeTab === 'map' && (
          <MapGisScreen
            restaurants={approvedRestaurants}
            userCoords={userCoords}
            onRefreshGps={detectRealGps}
            onOpenRestaurant={(r) => setSelectedRestaurant(r)}
          />
        )}

        {user.role === 'customer' && activeTab === 'cart' && (
          <CartCheckoutScreen
            cart={cart}
            restaurants={approvedRestaurants}
            deliveryAddress={deliveryAddress}
            deliveryCoords={userCoords}
            savedLocations={savedLocations}
            onRefreshGps={detectRealGps}
            onSelectSavedLocation={handleSelectSavedLocation}
            onSaveNewLocation={handleSaveNewLocation}
            onDeleteSavedLocation={handleDeleteSavedLocation}
            onUpdateCartQty={handleUpdateCartQty}
            onExploreRestaurants={() => setActiveTab('home')}
            onConfirmCheckout={handleConfirmCheckout}
          />
        )}

        {user.role === 'customer' && activeTab === 'orders' && (
          <OrderTrackingScreen
            orders={orders}
            activeOrderId={activeOrderId}
            onSelectOrder={(id) => setActiveOrderId(id)}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onExploreRestaurants={() => setActiveTab('home')}
          />
        )}

        {user.role === 'customer' && activeTab === 'profile' && (
          <ProfileStatsScreen
            user={user}
            restaurants={approvedRestaurants}
            orders={orders}
            onOpenOrderTracking={(orderId) => {
              setActiveOrderId(orderId);
              setActiveTab('orders');
            }}
            onSyncServer={() => syncDataFromApi(userCoords)}
            onLogout={handleLogout}
          />
        )}

        {/* ===================== ROLE: ADMIN ===================== */}
        {user.role === 'admin' && activeTab === 'admin_dash' && (
          <AdminDashboardScreen
            restaurants={restaurants}
            orders={orders}
            centerCoords={userCoords}
            onGoToApproval={() => setActiveTab('admin_approval')}
            onGoToOrders={() => setActiveTab('admin_orders')}
          />
        )}

        {user.role === 'admin' && activeTab === 'admin_approval' && (
          <AdminApprovalScreen
            restaurants={restaurants}
            onApproveSeller={handleAdminApproveSeller}
            onRejectSeller={handleAdminRejectSeller}
          />
        )}

        {user.role === 'admin' && activeTab === 'admin_orders' && (
          <AdminOrdersScreen
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {user.role === 'admin' && activeTab === 'admin_account' && (
          <ProfileStatsScreen
            user={user}
            restaurants={restaurants}
            orders={orders}
            onOpenOrderTracking={() => setActiveTab('admin_orders')}
            onSyncServer={() => syncDataFromApi(userCoords)}
            onLogout={handleLogout}
          />
        )}

        {/* ===================== ROLE: SELLER ===================== */}
        {user.role === 'seller' && activeTab === 'seller_partner' && (
          <SellerPartnerScreen
            user={user}
            restaurants={restaurants}
            onRegisterPartnerStore={handleSellerRegisterStore}
            onToggleOpen={handleSellerToggleOpen}
            onGoToProducts={() => setActiveTab('seller_products')}
          />
        )}

        {user.role === 'seller' && activeTab === 'seller_products' && (
          <SellerProductsScreen
            user={user}
            restaurants={restaurants}
            onSaveFood={handleSellerSaveFood}
            onDeleteFood={handleSellerDeleteFood}
          />
        )}

        {user.role === 'seller' && activeTab === 'seller_orders' && (
          <AdminOrdersScreen
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}

        {user.role === 'seller' && activeTab === 'seller_account' && (
          <ProfileStatsScreen
            user={user}
            restaurants={restaurants}
            orders={orders}
            onOpenOrderTracking={() => setActiveTab('seller_orders')}
            onSyncServer={() => syncDataFromApi(userCoords)}
            onLogout={handleLogout}
          />
        )}

        {/* ===================== ROLE: DELIVERY ===================== */}
        {user.role === 'delivery' && activeTab === 'delivery_tasks' && (
          <CourierTasksScreen
            orders={orders}
            isWorking={isDeliveryWorking}
            onToggleWorking={handleToggleDeliveryWorking}
            onTakeAndNavigateOrder={handleDeliveryTakeOrder}
            onOpenNavigation={(orderId) => {
              setActiveOrderId(orderId);
              setActiveTab('delivery_nav');
            }}
          />
        )}

        {user.role === 'delivery' && activeTab === 'delivery_nav' && (
          <CourierNavigationScreen
            orders={orders}
            activeOrderId={activeOrderId}
            onUpdateCourierProgress={handleDeliveryUpdateProgress}
            onGoToTasks={() => setActiveTab('delivery_tasks')}
          />
        )}

        {user.role === 'delivery' && activeTab === 'delivery_account' && (
          <CourierAccountScreen
            user={user}
            orders={orders}
            onLogout={handleLogout}
          />
        )}
      </View>

      <BottomNavBar
        role={user.role}
        activeTab={activeTab}
        cartCount={cartBadgeCount}
        pendingOrderCount={pendingOrderCount}
        pendingSellerCount={pendingSellerCount}
        onSelectTab={(tab) => setActiveTab(tab)}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RestaurwarAppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  screenArea: {
    flex: 1,
  },
  bootWrap: {
    flex: 1,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
