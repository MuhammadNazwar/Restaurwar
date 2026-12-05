-- ============================================================================
-- DATABASE SPASIAL & RELASIONAL: RESTAURWAR (GIS FOOD DELIVERY KOTA BANDUNG)
-- 7 Tabel Wajib: users, restaurants, foods, couriers, orders, order_details, delivery_locations
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `db_restaurwar_gis`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `db_restaurwar_gis`;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS `delivery_locations`;
DROP TABLE IF EXISTS `order_details`;
DROP TABLE IF EXISTS `orders`;
DROP TABLE IF EXISTS `foods`;
DROP TABLE IF EXISTS `couriers`;
DROP TABLE IF EXISTS `restaurants`;
DROP TABLE IF EXISTS `users`;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Tabel Users
CREATE TABLE `users` (
  `user_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(120) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'admin', 'courier') NOT NULL DEFAULT 'customer',
  `alamat_default` VARCHAR(255) DEFAULT 'Jl. Karapitan No. 116, Kota Bandung',
  `latitude` DECIMAL(10, 8) DEFAULT -6.92780000,
  `longitude` DECIMAL(11, 8) DEFAULT 107.61430000,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabel Restaurants (Spasial: latitude, longitude - WGS84 SRID 4326)
CREATE TABLE `restaurants` (
  `restaurant_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(150) NOT NULL,
  `kategori` VARCHAR(60) NOT NULL,
  `alamat` TEXT NOT NULL,
  `rating` DECIMAL(2, 1) NOT NULL DEFAULT 4.7,
  `review_count` INT NOT NULL DEFAULT 120,
  `latitude` DECIMAL(10, 8) NOT NULL,
  `longitude` DECIMAL(11, 8) NOT NULL,
  `foto_url` TEXT NOT NULL,
  `is_open` TINYINT(1) NOT NULL DEFAULT 1,
  INDEX `idx_rest_coords` (`latitude`, `longitude`),
  INDEX `idx_rest_kategori` (`kategori`)
) ENGINE=InnoDB;

