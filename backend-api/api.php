<?php
/**
 * ============================================================================
 * RESTAURWAR GIS REST API BACKEND (PHP 8 + PDO MySQL - LARAGON)
 * Mendukung aplikasi Android React Native (Expo Go) + CORS penuh
 * Fitur: Auth, Haversine Nearest Restaurant, Radius 1-5km, Menu, Order, Tracking, Statistik
 * ============================================================================
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/config/database.php';

$pdo = getRestaurwarPDO();
if (!$pdo) {
    http_response_code(503);
    echo json_encode([
        'status'  => 'offline',
        'message' => 'MySQL Laragon belum aktif. Aplikasi Expo akan menggunakan mode offline/cache lokal.',
    ]);
    exit;
}

/**
 * Rumus Haversine: Menghitung jarak garis lurus (km) antara dua titik koordinat (WGS84)
 */
function haversineKm(float $lat1, float $lng1, float $lat2, float $lng2): float
{
    $R = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLng = deg2rad($lng2 - $lng1);
    $a = sin($dLat / 2) * sin($dLat / 2)
       + cos(deg2rad($lat1)) * cos(deg2rad($lat2))
       * sin($dLng / 2) * sin($dLng / 2);
    $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
    return round($R * $c, 2);
}

$action = $_GET['action'] ?? 'health';
$raw    = file_get_contents('php://input');
$body   = json_decode($raw, true);
if (!is_array($body)) {
    $body = $_POST ?: [];
}

