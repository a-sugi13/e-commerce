import { useState } from 'react';
import toast from 'react-hot-toast';
import { Store, Receipt, Bell, Save, RotateCcw } from 'lucide-react';

const STORAGE_KEY = 'sis_store_settings';

const DEFAULT_SETTINGS = {
  storeName: 'SIS Penjualan Modern',
  storeEmail: 'admin@sispenjualan.id',
  storePhone: '021-5550-1234',
  storeAddress: 'Jl. Sudirman No. 88, Jakarta Pusat',
  taxRate: 11,
  currency: 'IDR',
  receiptFooter:
    'Terima kasih telah berbelanja! Barang yang sudah dibeli tidak dapat dikembalikan.',
  autoPrintReceipt: false,
  lowStockAlert: true,
  lowStockThreshold: 20,
};

function loadInitialSettings() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    }
  } catch {
    // fallback ke default jika localStorage tidak tersedia
  }
  return DEFAULT_SETTINGS;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState(loadInitialSettings);

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    toast.success('Pengaturan toko berhasil disimpan!');
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem(STORAGE_KEY);
    toast.success('Pengaturan dikembalikan ke default');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Administrator &rsaquo; Pengaturan Toko
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Pengaturan Toko</h2>
          <p className="text-sm text-slate-500">
            Kelola informasi toko, konfigurasi pajak, struk kasir, dan notifikasi stok.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Default
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Profil Toko */}
        <section className="rounded-xl border border-surface-border bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Store className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-semibold text-slate-900">Profil Toko</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Toko</label>
              <input
                type="text"
                required
                value={settings.storeName}
                onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email Toko</label>
              <input
                type="email"
                required
                value={settings.storeEmail}
                onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">No. Telepon</label>
              <input
                type="text"
                value={settings.storePhone}
                onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Mata Uang</label>
              <select
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="IDR">IDR - Rupiah (Rp)</option>
                <option value="USD">USD - US Dollar ($)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Alamat Lengkap
              </label>
              <textarea
                rows={2}
                value={settings.storeAddress}
                onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
        </section>

        {/* Pajak & Struk */}
        <section className="rounded-xl border border-surface-border bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Receipt className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-semibold text-slate-900">Pajak &amp; Struk Kasir</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Tarif PPN (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.taxRate}
                onChange={(e) => setSettings({ ...settings, taxRate: Number(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">Cetak Struk Otomatis</p>
                <p className="text-xs text-slate-500">Buka dialog cetak setelah checkout POS</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoPrintReceipt}
                onChange={(e) => setSettings({ ...settings, autoPrintReceipt: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Catatan Kaki Struk (Footer)
              </label>
              <textarea
                rows={2}
                value={settings.receiptFooter}
                onChange={(e) => setSettings({ ...settings, receiptFooter: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
        </section>

        {/* Notifikasi Stok */}
        <section className="rounded-xl border border-surface-border bg-surface p-6 shadow-card">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Bell className="h-5 w-5 text-brand-600" />
            <h3 className="text-base font-semibold text-slate-900">Notifikasi Inventori</h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">Peringatan Stok Menipis</p>
                <p className="text-xs text-slate-500">Tampilkan badge peringatan pada produk</p>
              </div>
              <input
                type="checkbox"
                checked={settings.lowStockAlert}
                onChange={(e) => setSettings({ ...settings, lowStockAlert: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Batas Minimum Stok
              </label>
              <input
                type="number"
                min="1"
                value={settings.lowStockThreshold}
                onChange={(e) =>
                  setSettings({ ...settings, lowStockThreshold: Number(e.target.value) || 1 })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
