-- ============================================================
-- Sistem Informasi Penjualan (SIS) Modern - MySQL Laragon
-- ============================================================

CREATE DATABASE IF NOT EXISTS e_commerce
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE e_commerce;

-- 1. Tabel Produk
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(50) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  category VARCHAR(100) NOT NULL,
  price BIGINT NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  image TEXT,
  image_blob LONGBLOB NULL,
  image_mime VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 6. Tabel Satuan Barang (Units)
CREATE TABLE IF NOT EXISTS units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Tabel Pelanggan
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(50) DEFAULT '-',
  city VARCHAR(100) DEFAULT '-',
  segment ENUM('VIP', 'Reguler', 'Baru') DEFAULT 'Baru',
  total_orders INT NOT NULL DEFAULT 0,
  total_spent BIGINT NOT NULL DEFAULT 0,
  last_order DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 6. Tabel Satuan Barang (Units)
CREATE TABLE IF NOT EXISTS units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Tabel Transaksi
CREATE TABLE IF NOT EXISTS transactions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number VARCHAR(50) NOT NULL UNIQUE,
  customer_name VARCHAR(150) NOT NULL DEFAULT 'Pelanggan Umum',
  subtotal BIGINT NOT NULL DEFAULT 0,
  discount_percent INT NOT NULL DEFAULT 0,
  discount_amount BIGINT NOT NULL DEFAULT 0,
  tax_amount BIGINT NOT NULL DEFAULT 0,
  total BIGINT NOT NULL DEFAULT 0,
  payment_method VARCHAR(50) NOT NULL DEFAULT 'QRIS',
  status ENUM('Selesai', 'Diproses', 'Dibatalkan') DEFAULT 'Selesai',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Tabel Detail Item Transaksi
CREATE TABLE IF NOT EXISTS transaction_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT NOT NULL,
  product_id INT NULL,
  product_name VARCHAR(150) NOT NULL,
  qty INT NOT NULL DEFAULT 1,
  price BIGINT NOT NULL DEFAULT 0,
  subtotal BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

-- 5. Tabel Pengguna (Users)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('Admin', 'Manager', 'Kasir') NOT NULL DEFAULT 'Kasir',
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  last_login DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 6. Tabel Satuan Barang (Units)
CREATE TABLE IF NOT EXISTS units (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(30) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  status ENUM('Aktif', 'Nonaktif') NOT NULL DEFAULT 'Aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- Seed Data Awal (Produk)
-- ============================================================
INSERT IGNORE INTO products (sku, name, category, price, stock, image) VALUES
('ELK-001', 'Headphone Wireless Pro', 'Elektronik', 450000, 24, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'),
('ELK-002', 'Keyboard Mechanical RGB', 'Elektronik', 680000, 15, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80'),
('ELK-003', 'Mouse Ergonomic Silent', 'Elektronik', 215000, 40, 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80'),
('FSH-001', 'Kemeja Linen Premium', 'Fashion', 275000, 32, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80'),
('FSH-002', 'Jaket Bomber Waterproof', 'Fashion', 420000, 18, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80'),
('FNB-001', 'Kopi Arabika Gayo 250g', 'Makanan & Minuman', 85000, 60, 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80'),
('FNB-002', 'Matcha Latte Powder 500g', 'Makanan & Minuman', 125000, 28, 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=600&q=80'),
('AKS-001', 'Tumbler Stainless 750ml', 'Aksesoris', 165000, 45, 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80'),
('AKS-002', 'Tas Laptop Minimalis 15"', 'Aksesoris', 340000, 20, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80');

-- ============================================================
-- Seed Data Awal (Pelanggan)
-- ============================================================
INSERT IGNORE INTO customers (code, name, email, phone, city, segment, total_orders, total_spent, last_order) VALUES
('CST-001', 'Budi Santoso', 'budi.santoso@email.com', '0812-3456-7890', 'Jakarta', 'VIP', 18, 12450000, '2026-12-11 16:45:00'),
('CST-002', 'Siti Rahmawati', 'siti.rahma@email.com', '0813-9876-5432', 'Bandung', 'VIP', 14, 8750000, '2026-12-11 15:20:00'),
('CST-003', 'Andi Wijaya', 'andi.wijaya@email.com', '0856-1122-3344', 'Surabaya', 'Reguler', 7, 3920000, '2026-12-11 14:05:00'),
('CST-004', 'Dewi Lestari', 'dewi.lestari@email.com', '0878-5566-7788', 'Yogyakarta', 'Reguler', 5, 2150000, '2026-12-11 12:30:00'),
('CST-005', 'Rizky Pratama', 'rizky.pratama@email.com', '0819-2233-4455', 'Semarang', 'Baru', 1, 450000, '2026-12-10 09:15:00');

-- ============================================================
-- Seed Data Awal (Transaksi & Item Transaksi)
-- ============================================================
INSERT IGNORE INTO transactions
  (invoice_number, customer_name, subtotal, discount_percent, discount_amount, tax_amount, total, payment_method, status, created_at)
VALUES
  ('INV-2026-0891', 'Budi Santoso', 1306306, 0, 0, 143694, 1450000, 'QRIS', 'Selesai', '2026-12-11 16:45:00'),
  ('INV-2026-0890', 'Siti Rahmawati', 617117, 0, 0, 67883, 685000, 'Transfer Bank', 'Selesai', '2026-12-11 15:20:00'),
  ('INV-2026-0889', 'Andi Wijaya', 2108108, 0, 0, 231892, 2340000, 'Kartu Debit', 'Diproses', '2026-12-11 14:05:00'),
  ('INV-2026-0888', 'Dewi Lestari', 288288, 0, 0, 31712, 320000, 'Tunai', 'Selesai', '2026-12-11 12:30:00'),
  ('INV-2026-0887', 'Rizky Pratama', 1009009, 0, 0, 110991, 1120000, 'QRIS', 'Dibatalkan', '2026-12-11 11:10:00');

