import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Tag,
  CalendarRange,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { productPriceService } from '../../services/productPriceService';
import { productService } from '../../services/productService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const todayStr = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  product_id: '',
  period_start: todayStr(),
  period_end: '',
  buy_price: '',
  sell_price: '',
  notes: '',
  is_active: true,
};

function getPeriodStatus(row) {
  if (!row.is_active) {
    return { label: 'Nonaktif', style: 'bg-slate-100 text-slate-600 ring-slate-500/20' };
  }
  const today = todayStr();
  const start = String(row.period_start || '').slice(0, 10);
  const end = row.period_end ? String(row.period_end).slice(0, 10) : null;

  if (start > today) {
    return { label: 'Terjadwal', style: 'bg-sky-50 text-sky-700 ring-sky-600/20' };
  }
  if (end && end < today) {
    return { label: 'Berakhir', style: 'bg-amber-50 text-amber-700 ring-amber-600/20' };
  }
  return { label: 'Aktif', style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' };
}

export default function ProductPricePage() {
  const [prices, setPrices] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [periodDateFilter, setPeriodDateFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = (periodDate = periodDateFilter) => {
    const params = periodDate ? { period_date: periodDate } : {};
    Promise.all([productPriceService.getAll(params), productService.getAll()])
      .then(([priceData, prodData]) => {
        setPrices(priceData);
        setProducts(prodData);
      })
      .catch(() => toast.error('Gagal memuat data Harga Produk dari MySQL'));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodDateFilter]);

  const filteredPrices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return prices;
    return prices.filter(
      (p) =>
        (p.product_name || '').toLowerCase().includes(q) ||
        (p.product_sku || '').toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q)
    );
  }, [prices, search]);

  const pagination = usePagination(filteredPrices, 15);

  const summary = useMemo(() => {
    let active = 0;
    let scheduled = 0;
    prices.forEach((p) => {
      const st = getPeriodStatus(p).label;
      if (st === 'Aktif') active += 1;
      if (st === 'Terjadwal') scheduled += 1;
    });
    return { total: prices.length, active, scheduled };
  }, [prices]);

  const openAddModal = () => {
    setEditingRow(null);
    setFormData({
      ...EMPTY_FORM,
      product_id: products[0] ? String(products[0].id) : '',
      period_start: todayStr(),
    });
    setIsModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditingRow(row);
    setFormData({
      product_id: String(row.product_id),
      period_start: String(row.period_start || '').slice(0, 10),
      period_end: row.period_end ? String(row.period_end).slice(0, 10) : '',
      buy_price: String(row.buy_price),
      sell_price: String(row.sell_price),
      notes: row.notes || '',
      is_active: Boolean(row.is_active),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.product_id || !formData.period_start) {
      toast.error('Produk dan tanggal mulai periode wajib diisi');
      return;
    }
    const buyPrice = Number(formData.buy_price);
    const sellPrice = Number(formData.sell_price);
    if (Number.isNaN(buyPrice) || buyPrice < 0) {
      toast.error('Harga beli tidak valid');
      return;
    }
    if (Number.isNaN(sellPrice) || sellPrice <= 0) {
      toast.error('Harga jual harus lebih dari 0');
      return;
    }
    if (formData.period_end && formData.period_end < formData.period_start) {
      toast.error('Tanggal akhir periode tidak boleh sebelum tanggal mulai');
      return;
    }

    const payload = {
      product_id: Number(formData.product_id),
      period_start: formData.period_start,
      period_end: formData.period_end || null,
      buy_price: buyPrice,
      sell_price: sellPrice,
      notes: formData.notes.trim(),
      is_active: formData.is_active,
    };

    try {
      if (editingRow) {
        await productPriceService.update(editingRow.id, payload);
        toast.success('Harga periode berhasil diperbarui');
      } else {
        await productPriceService.create(payload);
        toast.success('Harga periode berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan harga periode');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await productPriceService.remove(deleteTarget.id);
      toast.success('Harga periode berhasil dihapus');
      setDeleteTarget(null);
      loadData();
    } catch {
      toast.error('Gagal menghapus harga periode');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Setup
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Setup Harga Produk (Per Periode)</h2>
          <p className="text-sm text-slate-500">
            Kelola harga beli (HPP/HNA) dan harga jual produk berdasarkan periode berlaku.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Harga Periode
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Aturan Harga</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Tag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Berlaku Saat Ini</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Terjadwal (Akan Datang)</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-sky-600">{summary.scheduled}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk, SKU, atau keterangan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="flex items-center gap-2">
          <CalendarRange className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-medium text-slate-500">Cek Tanggal:</span>
          <IndonesianDateInput
            value={periodDateFilter}
            onChange={(val) => setPeriodDateFilter(val)}
            className="w-36 py-1.5"
          />
          {periodDateFilter && (
            <button
              type="button"
              onClick={() => setPeriodDateFilter('')}
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Produk</th>
                <th className="px-5 py-3.5 font-medium">Periode Berlaku</th>
                <th className="px-5 py-3.5 text-right font-medium">Harga Beli</th>
                <th className="px-5 py-3.5 text-right font-medium">Harga Jual</th>
                <th className="px-5 py-3.5 text-center font-medium">Margin</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map((row) => {
                const status = getPeriodStatus(row);
                const margin =
                  row.buy_price > 0
                    ? (((row.sell_price - row.buy_price) / row.buy_price) * 100).toFixed(1)
                    : null;
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{row.product_name}</div>
                      <div className="font-mono text-xs text-slate-400">
                        {row.product_sku} &bull; {row.unit_code || 'PCS'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-700">
                      <div className="font-medium">
                        {formatDate(row.period_start)} &ndash;{' '}
                        {row.period_end ? formatDate(row.period_end) : 'Seterusnya'}
                      </div>
                      {row.notes && <div className="text-[11px] text-slate-400">{row.notes}</div>}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right text-slate-600">
                      {formatCurrency(row.buy_price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                      {formatCurrency(row.sell_price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-mono text-xs text-emerald-700">
                      {margin !== null ? `${margin}%` : '-'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                          status.style
                        )}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                          title="Edit Harga"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(row)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus Harga"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredPrices.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada data harga produk per periode. Klik &quot;Tambah Harga Periode&quot;
                    untuk mulai mengatur harga.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <DraggableModal
          title={editingRow ? 'Edit Harga Periode' : 'Tambah Harga Periode Baru'}
          subtitle="Harga periode yang sedang aktif otomatis disinkronkan ke harga jual produk."
          variant="sky"
          maxWidth="max-w-lg"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Produk</label>
              <select
                required
                value={formData.product_id}
                onChange={(e) => setFormData({ ...formData, product_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">-- Pilih Produk --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} - {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Mulai Berlaku *
                </label>
                <IndonesianDateInput
                  required
                  value={formData.period_start}
                  onChange={(val) => setFormData({ ...formData, period_start: val })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Berakhir (Opsional)
                </label>
                <IndonesianDateInput
                  value={formData.period_end}
                  onChange={(val) => setFormData({ ...formData, period_end: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Harga Beli / HPP (Rp)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={formData.buy_price}
                  onChange={(e) => setFormData({ ...formData, buy_price: e.target.value })}
                  placeholder="10000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Harga Jual (Rp) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.sell_price}
                  onChange={(e) => setFormData({ ...formData, sell_price: e.target.value })}
                  placeholder="15000"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Keterangan Periode
              </label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Contoh: Harga Reguler Q1 2026 / Promo Akhir Tahun"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Aktifkan aturan harga ini
            </label>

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
                {editingRow ? 'Simpan Perubahan' : 'Simpan Harga'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Harga Periode?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Hapus aturan harga untuk{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.product_name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
