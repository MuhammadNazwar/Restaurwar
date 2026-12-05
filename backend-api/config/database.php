<?php
/**
 * Konfigurasi Koneksi PDO MySQL (Laragon) untuk Restaurwar GIS Backend API
 * Otomatis membuat database `db_restaurwar_gis` & seed 7 tabel jika belum ada.
 */

function getRestaurwarPDO(): ?PDO
{
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $user = getenv('DB_USERNAME') ?: 'root';
    $pass = getenv('DB_PASSWORD') ?: '';
    $db   = getenv('DB_DATABASE') ?: 'db_restaurwar_gis';

    try {
        $pdo = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $user, $pass, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);

        $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$db}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo->exec("USE `{$db}`");

        $hasTable = $pdo->query("SHOW TABLES LIKE 'restaurants'")->fetch();
        if (!$hasTable) {
            $sqlPath = dirname(__DIR__, 2) . '/docs/database.sql';
            if (file_exists($sqlPath)) {
                $sql = file_get_contents($sqlPath);
                $pdo->exec($sql);
            }
        }

        return $pdo;
    } catch (Throwable $e) {
        return null;
    }
}
