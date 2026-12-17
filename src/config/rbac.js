export const MENU_GROUPS = [
  {
    key: 'utama',
    label: 'Utama',
    items: [
      {
        path: '/',
        key: 'dashboard',
        label: 'Dashboard Utama',
        description: 'Halaman ringkasan statistik omzet, stok, dan aktivitas harian apotek',
      },
      {
        path: '/pos',
        key: 'pos',
        label: 'Penjualan',
        description: 'Transaksi penjualan obat & alkes harian, scan barcode, dan cetak struk',
      },
      {
        path: '/member-orders',
        key: 'member_orders',
        label: 'Pesanan Online',
        description: 'Daftar pesanan online dari member terverifikasi (konfirmasi, proses & potong stok)',
      },
      {
        path: '/customers',
        key: 'customers',
        label: 'Data Pelanggan',
        description: 'Pengelolaan data pasien/pelanggan apotek dan riwayat pembeliannya',
      },
      {
        path: '/transactions',
        key: 'transactions',
        label: 'Riwayat Transaksi',
        description: 'Daftar transaksi penjualan kasir beserta detail item dan pembayaran',
      },
    ],
  },
  {
    key: 'pengadaan_setup',
    label: 'Pengadaan — Setup',
    items: [
      {
        path: '/procurement/setup/item-groups',
        key: 'item_groups',
        label: 'Kelompok Barang',
        description: 'Master pengelompokan kategori utama produk obat & alkes',
      },
      {
        path: '/procurement/setup/item-subgroups',
        key: 'item_subgroups',
        label: 'Sub Kelompok Barang',
        description: 'Master sub kategori produk di bawah kelompok barang',
      },
      {
        path: '/procurement/setup/master-items',
        key: 'master_items',
        label: 'Master Barang',
        description: 'Katalog identitas produk (SKU, barcode, zat aktif, golongan, satuan)',
      },
      {
        path: '/procurement/setup/product-prices',
        key: 'product_prices',
        label: 'Harga Produk (Periode)',
        description: 'Pengaturan harga beli (HPP/HNA) dan harga jual berdasarkan periode berlaku',
      },
      {
        path: '/procurement/setup/units',
        key: 'units',
        label: 'Satuan Barang',
        description: 'Master satuan terkecil dan satuan beli (Pcs, Strip, Box, Botol, dll)',
      },
      {
        path: '/procurement/setup/unit-conversions',
        key: 'unit_conversions',
        label: 'Konversi Satuan',
        description: 'Aturan konversi satuan beli ke satuan jual terkecil (misal 1 Box = 10 Strip)',
      },
      {
        path: '/procurement/setup/min-max-stock',
        key: 'min_max_stock',
        label: 'Minimum Maximum Stok',
        description: 'Pengaturan batas stok minimum dan maksimum untuk peringatan reorder',
      },
      {
        path: '/procurement/setup/suppliers',
        key: 'suppliers',
        label: 'Supplier / PBF',
        description: 'Master data Pedagang Besar Farmasi (PBF) dan distributor resmi',
      },
    ],
  },
  {
    key: 'pengadaan_transaksi',
    label: 'Pengadaan — Transaksi',
    items: [
      {
        path: '/procurement/transactions/purchase-request',
        key: 'purchase_request',
        label: 'Purchase Request (PR)',
        description: 'Pengajuan permintaan pembelian barang sebelum dibuatkan PO',
      },
      {
        path: '/procurement/transactions/purchase-order',
        key: 'purchase_order',
        label: 'Purchase Order (PO)',
        description: 'Pembuatan dan penerbitan surat pesanan resmi ke supplier/PBF',
      },
      {
        path: '/procurement/transactions/return-po',
        key: 'return_po',
        label: 'Return PO',
        description: 'Pengembalian barang rusak atau mendekati kedaluwarsa ke supplier',
      },
    ],
  },
  {
    key: 'gudang',
    label: 'Gudang & Inventori',
    items: [
      {
        path: '/procurement/setup/warehouses',
        key: 'warehouses',
        label: 'Master Gudang',
        description: 'Pengelolaan daftar gudang penyimpanan dan rak obat',
      },
      {
        path: '/procurement/warehouse/stocks',
        key: 'warehouse_stocks',
        label: 'Monitoring Stok & Batch',
        description: 'Pemantauan stok per gudang, nomor batch, dan tanggal kedaluwarsa (FEFO)',
      },
      {
        path: '/procurement/warehouse/goods-receipt',
        key: 'goods_receipt',
        label: 'Penerimaan Barang (GRN)',
        description: 'Verifikasi penerimaan barang dari PO beserta pencatatan batch & ED',
      },
      {
        path: '/procurement/warehouse/mutation-in',
        key: 'mutation_in',
        label: 'Mutasi Masuk',
        description: 'Pencatatan perpindahan stok masuk antar gudang/cabang',
      },
      {
        path: '/procurement/warehouse/mutation-out',
        key: 'mutation_out',
        label: 'Mutasi Keluar',
        description: 'Pencatatan perpindahan stok keluar antar gudang/cabang',
      },
      {
        path: '/procurement/warehouse/closing',
        key: 'warehouse_closing',
        label: 'Tutup Buku Gudang',
        description: 'Kunci transaksi gudang & simpan snapshot saldo akhir per periode bulanan',
      },
      {
        path: '/procurement/warehouse/stock-opname',
        key: 'stock_opname',
        label: 'Stok Opname',
        description: 'Perhitungan stok fisik akhir bulan dan identifikasi selisih (GAP) stok',
      },
      {
        path: '/procurement/warehouse/stock-adjustment',
        key: 'stock_adjustment',
        label: 'Stok Adjustment',
        description: 'Penyesuaian stok sistem berdasarkan selisih (GAP) hasil Stok Opname',
      },
    ],
  },
  {
    key: 'keuangan',
    label: 'Keuangan & AP',
    items: [
      {
        path: '/finance/petty-cash',
        key: 'petty_cash',
        label: 'Petty Cash (Kas Kecil)',
        description: 'Pencatatan pemasukan dan pengeluaran operasional kas kecil apotek',
      },
      {
        path: '/finance/ap-bills',
        key: 'ap_bills',
        label: 'Tagihan Supplier (AP)',
        description: 'Verifikasi faktur pembelian dan pemantauan jatuh tempo hutang dagang',
      },
      {
        path: '/finance/ap-cashier',
        key: 'ap_cashier',
        label: 'Kasir Pembayaran (AP)',
        description: 'Pelunasan dan pencatatan bukti pembayaran tagihan ke supplier',
      },
      {
        path: '/finance/daily-closing',
        key: 'daily_closing',
        label: 'Tutup Kasir Harian (Z-Report)',
        description: 'Proses tutup kasir harian, hitung uang fisik laci, selisih kas, dan cetak Z-Report',
      },
    ],
  },
  {
    key: 'sdm',
    label: 'SDM (Sumber Daya Manusia)',
    items: [
      {
        path: '/sdm/setup/genders',
        key: 'sdm_genders',
        label: 'Setup Jenis Kelamin',
        description: 'Master referensi pilihan jenis kelamin karyawan',
      },
      {
        path: '/sdm/setup/marital-statuses',
        key: 'sdm_marital_statuses',
        label: 'Setup Status Perkawinan',
        description: 'Master referensi status perkawinan karyawan',
      },
      {
        path: '/sdm/setup/educations',
        key: 'sdm_educations',
        label: 'Setup Pendidikan Terakhir',
        description: 'Master referensi jenjang pendidikan karyawan',
      },
      {
        path: '/sdm/setup/positions',
        key: 'sdm_positions',
        label: 'Setup Jabatan',
        description: 'Master referensi jabatan apotek (Owner, APJ, TTK, Kasir, dll)',
      },
      {
        path: '/sdm/setup/employment-types',
        key: 'sdm_employment_types',
        label: 'Setup Tipe Karyawan',
        description: 'Master referensi tipe kepegawaian (Tetap, Kontrak, Magang, dll)',
      },
      {
        path: '/sdm/employees',
        key: 'sdm_employees',
        label: 'Data Karyawan Apotek',
        description: 'Pengelolaan biodata karyawan, tenaga kefarmasian (APJ/TTK), STR/SIPA & penempatan cabang',
      },
    ],
  },
  {
    key: 'laporan',
    label: 'Laporan',
    items: [
      {
        path: '/reports',
        key: 'sales_report',
        label: 'Laporan Penjualan',
        description: 'Rekapitulasi dan grafik omzet penjualan harian maupun bulanan',
      },
      {
        path: '/reports/physical-inventory',
        key: 'physical_inventory',
        label: 'Persediaan Fisik & Harga',
        description: 'Laporan mutasi stok fisik dan nilai rupiah (Saldo Awal, Masuk, Keluar, Akhir & Usia Stok)',
      },
      {
        path: '/reports/purchase-chart',
        key: 'purchase_chart',
        label: 'Grafik Pembelian',
        description: 'Visualisasi tren nilai pembelian barang per periode',
      },
      {
        path: '/reports/purchase-history',
        key: 'purchase_history',
        label: 'Riwayat Pembelian',
        description: 'Daftar histori pembelian barang dari supplier/PBF',
      },
      {
        path: '/reports/master/products',
        key: 'report_products',
        label: 'Daftar Produk',
        description: 'Laporan cetak dan ekspor seluruh master produk apotek',
      },
      {
        path: '/reports/master/suppliers',
        key: 'report_suppliers',
        label: 'Daftar Supplier',
        description: 'Laporan cetak dan ekspor seluruh data supplier/PBF',
      },
      {
        path: '/reports/master/customers',
        key: 'report_customers',
        label: 'Daftar Pelanggan',
        description: 'Laporan cetak dan ekspor seluruh data pelanggan apotek',
      },
    ],
  },
  {
    key: 'administrator',
    label: 'Administrator Sistem',
    items: [
      {
        path: '/settings',
        key: 'settings',
        label: 'Pengaturan Toko',
        description: 'Konfigurasi identitas apotek, alamat, SIA/SIPA, dan struk',
      },
      {
        path: '/admin/organizations',
        key: 'organizations',
        label: 'Setup Organisasi',
        description: 'Struktur hierarki PT/Apotek Induk, Cabang Apotek, dan Unit/Gudang',
      },
      {
        path: '/admin/number-formats',
        key: 'number_formats',
        label: 'Format Nomor Transaksi',
        description: 'Pengaturan penomoran otomatis untuk PO, GRN, PR, dan invoice',
      },
      {
        path: '/users',
        key: 'users',
        label: 'Manajemen Pengguna',
        description: 'Kelola akun pengguna, reset kata sandi, dan status aktif/nonaktif',
      },
      {
        path: '/admin/role-permissions',
        key: 'role_permissions',
        label: 'Otorisasi Hak Akses Role',
        description: 'Mengatur izin akses menu dan fitur untuk setiap jabatan (RBAC)',
      },
      {
        path: '/admin/user-org-access',
        key: 'user_org_access',
        label: 'Detail Akses Cabang',
        description: 'Menentukan cabang apotek mana saja yang boleh diakses oleh setiap user',
      },
      {
        path: '/admin/reset-database',
        key: 'reset_database',
        label: 'Reset Database',
        description: 'Backup dan pengosongan data transaksi atau master secara selektif (Admin)',
      },
    ],
  },
];