-- 3. Tabel Foods (Minimal 20+ Menu Makanan)
CREATE TABLE `foods` (
  `food_id` INT AUTO_INCREMENT PRIMARY KEY,
  `restaurant_id` INT NOT NULL,
  `nama_makanan` VARCHAR(150) NOT NULL,
  `kategori_menu` VARCHAR(60) NOT NULL DEFAULT 'Makanan Utama',
  `deskripsi` TEXT NOT NULL,
  `harga` INT NOT NULL,
  `foto` TEXT NOT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT `fk_foods_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`restaurant_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Tabel Couriers
CREATE TABLE `couriers` (
  `courier_id` INT AUTO_INCREMENT PRIMARY KEY,
  `nama` VARCHAR(120) NOT NULL,
  `nomor_telepon` VARCHAR(30) NOT NULL,
  `plat_kendaraan` VARCHAR(25) NOT NULL,
  `foto_url` TEXT NULL,
  `status_kurir` ENUM('tersedia', 'mengantar') NOT NULL DEFAULT 'tersedia'
) ENGINE=InnoDB;

-- 5. Tabel Orders
CREATE TABLE `orders` (
  `order_id` INT AUTO_INCREMENT PRIMARY KEY,
  `kode_order` VARCHAR(30) NOT NULL UNIQUE,
  `user_id` INT NOT NULL,
  `restaurant_id` INT NOT NULL,
  `courier_id` INT NULL,
  `tanggal` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `alamat_pengiriman` TEXT NOT NULL,
  `customer_lat` DECIMAL(10, 8) NOT NULL,
  `customer_lng` DECIMAL(11, 8) NOT NULL,
  `jarak_km` DECIMAL(6, 2) NOT NULL DEFAULT 1.00,
  `estimasi_menit` INT NOT NULL DEFAULT 12,
  `ongkir` INT NOT NULL DEFAULT 8000,
  `biaya_layanan` INT NOT NULL DEFAULT 2000,
  `subtotal` INT NOT NULL DEFAULT 0,
  `total` INT NOT NULL DEFAULT 0,
  `metode_bayar` VARCHAR(40) NOT NULL DEFAULT 'Tunai / COD',
  `status` ENUM('diterima', 'dimasak', 'siap', 'diantar', 'selesai') NOT NULL DEFAULT 'diterima',
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_orders_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants`(`restaurant_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_orders_courier` FOREIGN KEY (`courier_id`) REFERENCES `couriers`(`courier_id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. Tabel Order_Details
CREATE TABLE `order_details` (
  `detail_id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `food_id` INT NOT NULL,
  `nama_makanan` VARCHAR(150) NOT NULL,
  `jumlah` INT NOT NULL DEFAULT 1,
  `harga` INT NOT NULL,
  `catatan` VARCHAR(255) NULL,
  CONSTRAINT `fk_details_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`order_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_details_food` FOREIGN KEY (`food_id`) REFERENCES `foods`(`food_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Tabel Delivery_Locations (Pelacakan Posisi Kurir Dinamis)
CREATE TABLE `delivery_locations` (
  `delivery_id` INT AUTO_INCREMENT PRIMARY KEY,
  `order_id` INT NOT NULL,
  `latitude` DECIMAL(10, 8) NOT NULL,
  `longitude` DECIMAL(11, 8) NOT NULL,
  `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `fk_delivery_order` FOREIGN KEY (`order_id`) REFERENCES `orders`(`order_id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- SEED DATA AWAL: AKUN DEMO, 10 RESTORAN BANDUNG, 24 MENU, 3 KURIR, 2 PESANAN
-- ============================================================================

INSERT INTO `users` (`nama`, `email`, `password_hash`, `role`, `alamat_default`, `latitude`, `longitude`) VALUES
('Pelanggan Restaurwar', 'Pelanggan@rastaurwar.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'customer', 'Jl. Karapitan No. 116, Kel. Cikawao, Kec. Lengkong, Kota Bandung', -6.92810000, 107.61520000),
('Admin Restaurwar', 'Admin@rastaurwar.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'Jl. Braga No. 10, Kota Bandung', -6.91780000, 107.60930000),
('Kurir Restaurwar', 'Kurir@rastaurwar.id', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'courier', 'Jl. Veteran No. 15, Kota Bandung', -6.92190000, 107.61380000);

INSERT INTO `restaurants` (`restaurant_id`, `nama`, `kategori`, `alamat`, `rating`, `review_count`, `latitude`, `longitude`, `foto_url`, `is_open`) VALUES
(1, 'Warung Nasi Ampera Karapitan', 'Sunda', 'Jl. Karapitan No. 98, Cikawao, Kec. Lengkong, Kota Bandung', 4.8, 342, -6.92785000, 107.61432000, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80', 1),
(2, 'Bakso Enggal Malang Burangrang', 'Bakso & Mie', 'Jl. Burangrang No. 12, Malabar, Kec. Lengkong, Kota Bandung', 4.7, 289, -6.92418000, 107.61945000, 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=800&q=80', 1),
(3, 'Sate DJ Sudirman', 'Sate', 'Jl. Jend. Sudirman No. 276, Kebon Jeruk, Kec. Andir, Kota Bandung', 4.8, 410, -6.92105000, 107.59684000, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', 1),
(4, 'Braga Permai Kitchen', 'Western', 'Jl. Braga No. 58, Braga, Kec. Sumur Bandung, Kota Bandung', 4.6, 215, -6.91782000, 107.60931000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80', 1),
(5, 'Mie Gacoan Dipatiukur', 'Bakso & Mie', 'Jl. Dipati Ukur No. 51, Lebakgede, Kec. Coblong, Kota Bandung', 4.7, 520, -6.89342000, 107.61698000, 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=800&q=80', 1),
(6, 'Ayam Geprek Pangeran Dago', 'Ayam', 'Jl. Ir. H. Juanda No. 128, Dago, Kec. Coblong, Kota Bandung', 4.6, 198, -6.88912000, 107.61345000, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=800&q=80', 1),
(7, 'Batagor Kingsley Veteran', 'Jajanan', 'Jl. Veteran No. 25, Kebon Pisang, Kec. Sumur Bandung, Kota Bandung', 4.9, 612, -6.92194000, 107.61389000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80', 1),
(8, 'Ramen Ya! Cihampelas', 'Jepang', 'Jl. Cihampelas No. 160, Cipaganti, Kec. Coblong, Kota Bandung', 4.8, 375, -6.89395000, 107.60512000, 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80', 1),
(9, 'Kopi & Toast Lengkong', 'Kopi', 'Jl. Lengkong Kecil No. 45, Paledang, Kec. Lengkong, Kota Bandung', 4.7, 240, -6.92591000, 107.61224000, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80', 1),
(10, 'Martabak San Francisco Buah Batu', 'Jajanan', 'Jl. Buah Batu No. 176, Cijagra, Kec. Lengkong, Kota Bandung', 4.8, 465, -6.93842000, 107.62486000, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80', 1);

INSERT INTO `foods` (`restaurant_id`, `nama_makanan`, `kategori_menu`, `deskripsi`, `harga`, `foto`) VALUES
(1, 'Paket Nasi Timbel Ayam Goreng', 'Makanan Utama', 'Nasi timbel hangat bungkus daun pisang, ayam goreng serundeng, tahu, tempe, lalapan segar, dan sambal dadak khas Sunda.', 28000, 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=600&q=80'),
(1, 'Gepuk Daging Sapi + Sambal Dadak', 'Lauk Khas Sunda', 'Daging sapi pilihan empuk berbumbu rempah manis gurih khas Parahyangan dengan taburan bawang goreng renyah.', 32000, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80'),
(1, 'Es Teh Manis Jumbo', 'Minuman', 'Teh melati seduh segar ukuran jumbo dengan gula cair pilihan dan irisan lemon dingin.', 8000, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80'),
(2, 'Bakso Komplit Urat & Tahu', 'Bakso', 'Bakso urat sapi asli, bakso halus, tahu bakso, siomay goreng renyah, dan kuah kaldu gurih.', 26000, 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80'),
(2, 'Mie Ayam Bakso Pangsit', 'Mie', 'Mie kenyal racikan sendiri dengan topping ayam kecap manis, pangsit goreng, dan bakso sapi.', 24000, 'https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=600&q=80'),
(3, 'Sate Ayam Asin Pedas (10 Tusuk)', 'Sate', 'Sate ayam panggang arang khas Bandung dengan bumbu asin pedas gurih dan taburan bawang goreng.', 25000, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80'),
(3, 'Sate Kambing Asin Sedang', 'Sate', 'Potongan daging kambing muda empuk dibakar sempurna dengan bumbu gurih pedas sedang.', 34000, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80'),
(3, 'Soto Ayam Bening + Nasi', 'Kuah', 'Soto ayam hangat kuah bening kaya rempah dengan suwiran ayam, soun, dan kerupuk.', 22000, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80'),
(4, 'Chicken Cordon Bleu Fries', 'Western', 'Dada ayam crispy isi keju leleh dan daging asap disajikan dengan kentang goreng dan saus mushroom.', 52000, 'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?auto=format&fit=crop&w=600&q=80'),
(4, 'Beef Burger Signature', 'Burger', 'Patty daging sapi panggang juicy, keju cheddar, selada segar, tomat, dan brioche bun lembut.', 45000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'),
(5, 'Mie Hompimpa Lv. 3', 'Mie Pedas', 'Mie pedas gurih level 3 favorit mahasiswa dengan taburan ayam cincang dan pangsit goreng.', 14000, 'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?auto=format&fit=crop&w=600&q=80'),
(5, 'Mie Suit Original', 'Mie Gurih', 'Mie gurih tidak pedas dengan minyak bawang harum, ayam tabur, dan kerupuk pangsit renyah.', 14000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80'),
(5, 'Udang Keju Dimsum', 'Dimsum', 'Dimsum udang goreng renyah isi keju lumer isi 3 pcs, cocok sebagai pelengkap mie.', 12000, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80'),
(6, 'Paket Geprek Mozzarella', 'Ayam Geprek', 'Nasi putih hangat, ayam crispy geprek sambal bawang, dan lelehan keju mozzarella panggang.', 27000, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?auto=format&fit=crop&w=600&q=80'),
(6, 'Paket Geprek Sambal Matah', 'Ayam Geprek', 'Ayam goreng tepung renyah disiram sambal matah Bali segar lengkap dengan nasi dan lalapan.', 22000, 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80'),
(7, 'Batagor Kuah / Kering Isi 5', 'Jajanan Khas', 'Batagor ikan tenggiri asli legendaris Kota Bandung dengan bumbu kacang kental & jeruk limau.', 35000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=600&q=80'),
(7, 'Siomay Bandung Bumbu Kacang', 'Jajanan Khas', 'Siomay kukus lembut, tahu, kentang, pare, dan telur dengan saus kacang gurih manis.', 32000, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=600&q=80'),
(8, 'Legendary Chicken Ramen', 'Ramen', 'Ramen kuah kaldu ayam kolagen kental, ayam chashu, telur ajitama, nori, dan daun bawang.', 38000, 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80'),
(8, 'Beef Karaage Donburi', 'Rice Bowl', 'Nasi Jepang pulen dengan irisan daging sapi teriyaki, ayam karaage crispy, dan saus mayo.', 42000, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80'),
(8, 'Chicken Gyoza Panggang', 'Side Dish', 'Pangsit Jepang isi ayam cincang dan sayuran dipanggang hingga renyah di bagian bawah (4 pcs).', 24000, 'https://images.unsplash.com/photo-1541696490-8744a5dc0228?auto=format&fit=crop&w=600&q=80'),
(9, 'Es Kopi Susu Gula Aren', 'Kopi', 'Espresso house blend arabika Jawa Barat, susu segar creamy, dan gula aren organik.', 20000, 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=600&q=80'),
(9, 'Korean Egg Drop Toast', 'Snack', 'Roti brioche panggang mentega isi telur orak-arik lembut, keju cheddar, dan saus smoky.', 26000, 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80'),
(10, 'Martabak Manis Cokelat Keju', 'Martabak', 'Martabak manis tebal lembut olesan mentega Wijsman dengan taburan cokelat meses dan keju parut.', 48000, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80'),
(10, 'Martabak Telur Bebek Spesial', 'Martabak', 'Martabak telur bebek renyah isi daging sapi cincang melimpah, daun bawang, acar, dan kuah cuko.', 50000, 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80');

INSERT INTO `couriers` (`courier_id`, `nama`, `nomor_telepon`, `plat_kendaraan`, `foto_url`, `status_kurir`) VALUES
(1, 'Raka Pratama', '0812-2240-8811', 'D 4821 JKL', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80', 'mengantar'),
(2, 'Dimas Saputra', '0813-9011-4422', 'D 5190 ABC', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80', 'tersedia'),
(3, 'Fajar Nugraha', '0857-2188-7733', 'D 6732 ZXY', 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=300&q=80', 'tersedia');

INSERT INTO `orders` (`order_id`, `kode_order`, `user_id`, `restaurant_id`, `courier_id`, `tanggal`, `alamat_pengiriman`, `customer_lat`, `customer_lng`, `jarak_km`, `estimasi_menit`, `ongkir`, `biaya_layanan`, `subtotal`, `total`, `metode_bayar`, `status`) VALUES
(1, '#RW-2026-001', 1, 1, 1, NOW(), 'Jl. Karapitan No. 116, Kel. Cikawao, Kec. Lengkong, Kota Bandung', -6.92810000, 107.61520000, 1.20, 11, 8000, 2000, 60000, 70000, 'Tunai / COD', 'diantar'),
(2, '#RW-2026-000', 1, 7, 2, DATE_SUB(NOW(), INTERVAL 1 DAY), 'Jl. Karapitan No. 116, Kel. Cikawao, Kec. Lengkong, Kota Bandung', -6.92810000, 107.61520000, 1.20, 9, 8000, 2000, 67000, 77000, 'QRIS (Simulasi)', 'selesai');

INSERT INTO `order_details` (`order_id`, `food_id`, `nama_makanan`, `jumlah`, `harga`, `catatan`) VALUES
(1, 1, 'Paket Nasi Timbel Ayam Goreng', 1, 28000, 'Sambal dipisah'),
(1, 2, 'Gepuk Daging Sapi + Sambal Dadak', 1, 32000, NULL),
(2, 16, 'Batagor Kuah / Kering Isi 5', 1, 35000, 'Bumbu kacang banyak'),
(2, 17, 'Siomay Bandung Bumbu Kacang', 1, 32000, NULL);

INSERT INTO `delivery_locations` (`order_id`, `latitude`, `longitude`) VALUES
(1, -6.92785000, 107.61432000),
(1, -6.92796000, 107.61475000);
