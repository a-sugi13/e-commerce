import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { Plus, Search, Wallet, ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const CATEGORIES = [
  'Top-up Kas',
  'ATK & Operasional',
  'Transportasi',
  'Listrik & Air',
  'Konsumsi',
  'Perawatan Toko',
  'Lainnya',
];

const EMPTY_FORM = {
  tx_date: new Date().toISOString().slice(0, 10),
  type: 'KELUAR',
  category: 'ATK & Operasional',
  description: '',
  amount: '',
  pic_name: 'Admin Toko',
};

export default function PettyCashPage() {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const loadData = () => {
    api
      .get('/petty-cash')
      .then((res) => setEntries(res.data))
      .catch(() => toast.error('Gagal memuat data Petty Cash dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const summary = useMemo(() => {
    const totalIn = entries
      .filter((e) => e.type === 'MASUK')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const totalOut = entries
      .filter((e) => e.type === 'KELUAR')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    return { balance: totalIn - totalOut, totalIn, totalOut };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const matchType = typeFilter === 'Semua' || e.type === typeFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        e.voucher_number.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.pic_name.toLowerCase().includes(q);
      return matchType && matchSearch;
    });
  }, [entries, search, typeFilter]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const amount = Number(formData.amount);
    if (!formData.description.trim() || Number.isNaN(amount) || amount <= 0) {
      toast.error('Keterangan dan nominal (> 0) wajib diisi');
      return;
    }
    try {
      const { data } = await api.post('/petty-cash', { ...formData, amount });
      setEntries((prev) => [data, ...prev]);
      toast.success(`Voucher ${data.voucher_number} berhasil dicatat!`);
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mencatat Petty Cash');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Keuangan &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Petty Cash (Kas Kecil)</h2>
          <p className="text-sm text-slate-500">
            Catat pengisian kas kecil (Top-up) dan pengeluaran operasional harian toko.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormData(EMPTY_FORM);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Catat Transaksi Kas
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Saldo Kas Kecil</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.balance)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Kas Masuk</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            +{formatCurrency(summary.totalIn)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Kas Keluar</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            -{formatCurrency(summary.totalOut)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor voucher, keterangan, kategori, atau PIC..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="flex gap-2">
          {['Semua', 'MASUK', 'KELUAR'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                typeFilter === t
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {t === 'Semua' ? 'Semua' : t === 'MASUK' ? 'Kas Masuk' : 'Kas Keluar'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. Voucher</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 text-center font-medium">Tipe</th>
                <th className="px-5 py-3.5 font-medium">Kategori &amp; Keterangan</th>
                <th className="px-5 py-3.5 font-medium">PIC</th>
                <th className="px-5 py-3.5 text-right font-medium">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredEntries.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {item.voucher_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(item.tx_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        item.type === 'MASUK'
                          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                          : 'bg-rose-50 text-rose-700 ring-rose-600/20'
                      )}
                    >
                      {item.type === 'MASUK' ? 'Kas Masuk' : 'Kas Keluar'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{item.category}</div>
                    <div className="text-xs text-slate-500">{item.description}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{item.pic_name}</td>
                  <td
                    className={cn(
                      'whitespace-nowrap px-5 py-3.5 text-right font-bold',
                      item.type === 'MASUK' ? 'text-emerald-600' : 'text-rose-600'
                    )}
                  >
                    {item.type === 'MASUK' ? '+' : '-'}
                    {formatCurrency(item.amount)}
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi Petty Cash.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Modal */}
      {isModalOpen && (
        <DraggableModal
          title="Catat Transaksi Petty Cash"
          subtitle="Tahan & geser header untuk memindahkan jendela"
          variant="amber"
          maxWidth="max-w-md"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tipe</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="KELUAR">Kas Keluar (Pengeluaran)</option>
                  <option value="MASUK">Kas Masuk (Top-up)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal</label>
                <IndonesianDateInput
                  required
                  value={formData.tx_date}
                  onChange={(val) => setFormData({ ...formData, tx_date: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Kategori</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="150000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Keterangan</label>
              <input
                type="text"
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Contoh: Beli kertas struk thermal 10 roll"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">PIC</label>
              <input
                type="text"
                required
                value={formData.pic_name}
                onChange={(e) => setFormData({ ...formData, pic_name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Simpan Transaksi
              </button>
            </div>
          </form>
        </DraggableModal>
      )}
    </div>
  );
}