export const ALL_MENU_PATHS = MENU_GROUPS.flatMap((g) => g.items.map((i) => i.path));

export const ROLE_DEFINITIONS = {
  Admin: {
    key: 'Admin',
    label: 'Administrator Sistem',
    shortLabel: 'Admin',
    description: 'Akses penuh seluruh modul termasuk manajemen pengguna & pengaturan sistem.',
    badgeStyle: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    solidBadge: 'bg-slate-900 text-white',
    allowedPaths: ['*'],
  },
  Owner: {
    key: 'Owner',
    label: 'Pemilik Apotek (Owner)',
    shortLabel: 'Owner',
    description: 'Monitoring penuh dashboard, laporan, keuangan, stok, dan pengadaan.',
    badgeStyle: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    solidBadge: 'bg-amber-400 text-slate-950',
    allowedPaths: ALL_MENU_PATHS.filter((p) => p !== '/admin/role-permissions'),
  },
  Apoteker: {
    key: 'Apoteker',
    label: 'Apoteker Penanggung Jawab (APJ)',
    shortLabel: 'Apoteker',
    description:
      'Kontrol master produk, harga periode, approval PR/PO, monitoring stok & batch (FEFO), laporan.',
    badgeStyle: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    solidBadge: 'bg-emerald-600 text-white',
    allowedPaths: [
      '/',
      '/products',
      '/procurement/setup/item-groups',
      '/procurement/setup/item-subgroups',
      '/procurement/setup/master-items',
      '/procurement/setup/product-prices',
      '/procurement/setup/units',
      '/procurement/setup/unit-conversions',
      '/procurement/setup/min-max-stock',
      '/procurement/setup/suppliers',
      '/procurement/transactions/purchase-request',
      '/procurement/transactions/purchase-order',
      '/procurement/transactions/return-po',
      '/procurement/warehouse/stocks',
      '/procurement/warehouse/goods-receipt',
      '/procurement/warehouse/mutation-in',
      '/procurement/warehouse/mutation-out',
      '/reports',
      '/reports/purchase-chart',
      '/reports/purchase-history',
      '/reports/master/products',
      '/reports/master/suppliers',
      '/transactions',
    ],
  },
  Purchasing: {
    key: 'Purchasing',
    label: 'Staf Pembelian (Purchasing)',
    shortLabel: 'Purchasing',
    description:
      'Mengelola PR, PO, Return PO, supplier, master barang, satuan, konversi, dan min-max stok.',
    badgeStyle: 'bg-sky-50 text-sky-700 ring-sky-600/20',
    solidBadge: 'bg-blue-600 text-white',
    allowedPaths: [
      '/',
      '/products',
      '/procurement/setup/item-groups',
      '/procurement/setup/item-subgroups',
      '/procurement/setup/master-items',
      '/procurement/setup/units',
      '/procurement/setup/unit-conversions',
      '/procurement/setup/min-max-stock',
      '/procurement/setup/suppliers',
      '/procurement/transactions/purchase-request',
      '/procurement/transactions/purchase-order',
      '/procurement/transactions/return-po',
      '/reports/purchase-chart',
      '/reports/purchase-history',
      '/reports/master/products',
      '/reports/master/suppliers',
    ],
  },
  Gudang: {
    key: 'Gudang',
    label: 'Staf Gudang / TTK',
    shortLabel: 'Gudang',
    description:
      'Penerimaan barang (GRN) dengan batch & ED, mutasi stok, monitoring stok & batch, retur fisik.',
    badgeStyle: 'bg-teal-50 text-teal-700 ring-teal-600/20',
    solidBadge: 'bg-cyan-500 text-slate-950',
    allowedPaths: [
      '/',
      '/procurement/setup/warehouses',
      '/procurement/warehouse/stocks',
      '/procurement/warehouse/goods-receipt',
      '/procurement/warehouse/mutation-in',
      '/procurement/warehouse/mutation-out',
      '/procurement/transactions/return-po',
    ],
  },
  Finance: {
    key: 'Finance',
    label: 'Staf Keuangan (Finance / AP)',
    shortLabel: 'Finance',
    description:
      'Petty cash, verifikasi tagihan supplier (AP), kasir pembayaran AP, dan rekonsiliasi laporan.',
    badgeStyle: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    solidBadge: 'bg-rose-600 text-white',
    allowedPaths: [
      '/',
      '/finance/petty-cash',
      '/finance/ap-bills',
      '/finance/ap-cashier',
      '/transactions',
      '/reports',
      '/reports/purchase-chart',
      '/reports/purchase-history',
    ],
  },
  Kasir: {
    key: 'Kasir',
    label: 'Kasir / Frontliner',
    shortLabel: 'Kasir',
    description: 'Transaksi penjualan POS harian, data pelanggan, dan riwayat transaksi.',
    badgeStyle: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
    solidBadge: 'bg-indigo-600 text-white',
    allowedPaths: ['/', '/pos', '/customers', '/transactions'],
  },
};

export const ROLE_LIST = Object.values(ROLE_DEFINITIONS);

let customPermissionsCache = {};

export function setCustomPermissionsCache(map) {
  customPermissionsCache = map || {};
}

export function normalizeRole(role) {
  if (role === 'Manager') return 'Apoteker';
  return ROLE_DEFINITIONS[role] ? role : 'Kasir';
}

export function getRoleMeta(role) {
  const key = normalizeRole(role);
  return ROLE_DEFINITIONS[key] || ROLE_DEFINITIONS.Kasir;
}

export function getEffectiveAllowedPaths(role) {
  const key = normalizeRole(role);
  if (key === 'Admin') return ['*'];
  if (Array.isArray(customPermissionsCache[key])) {
    return customPermissionsCache[key];
  }
  return ROLE_DEFINITIONS[key]?.allowedPaths || ['/'];
}

export function canAccessPath(role, pathname) {
  const allowed = getEffectiveAllowedPaths(role);
  if (allowed.includes('*')) return true;
  if (pathname === '/products' && allowed.includes('/procurement/setup/master-items')) return true;
  return allowed.includes(pathname);
}
