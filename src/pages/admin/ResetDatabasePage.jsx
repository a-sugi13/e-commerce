import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Trash2,
  Download,
  ArrowLeft,
  AlertTriangle,
  Database,
  SlidersHorizontal,
  ArrowLeftRight,
  Receipt,
  X,
} from 'lucide-react';
import api from '../../services/api';

const MASTER_FILE_ITEMS = [
  { key: 'products', label: 'Master Produk & Stok Detail' },
  { key: 'product_price_periods', label: 'Harga Produk (Per Periode)' },
  { key: 'suppliers', label: 'Master Supplier / PBF' },
  { key: 'customers', label: 'Master Pelanggan' },
  { key: 'warehouses', label: 'Master Gudang' },
  { key: 'users_non_admin', label: 'User Non-Admin' },
];

const PARAMETER_ITEMS = [
  { key: 'item_groups', label: 'Kelompok Barang' },
  { key: 'item_subgroups', label: 'Sub Kelompok Barang' },
  { key: 'units', label: 'Satuan Barang' },
  { key: 'unit_conversions', label: 'Konversi Satuan' },
];

const PROCUREMENT_TX_ITEMS = [
  { key: 'purchase_requests', label: 'Purchase Request (PR)' },
  { key: 'purchase_orders', label: 'Purchase Order (PO)' },
  { key: 'goods_receipts', label: 'Penerimaan Barang (GRN & Batch)' },
  { key: 'po_returns', label: 'Return PO ke Supplier' },
  { key: 'stock_mutations', label: 'Mutasi Stok Masuk & Keluar' },
];

const SALES_FINANCE_ITEMS = [
  { key: 'transactions', label: 'Transaksi Penjualan (POS)' },
  { key: 'petty_cash', label: 'Petty Cash (Kas Kecil)' },
  { key: 'ap_bills', label: 'Tagihan Supplier (AP)' },
  { key: 'ap_payments', label: 'Kasir Pembayaran (AP)' },
];