try {
    // ------------------------------------------------------------------------
    // 1. HEALTH CHECK
    // ------------------------------------------------------------------------
    if ($action === 'health') {
        $restCount = (int) $pdo->query("SELECT COUNT(*) FROM restaurants")->fetchColumn();
        $foodCount = (int) $pdo->query("SELECT COUNT(*) FROM foods")->fetchColumn();
        echo json_encode([
            'status'      => 'success',
            'app'         => 'Restaurwar GIS API',
            'city'        => 'Kota Bandung',
            'restaurants' => $restCount,
            'foods'       => $foodCount,
            'timestamp'   => date('c'),
        ]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 2. LOGIN PENGGUNA
    // ------------------------------------------------------------------------
    if ($action === 'login') {
        $email    = trim((string) ($body['email'] ?? ''));
        $password = trim((string) ($body['password'] ?? ''));

        if ($email === '' || $password === '') {
            echo json_encode(['status' => 'error', 'message' => 'Username/email dan password wajib diisi.']);
            exit;
        }

        // Kredensial baku 4 Role Restaurwar
        $fixedAccounts = [
            'customer@rastaurwar.id' => [
                'password' => 'Customer130305',
                'user' => [
                    'user_id' => 1,
                    'nama' => 'Customer Restaurwar',
                    'email' => 'Customer@rastaurwar.id',
                    'role' => 'customer',
                    'alamat_default' => 'Jl. Karapitan No. 116, Kel. Cikawao, Kec. Lengkong, Kota Bandung',
                    'latitude' => -6.9281,
                    'longitude' => 107.6152,
                ],
            ],
            'admin@rastaurwar.id' => [
                'password' => 'Admin130305',
                'user' => [
                    'user_id' => 2,
                    'nama' => 'Admin Restaurwar',
                    'email' => 'Admin@rastaurwar.id',
                    'role' => 'admin',
                    'alamat_default' => 'Jl. Braga No. 10, Kota Bandung',
                    'latitude' => -6.9178,
                    'longitude' => 107.6093,
                ],
            ],
            'seller@rastaurwar.id' => [
                'password' => 'Seller130305',
                'user' => [
                    'user_id' => 3,
                    'nama' => 'Seller Partner',
                    'email' => 'Seller@rastaurwar.id',
                    'role' => 'seller',
                    'alamat_default' => 'Jl. Karapitan No. 98, Kota Bandung',
                    'latitude' => -6.92785,
                    'longitude' => 107.61432,
                ],
            ],
            'delivery@rastaurwar.id' => [
                'password' => 'Delivery130305',
                'user' => [
                    'user_id' => 4,
                    'nama' => 'Delivery Partner',
                    'email' => 'Delivery@rastaurwar.id',
                    'role' => 'delivery',
                    'alamat_default' => 'Jl. Veteran No. 15, Kota Bandung',
                    'latitude' => -6.9219,
                    'longitude' => 107.6138,
                ],
            ],
        ];

        $emailLower = strtolower($email);
        if (isset($fixedAccounts[$emailLower])) {
            if ($password === $fixedAccounts[$emailLower]['password']) {
                echo json_encode(['status' => 'success', 'user' => $fixedAccounts[$emailLower]['user']]);
                exit;
            }
            echo json_encode(['status' => 'error', 'message' => 'Password salah! Periksa huruf besar/kecil password Anda.']);
            exit;
        }

        $stmt = $pdo->prepare("SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1");
        $stmt->execute([$emailLower]);
        $user = $stmt->fetch();

        if ($user && password_verify($password, $user['password_hash'])) {
            unset($user['password_hash']);
            echo json_encode(['status' => 'success', 'user' => $user]);
            exit;
        }

        echo json_encode(['status' => 'error', 'message' => 'Username/email atau kata sandi tidak sesuai.']);
        exit;
    }

    // ------------------------------------------------------------------------
    // 3. REGISTRASI AKUN BARU
    // ------------------------------------------------------------------------
    if ($action === 'register') {
        $nama   = trim((string) ($body['nama'] ?? ''));
        $email  = trim((string) ($body['email'] ?? ''));
        $pass   = trim((string) ($body['password'] ?? ''));
        $role   = in_array($body['role'] ?? 'customer', ['customer', 'admin', 'seller', 'delivery'], true)
            ? $body['role']
            : 'customer';
        $alamat = trim((string) ($body['alamat_default'] ?? 'Jl. Karapitan No. 116, Kota Bandung'));
        $lat    = (float) ($body['latitude'] ?? -6.9281);
        $lng    = (float) ($body['longitude'] ?? 107.6152);

        if ($nama === '' || $email === '' || strlen($pass) < 6) {
            echo json_encode(['status' => 'error', 'message' => 'Nama, email, dan kata sandi (min 6 karakter) wajib diisi.']);
            exit;
        }

        $cek = $pdo->prepare("SELECT user_id FROM users WHERE email = ? LIMIT 1");
        $cek->execute([$email]);
        if ($cek->fetch()) {
            echo json_encode(['status' => 'error', 'message' => 'Email sudah terdaftar. Silakan masuk.']);
            exit;
        }

        $hash = password_hash($pass, PASSWORD_BCRYPT);
        $ins  = $pdo->prepare("
            INSERT INTO users (nama, email, password_hash, role, alamat_default, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $ins->execute([$nama, $email, $hash, $role, $alamat, $lat, $lng]);
        $newId = (int) $pdo->lastInsertId();

        $uStmt = $pdo->prepare("SELECT user_id, nama, email, role, alamat_default, latitude, longitude FROM users WHERE user_id = ?");
        $uStmt->execute([$newId]);
        echo json_encode(['status' => 'success', 'user' => $uStmt->fetch()]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 4. DAFTAR RESTORAN + HAVERSINE DISTANCE & FILTER RADIUS (1-5 KM)
    // ------------------------------------------------------------------------
    if ($action === 'restaurants') {
        $userLat  = isset($_GET['lat']) ? (float) $_GET['lat'] : -6.9281;
        $userLng  = isset($_GET['lng']) ? (float) $_GET['lng'] : 107.6152;
        $radiusKm = isset($_GET['radius']) && $_GET['radius'] !== 'all' ? (float) $_GET['radius'] : 0;
        $kategori = trim((string) ($_GET['kategori'] ?? ''));
        $query    = strtolower(trim((string) ($_GET['q'] ?? '')));

        $rows = $pdo->query("SELECT * FROM restaurants ORDER BY restaurant_id ASC")->fetchAll();
        $foodsAll = $pdo->query("SELECT * FROM foods WHERE is_available = 1 ORDER BY food_id ASC")->fetchAll();
        $foodsByRest = [];
        foreach ($foodsAll as $f) {
            $foodsByRest[(int) $f['restaurant_id']][] = $f;
        }

        $result = [];
        foreach ($rows as $r) {
            $rId  = (int) $r['restaurant_id'];
            $dist = haversineKm($userLat, $userLng, (float) $r['latitude'], (float) $r['longitude']);
            $estMin = max(6, (int) round($dist * 4.5 + 6));
            $menus = $foodsByRest[$rId] ?? [];

            if ($radiusKm > 0 && $dist > $radiusKm) {
                continue;
            }
            if ($kategori !== '' && strtolower($kategori) !== 'semua' && strcasecmp($r['kategori'], $kategori) !== 0) {
                continue;
            }
            if ($query !== '') {
                $haystack = strtolower($r['nama'] . ' ' . $r['kategori'] . ' ' . $r['alamat']);
                foreach ($menus as $m) {
                    $haystack .= ' ' . strtolower($m['nama_makanan']);
                }
                if (strpos($haystack, $query) === false) {
                    continue;
                }
            }

            $minHarga = count($menus) > 0 ? min(array_column($menus, 'harga')) : 15000;
            $r['restaurant_id'] = $rId;
            $r['rating']        = (float) $r['rating'];
            $r['latitude']      = (float) $r['latitude'];
            $r['longitude']     = (float) $r['longitude'];
            $r['is_open']       = (bool) $r['is_open'];
            $r['distance_km']   = $dist;
            $r['est_minutes']   = $estMin;
            $r['min_harga']     = (int) $minHarga;
            $r['menu_count']    = count($menus);
            $r['menus']         = $menus;
            $result[] = $r;
        }

        usort($result, fn($a, $b) => $a['distance_km'] <=> $b['distance_km']);

        echo json_encode([
            'status'      => 'success',
            'user_coords' => ['latitude' => $userLat, 'longitude' => $userLng],
            'count'       => count($result),
            'data'        => $result,
        ]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 5. DETAIL RESTORAN & MENU MAKANAN
    // ------------------------------------------------------------------------
    if ($action === 'restaurant_detail') {
        $id      = (int) ($_GET['id'] ?? 0);
        $userLat = isset($_GET['lat']) ? (float) $_GET['lat'] : -6.9281;
        $userLng = isset($_GET['lng']) ? (float) $_GET['lng'] : 107.6152;

        $stmt = $pdo->prepare("SELECT * FROM restaurants WHERE restaurant_id = ? LIMIT 1");
        $stmt->execute([$id]);
        $rest = $stmt->fetch();
        if (!$rest) {
            echo json_encode(['status' => 'error', 'message' => 'Restoran tidak ditemukan.']);
            exit;
        }

        $fStmt = $pdo->prepare("SELECT * FROM foods WHERE restaurant_id = ? ORDER BY food_id ASC");
        $fStmt->execute([$id]);
        $menus = $fStmt->fetchAll();

        $dist = haversineKm($userLat, $userLng, (float) $rest['latitude'], (float) $rest['longitude']);
        $rest['distance_km'] = $dist;
        $rest['est_minutes'] = max(6, (int) round($dist * 4.5 + 6));
        $rest['menus']       = $menus;

        echo json_encode(['status' => 'success', 'data' => $rest]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 6. BUAT PESANAN BARU (CHECKOUT + ONGKIR GIS)
    // ------------------------------------------------------------------------
    if ($action === 'create_order') {
        $userId       = (int) ($body['user_id'] ?? 1);
        $restaurantId = (int) ($body['restaurant_id'] ?? 1);
        $alamat       = trim((string) ($body['alamat_pengiriman'] ?? 'Jl. Karapitan No. 116, Kota Bandung'));
        $custLat      = (float) ($body['customer_lat'] ?? -6.9281);
        $custLng      = (float) ($body['customer_lng'] ?? 107.6152);
        $metodeBayar  = trim((string) ($body['metode_bayar'] ?? 'Tunai / COD'));
        $items        = is_array($body['items'] ?? null) ? $body['items'] : [];

        if (count($items) === 0) {
            echo json_encode(['status' => 'error', 'message' => 'Keranjang pesanan kosong.']);
            exit;
        }

        $rStmt = $pdo->prepare("SELECT * FROM restaurants WHERE restaurant_id = ? LIMIT 1");
        $rStmt->execute([$restaurantId]);
        $rest = $rStmt->fetch();
        if (!$rest) {
            echo json_encode(['status' => 'error', 'message' => 'Restoran tidak ditemukan.']);
            exit;
        }

        $jarakKm = haversineKm($custLat, $custLng, (float) $rest['latitude'], (float) $rest['longitude']);
        $estMin  = max(8, (int) round($jarakKm * 4.5 + 7));

        $subtotal = 0;
        foreach ($items as $it) {
            $subtotal += ((int) ($it['harga'] ?? 0)) * max(1, (int) ($it['jumlah'] ?? 1));
        }

        $ongkir       = ($jarakKm <= 0.5 || $subtotal >= 100000) ? 0 : (5000 + (int) ceil($jarakKm * 2500));
        $biayaLayanan = 2000;
        $total        = $subtotal + $ongkir + $biayaLayanan;

        $courier = $pdo->query("SELECT courier_id FROM couriers ORDER BY FIELD(status_kurir, 'tersedia', 'mengantar'), courier_id ASC LIMIT 1")->fetch();
        $courierId = $courier ? (int) $courier['courier_id'] : 1;

        $nextNum   = (int) $pdo->query("SELECT COALESCE(MAX(order_id), 0) + 1 FROM orders")->fetchColumn();
        $kodeOrder = '#RW-2026-' . str_pad((string) $nextNum, 3, '0', STR_PAD_LEFT);

        $insOrder = $pdo->prepare("
            INSERT INTO orders (
                kode_order, user_id, restaurant_id, courier_id, alamat_pengiriman,
                customer_lat, customer_lng, jarak_km, estimasi_menit,
                ongkir, biaya_layanan, subtotal, total, metode_bayar, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'diterima')
        ");
        $insOrder->execute([
            $kodeOrder, $userId, $restaurantId, $courierId, $alamat,
            $custLat, $custLng, $jarakKm, $estMin,
            $ongkir, $biayaLayanan, $subtotal, $total, $metodeBayar,
        ]);
        $orderId = (int) $pdo->lastInsertId();

        $insDetail = $pdo->prepare("
            INSERT INTO order_details (order_id, food_id, nama_makanan, jumlah, harga, catatan)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        foreach ($items as $it) {
            $insDetail->execute([
                $orderId,
                (int) ($it['food_id'] ?? 1),
                (string) ($it['nama_makanan'] ?? 'Menu Makanan'),
                max(1, (int) ($it['jumlah'] ?? 1)),
                (int) ($it['harga'] ?? 0),
                $it['catatan'] ?? null,
            ]);
        }

        // Titik awal kurir = posisi restoran
        $insLoc = $pdo->prepare("INSERT INTO delivery_locations (order_id, latitude, longitude) VALUES (?, ?, ?)");
        $insLoc->execute([$orderId, (float) $rest['latitude'], (float) $rest['longitude']]);

        echo json_encode([
            'status'     => 'success',
            'order_id'   => $orderId,
            'kode_order' => $kodeOrder,
            'jarak_km'   => $jarakKm,
            'total'      => $total,
        ]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 7. RIWAYAT PESANAN & PELACAKAN KURIR
    // ------------------------------------------------------------------------
    if ($action === 'orders') {
        $userId = isset($_GET['user_id']) ? (int) $_GET['user_id'] : 0;
        $sql = "
            SELECT o.*, r.nama AS restaurant_nama, r.alamat AS restaurant_alamat,
                   r.latitude AS restaurant_lat, r.longitude AS restaurant_lng, r.foto_url AS restaurant_foto,
                   c.nama AS courier_nama, c.nomor_telepon AS courier_telp, c.plat_kendaraan AS courier_plat, c.foto_url AS courier_foto
            FROM orders o
            JOIN restaurants r ON r.restaurant_id = o.restaurant_id
            LEFT JOIN couriers c ON c.courier_id = o.courier_id
        ";
        $params = [];
        if ($userId > 0) {
            $sql .= " WHERE o.user_id = ? ";
            $params[] = $userId;
        }
        $sql .= " ORDER BY o.order_id DESC ";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $orders = $stmt->fetchAll();

        $dStmt = $pdo->prepare("SELECT * FROM order_details WHERE order_id = ?");
        $lStmt = $pdo->prepare("SELECT * FROM delivery_locations WHERE order_id = ? ORDER BY delivery_id DESC LIMIT 1");
        foreach ($orders as &$ord) {
            $dStmt->execute([$ord['order_id']]);
            $ord['items'] = $dStmt->fetchAll();
            $lStmt->execute([$ord['order_id']]);
            $ord['courier_location'] = $lStmt->fetch() ?: [
                'latitude'  => (float) $ord['restaurant_lat'],
                'longitude' => (float) $ord['restaurant_lng'],
            ];
        }

        echo json_encode(['status' => 'success', 'data' => $orders]);
        exit;
    }

    // ------------------------------------------------------------------------
    // 8. UPDATE STATUS PESANAN & POSISI KURIR (SIMULASI / LIVE)
    // ------------------------------------------------------------------------
    if ($action === 'update_tracking') {
        $orderId = (int) ($body['order_id'] ?? 0);
        $status  = $body['status'] ?? null;
        $lat     = isset($body['latitude']) ? (float) $body['latitude'] : null;
        $lng     = isset($body['longitude']) ? (float) $body['longitude'] : null;

        if ($orderId <= 0) {
            echo json_encode(['status' => 'error', 'message' => 'order_id tidak valid.']);
            exit;
        }

        if ($status && in_array($status, ['diterima', 'dimasak', 'siap', 'diantar', 'selesai'], true)) {
            try {
                $pdo->exec("ALTER TABLE orders MODIFY status ENUM('diterima', 'dimasak', 'siap', 'diantar', 'selesai') NOT NULL DEFAULT 'diterima'");
            } catch (Throwable $e) {}
            $u = $pdo->prepare("UPDATE orders SET status = ? WHERE order_id = ?");
            $u->execute([$status, $orderId]);
        }

        if (!empty($body['courier_id'])) {
            $uc = $pdo->prepare("UPDATE orders SET courier_id = ? WHERE order_id = ?");
            $uc->execute([(int) $body['courier_id'], $orderId]);
        }

        if ($lat !== null && $lng !== null) {
            $ins = $pdo->prepare("INSERT INTO delivery_locations (order_id, latitude, longitude) VALUES (?, ?, ?)");
            $ins->execute([$orderId, $lat, $lng]);
        }

        echo json_encode(['status' => 'success']);
        exit;
    }

    // ------------------------------------------------------------------------
    // 8B. CRUD RESTORAN & MENU (KHUSUS ROLE ADMIN)
    // ------------------------------------------------------------------------
    if ($action === 'save_restaurant') {
        $id       = !empty($body['restaurant_id']) ? (int) $body['restaurant_id'] : 0;
        $nama     = trim((string) ($body['nama'] ?? ''));
        $kategori = trim((string) ($body['kategori'] ?? 'Sunda'));
        $alamat   = trim((string) ($body['alamat'] ?? 'Kota Bandung'));
        $rating   = isset($body['rating']) ? (float) $body['rating'] : 4.7;
        $reviews  = isset($body['review_count']) ? (int) $body['review_count'] : 50;
        $lat      = (float) ($body['latitude'] ?? -6.9175);
        $lng      = (float) ($body['longitude'] ?? 107.6191);
        $foto     = trim((string) ($body['foto_url'] ?? 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80'));
        $isOpen   = !empty($body['is_open']) ? 1 : 0;

        if ($id > 0) {
            $st = $pdo->prepare("UPDATE restaurants SET nama=?, kategori=?, alamat=?, rating=?, review_count=?, latitude=?, longitude=?, foto_url=?, is_open=? WHERE restaurant_id=?");
            $st->execute([$nama, $kategori, $alamat, $rating, $reviews, $lat, $lng, $foto, $isOpen, $id]);
            echo json_encode(['status' => 'success', 'restaurant_id' => $id]);
        } else {
            $st = $pdo->prepare("INSERT INTO restaurants (nama, kategori, alamat, rating, review_count, latitude, longitude, foto_url, is_open) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $st->execute([$nama, $kategori, $alamat, $rating, $reviews, $lat, $lng, $foto, $isOpen]);
            echo json_encode(['status' => 'success', 'restaurant_id' => (int) $pdo->lastInsertId()]);
        }
        exit;
    }

    if ($action === 'delete_restaurant') {
        $id = (int) ($body['restaurant_id'] ?? 0);
        if ($id > 0) {
            $st = $pdo->prepare("DELETE FROM restaurants WHERE restaurant_id = ?");
            $st->execute([$id]);
        }
        echo json_encode(['status' => 'success']);
        exit;
    }

    if ($action === 'save_food') {
        $id     = !empty($body['food_id']) ? (int) $body['food_id'] : 0;
        $restId = (int) ($body['restaurant_id'] ?? 0);
        $nama   = trim((string) ($body['nama_makanan'] ?? ''));
        $kat    = trim((string) ($body['kategori_menu'] ?? 'Makanan Utama'));
        $desc   = trim((string) ($body['deskripsi'] ?? '-'));
        $harga  = (int) ($body['harga'] ?? 20000);
        $foto   = trim((string) ($body['foto'] ?? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'));

        if ($id > 0) {
            $st = $pdo->prepare("UPDATE foods SET nama_makanan=?, kategori_menu=?, deskripsi=?, harga=?, foto=? WHERE food_id=?");
            $st->execute([$nama, $kat, $desc, $harga, $foto, $id]);
            echo json_encode(['status' => 'success', 'food_id' => $id]);
        } else {
            $st = $pdo->prepare("INSERT INTO foods (restaurant_id, nama_makanan, kategori_menu, deskripsi, harga, foto) VALUES (?, ?, ?, ?, ?, ?)");
            $st->execute([$restId, $nama, $kat, $desc, $harga, $foto]);
            echo json_encode(['status' => 'success', 'food_id' => (int) $pdo->lastInsertId()]);
        }
        exit;
    }

    if ($action === 'delete_food') {
        $id = (int) ($body['food_id'] ?? 0);
        if ($id > 0) {
            $st = $pdo->prepare("DELETE FROM foods WHERE food_id = ?");
            $st->execute([$id]);
        }
        echo json_encode(['status' => 'success']);
        exit;
    }

    // ------------------------------------------------------------------------
    // 9. DASHBOARD STATISTIK GIS (SCREEN 7 - NILAI TAMBAHAN)
    // ------------------------------------------------------------------------
    if ($action === 'stats') {
        $totalRest  = (int) $pdo->query("SELECT COUNT(*) FROM restaurants")->fetchColumn();
        $totalFoods = (int) $pdo->query("SELECT COUNT(*) FROM foods")->fetchColumn();
        $totalOrder = (int) $pdo->query("SELECT COUNT(*) FROM orders")->fetchColumn();
        $totalSpend = (int) $pdo->query("SELECT COALESCE(SUM(total), 0) FROM orders")->fetchColumn();

        $byCat = $pdo->query("
            SELECT kategori, COUNT(*) AS jumlah
            FROM restaurants
            GROUP BY kategori
            ORDER BY jumlah DESC
        ")->fetchAll();

        echo json_encode([
            'status' => 'success',
            'data'   => [
                'total_restaurants' => $totalRest,
                'total_foods'       => $totalFoods,
                'total_orders'      => $totalOrder,
                'total_spend'       => $totalSpend,
                'by_category'       => $byCat,
            ],
        ]);
        exit;
    }

    echo json_encode(['status' => 'error', 'message' => 'Action tidak dikenal: ' . $action]);
} catch (Throwable $ex) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => $ex->getMessage()]);
}
