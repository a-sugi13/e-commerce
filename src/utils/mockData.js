export const MONTHLY_SALES_DATA = [
  { month: 'Jan', penjualan: 42500000, profit: 14200000, transaksi: 310 },
  { month: 'Feb', penjualan: 48200000, profit: 16800000, transaksi: 345 },
  { month: 'Mar', penjualan: 55900000, profit: 19500000, transaksi: 412 },
  { month: 'Apr', penjualan: 51300000, profit: 17900000, transaksi: 388 },
  { month: 'Mei', penjualan: 64800000, profit: 23100000, transaksi: 470 },
  { month: 'Jun', penjualan: 72400000, profit: 26400000, transaksi: 525 },
  { month: 'Jul', penjualan: 68900000, profit: 24800000, transaksi: 498 },
  { month: 'Agu', penjualan: 79500000, profit: 29200000, transaksi: 560 },
  { month: 'Sep', penjualan: 84200000, profit: 31500000, transaksi: 595 },
  { month: 'Okt', penjualan: 91600000, profit: 34200000, transaksi: 640 },
  { month: 'Nov', penjualan: 108400000, profit: 41000000, transaksi: 755 },
  { month: 'Des', penjualan: 125450000, profit: 48200000, transaksi: 890 },
];

export const CATEGORY_SALES_DATA = [
  { name: 'Elektronik', value: 42, color: '#4f46e5' },
  { name: 'Fashion', value: 26, color: '#06b6d4' },
  { name: 'Makanan & Minuman', value: 18, color: '#10b981' },
  { name: 'Aksesoris', value: 14, color: '#f59e0b' },
];

export const RECENT_TRANSACTIONS = [
  {
    id: 'INV-2026-0891',
    customer: 'Budi Santoso',
    date: '2026-12-11T16:45:00',
    items: 3,
    total: 1450000,
    payment: 'QRIS',
    status: 'Selesai',
  },
  {
    id: 'INV-2026-0890',
    customer: 'Siti Rahmawati',
    date: '2026-12-11T15:20:00',
    items: 2,
    total: 685000,
    payment: 'Transfer Bank',
    status: 'Selesai',
  },
  {
    id: 'INV-2026-0889',
    customer: 'Andi Wijaya',
    date: '2026-12-11T14:05:00',
    items: 5,
    total: 2340000,
    payment: 'Kartu Debit',
    status: 'Diproses',
  },
  {
    id: 'INV-2026-0888',
    customer: 'Dewi Lestari',
    date: '2026-12-11T12:30:00',
    items: 1,
    total: 320000,
    payment: 'Tunai',
    status: 'Selesai',
  },
  {
    id: 'INV-2026-0887',
    customer: 'Rizky Pratama',
    date: '2026-12-11T11:10:00',
    items: 4,
    total: 1120000,
    payment: 'QRIS',
    status: 'Dibatalkan',
  },
];

export const POS_PRODUCTS = [
  {
    id: 'PRD-001',
    name: 'Headphone Wireless Pro',
    sku: 'ELK-001',
    category: 'Elektronik',
    price: 450000,
    stock: 24,
    image:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-002',
    name: 'Keyboard Mechanical RGB',
    sku: 'ELK-002',
    category: 'Elektronik',
    price: 680000,
    stock: 15,
    image:
      'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-003',
    name: 'Mouse Ergonomic Silent',
    sku: 'ELK-003',
    category: 'Elektronik',
    price: 215000,
    stock: 40,
    image:
      'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-004',
    name: 'Kemeja Linen Premium',
    sku: 'FSH-001',
    category: 'Fashion',
    price: 275000,
    stock: 32,
    image:
      'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-005',
    name: 'Jaket Bomber Waterproof',
    sku: 'FSH-002',
    category: 'Fashion',
    price: 420000,
    stock: 18,
    image:
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-006',
    name: 'Kopi Arabika Gayo 250g',
    sku: 'FNB-001',
    category: 'Makanan & Minuman',
    price: 85000,
    stock: 60,
    image:
      'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-007',
    name: 'Matcha Latte Powder 500g',
    sku: 'FNB-002',
    category: 'Makanan & Minuman',
    price: 125000,
    stock: 28,
    image:
      'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-008',
    name: 'Tumbler Stainless 750ml',
    sku: 'AKS-001',
    category: 'Aksesoris',
    price: 165000,
    stock: 45,
    image:
      'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'PRD-009',
    name: 'Tas Laptop Minimalis 15"',
    sku: 'AKS-002',
    category: 'Aksesoris',
    price: 340000,
    stock: 20,
    image:
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80',
  },
];