export default function ResetDatabasePage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState([]);
  const [backingUp, setBackingUp] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [executing, setExecuting] = useState(false);

  const toggleItem = (key) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const selectGroup = (items) => {
    const keys = items.map((i) => i.key);
    setSelected((prev) => Array.from(new Set([...prev, ...keys])));
  };

  const clearGroup = (items) => {
    const keys = new Set(items.map((i) => i.key));
    setSelected((prev) => prev.filter((k) => !keys.has(k)));
  };

  const handleBackup = async () => {
    setBackingUp(true);
    try {
      const response = await api.get('/admin/backup-database', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute(
        'download',
        `backup_sis_apotek_${new Date().toISOString().slice(0, 10)}.json`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Backup database berhasil diunduh!');
    } catch {
      toast.error('Gagal mengunduh backup database');
    } finally {
      setBackingUp(false);
    }
  };

  const handleExecuteReset = async () => {
    if (confirmText.trim().toUpperCase() !== 'RESET') {
      toast.error('Ketik kata RESET untuk melanjutkan');
      return;
    }
    setExecuting(true);
    try {
      const { data } = await api.post('/admin/reset-database', { targets: selected });
      toast.success(`Berhasil mengosongkan ${data.cleared?.length || selected.length} tabel.`);
      setSelected([]);
      setConfirmText('');
      setIsConfirmOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menjalankan reset database');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
              ADMINISTRASI SISTEM
            </span>
            <h2 className="flex items-center gap-2 text-2xl font-bold text-rose-600">
              <Trash2 className="h-5 w-5" />
              Form Reset Database
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Beri tanda ceklis (✓) untuk memilih data transaksi atau master yang ingin dikosongkan.
            Konfigurasi sistem dan akun Admin tetap terlindungi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={backingUp}
            onClick={handleBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-500 bg-emerald-50/70 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {backingUp ? 'Mengunduh Backup...' : 'Backup Database Dulu'}
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Batal / Tutup
          </button>
        </div>
      </div>

      {/* Warning Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-950 shadow-sm">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div>
            <p className="font-bold text-slate-900">
              Perhatian &amp; Prosedur Keamanan Sebelum Reset:
            </p>
            <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-slate-700">
              <li>
                Sebelum database di-reset, lakukan proses backup terlebih dahulu melalui tombol di
                pojok kanan atas.
              </li>
              <li className="font-semibold text-rose-600">
                Hati-hati saat memilih data yang ingin dihapus! Proses penghapusan data bersifat
                permanen dan tidak dapat dibatalkan.
              </li>
              <li>
                Menu master (Konfigurasi Aplikasi, Hak Akses RBAC, Akun Administrator Utama) akan
                tetap dipertahankan demi keamanan sistem.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Row 1: MASTER FILE & PARAMETER */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* MASTER FILE */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Database className="h-4 w-4 text-slate-500" />
              <span>MASTER FILE</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectGroup(MASTER_FILE_ITEMS)}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={() => clearGroup(MASTER_FILE_ITEMS)}
                className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 p-5 sm:grid-cols-2">
            {MASTER_FILE_ITEMS.map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 hover:text-slate-900"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(item.key)}
                  onChange={() => toggleItem(item.key)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* PARAMETER */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <SlidersHorizontal className="h-4 w-4 text-slate-500" />
              <span>PARAMETER / REFERENSI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => selectGroup(PARAMETER_ITEMS)}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                Pilih Semua
              </button>
              <button
                type="button"
                onClick={() => clearGroup(PARAMETER_ITEMS)}
                className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-50"
              >
                Batal
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 p-5 sm:grid-cols-2">
            {PARAMETER_ITEMS.map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-700 hover:text-slate-900"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(item.key)}
                  onChange={() => toggleItem(item.key)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: TRANSAKSI PENGADAAN & GUDANG */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <ArrowLeftRight className="h-4 w-4" />
            <span>MENU: PENGADAAN &amp; GUDANG (TRANSAKSI)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectGroup(PROCUREMENT_TX_ITEMS)}
              className="rounded-md border border-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
            >
              Pilih Semua Pengadaan
            </button>
            <button
              type="button"
              onClick={() => clearGroup(PROCUREMENT_TX_ITEMS)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-50"
            >
              Batal
            </button>
          </div>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {PROCUREMENT_TX_ITEMS.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200/80 px-3.5 py-2.5 text-xs font-medium text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50/30"
            >
              <input
                type="checkbox"
                checked={selected.includes(item.key)}
                onChange={() => toggleItem(item.key)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Row 3: TRANSAKSI PENJUALAN & KEUANGAN */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Receipt className="h-4 w-4" />
            <span>MENU: PENJUALAN (POS) &amp; KEUANGAN (AP)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => selectGroup(SALES_FINANCE_ITEMS)}
              className="rounded-md border border-blue-500 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
            >
              Pilih Semua Transaksi
            </button>
            <button
              type="button"
              onClick={() => clearGroup(SALES_FINANCE_ITEMS)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-50"
            >
              Batal
            </button>
          </div>
        </div>
        <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
          {SALES_FINANCE_ITEMS.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200/80 px-3.5 py-2.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/30"
            >
              <input
                type="checkbox"
                checked={selected.includes(item.key)}
                onChange={() => toggleItem(item.key)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-rose-200 bg-white p-4 shadow-card sm:flex-row">
        <div className="text-xs text-slate-600">
          <span className="font-bold text-rose-600">{selected.length}</span> kategori data dipilih
          untuk dikosongkan.
        </div>
        <div className="flex items-center gap-2">
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected([])}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hapus Semua Centang
            </button>
          )}
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={() => {
              setConfirmText('');
              setIsConfirmOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
            Eksekusi Reset Database
          </button>
        </div>
      </div>

      {/* Safety Confirmation Modal */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
                <h3 className="text-base font-bold">Konfirmasi Reset Database</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">
              Anda akan menghapus secara permanen{' '}
              <strong className="text-rose-600">{selected.length} kategori data</strong> dari
              database MySQL. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-4">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Ketik <span className="font-mono font-bold text-rose-600">RESET</span> untuk
                konfirmasi:
              </label>
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="RESET"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-rose-500"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={executing || confirmText.trim().toUpperCase() !== 'RESET'}
                onClick={handleExecuteReset}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {executing ? 'Menghapus...' : 'Ya, Reset Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
