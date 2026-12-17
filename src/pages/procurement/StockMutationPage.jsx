import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  Search,
  Eye,
  Trash2,
  Printer,
  Boxes,
  X,
} from 'lucide-react';
import { stockMutationService } from '../../services/stockMutationService';
import { warehouseService } from '../../services/branchWarehouseService';
import { productService } from '../../services/productService';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

export default function StockMutationPage({ type = 'MASUK' }) {
  const isMasuk = type === 'MASUK';
  const [mutations, setMutations] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedMutation, setSelectedMutation] = useState(null);

  const [formHeader, setFormHeader] = useState({
    from_warehouse_id: '',
    to_warehouse_id: '',
    mutation_date: new Date().toISOString().slice(0, 10),
    pic_name: 'Dedi Pratama',
    notes: '',
  });
  const [formItems, setFormItems] = useState([]);

  const loadData = useCallback(() => {
    Promise.all([
      stockMutationService.getAll(type),
      warehouseService.getAll(),
      productService.getAll(),
    ])
      .then(([mutData, whData, prodData]) => {
        setMutations(mutData);
        setWarehouses(whData.filter((w) => w.status === 'Aktif'));
        setProducts(prodData);
      })
      .catch(() => toast.error('Gagal memuat data mutasi gudang dari MySQL'));
  }, [type]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    const firstWh = warehouses[0];
    const secondWh = warehouses[1] || warehouses[0];
    const firstProd = products[0];

    setFormHeader({
      from_warehouse_id: firstWh ? String(firstWh.id) : '',
      to_warehouse_id: secondWh ? String(secondWh.id) : '',
      mutation_date: new Date().toISOString().slice(0, 10),
      pic_name: 'Dedi Pratama',
      notes: '',
    });
    setFormItems(firstProd ? [{ product_id: String(firstProd.id), qty: 1, notes: '' }] : []);
    setIsCreateOpen(true);
  };

  const addItemRow = () => {
    const firstProd = products[0];
    if (!firstProd) return;
    setFormItems((prev) => [...prev, { product_id: String(firstProd.id), qty: 1, notes: '' }]);
  };

  const updateItemRow = (idx, field, value) => {
    setFormItems((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row)));
  };

  const removeItemRow = (idx) => {
    setFormItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formHeader.pic_name.trim()) {
      toast.error('Nama PIC gudang wajib diisi');
      return;
    }
    if (formItems.length === 0) {
      toast.error('Minimal harus ada 1 item barang');
      return;
    }

    if (!isMasuk) {
      for (const item of formItems) {
        const prod = products.find((p) => String(p.id) === String(item.product_id));
        if (prod && Number(item.qty) > prod.stock) {
          toast.error(
            `Stok ${prod.name} tidak mencukupi (tersedia: ${prod.stock} ${prod.unit_code})`
          );
          return;
        }
      }
    }

    try {
      const res = await stockMutationService.create({
        type,
        from_warehouse_id: formHeader.from_warehouse_id
          ? Number(formHeader.from_warehouse_id)
          : null,
        to_warehouse_id: formHeader.to_warehouse_id ? Number(formHeader.to_warehouse_id) : null,
        mutation_date: formHeader.mutation_date,
        pic_name: formHeader.pic_name.trim(),
        notes: formHeader.notes.trim(),
        items: formItems.map((i) => ({
          product_id: Number(i.product_id),
          qty: Number(i.qty) || 1,
          notes: i.notes,
        })),
      });
      toast.success(
        `${isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'} ${res.mutation_number} berhasil! Stok di productsdetail diperbarui.`
      );
      setIsCreateOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan transaksi mutasi');
    }
  };

  const filteredMutations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return mutations;
    return mutations.filter(
      (m) =>
        m.mutation_number.toLowerCase().includes(q) ||
        (m.from_warehouse_name || '').toLowerCase().includes(q) ||
        (m.to_warehouse_name || '').toLowerCase().includes(q) ||
        (m.pic_name || '').toLowerCase().includes(q)
    );
  }, [mutations, search]);

  const totalUnits = useMemo(
    () =>
      mutations.reduce((sum, m) => sum + m.items.reduce((s, it) => s + Number(it.qty || 0), 0), 0),
    [mutations]
  );

  const Icon = isMasuk ? ArrowDownToLine : ArrowUpFromLine;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Gudang &rsaquo; Transaksi &rsaquo; Mutasi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}
          </h2>
          <p className="text-sm text-slate-500">
            {isMasuk
              ? 'Catat perpindahan stok masuk antar gudang/cabang (menambah stok satuan terkecil).'
              : 'Catat perpindahan stok keluar antar gudang/cabang (mengurangi stok satuan terkecil).'}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className={cn(
            'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition',
            isMasuk ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-amber-600 hover:bg-amber-700'
          )}
        >
          <Plus className="h-4 w-4" />
          Buat {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Dokumen {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}
            </span>
            <div
              className={cn(
                'rounded-lg p-2',
                isMasuk ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
              )}
            >
              <Icon className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{mutations.length}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Unit {isMasuk ? 'Masuk' : 'Keluar'} (Satuan Terkecil)
            </span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <p
            className={cn(
              'mt-3 text-2xl font-bold',
              isMasuk ? 'text-emerald-600' : 'text-amber-600'
            )}
          >
            {isMasuk ? '+' : '-'}
            {totalUnits.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor mutasi, gudang asal/tujuan, atau nama PIC..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. Mutasi</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 font-medium">Gudang Asal</th>
                <th className="px-5 py-3.5 font-medium">Gudang Tujuan</th>
                <th className="px-5 py-3.5 font-medium">PIC</th>
                <th className="px-5 py-3.5 text-center font-medium">Jumlah Item</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredMutations.map((mut) => (
                <tr key={mut.id} className="hover:bg-slate-50/70">
                  <td
                    className={cn(
                      'whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold',
                      isMasuk ? 'text-emerald-700' : 'text-amber-700'
                    )}
                  >
                    {mut.mutation_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(mut.mutation_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-700">
                    {mut.from_warehouse_name || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-slate-700">
                    {mut.to_warehouse_name || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-700">{mut.pic_name}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-semibold text-slate-700">
                    {mut.items.length} item
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedMutation(mut)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {filteredMutations.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Mutation Modal */}
      {isCreateOpen && (
        <DraggableModal
          title={`Input ${isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}`}
          subtitle="Perpindahan stok antar gudang dalam satuan terkecil."
          variant={isMasuk ? 'teal' : 'amber'}
          maxWidth="max-w-3xl"
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Gudang Asal
                </label>
                <select
                  required
                  value={formHeader.from_warehouse_id}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, from_warehouse_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih Gudang --</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} - {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Gudang Tujuan
                </label>
                <select
                  required
                  value={formHeader.to_warehouse_id}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, to_warehouse_id: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih Gudang --</option>
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.code} - {w.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal</label>
                <IndonesianDateInput
                  required
                  value={formHeader.mutation_date}
                  onChange={(val) => setFormHeader({ ...formHeader, mutation_date: val })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  PIC Gudang
                </label>
                <input
                  type="text"
                  required
                  value={formHeader.pic_name}
                  onChange={(e) => setFormHeader({ ...formHeader, pic_name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">Daftar Barang</h4>
                <button
                  type="button"
                  onClick={addItemRow}
                  className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Barang
                </button>
              </div>

              {formItems.map((row, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Produk
                    </label>
                    <select
                      value={row.product_id}
                      onChange={(e) => updateItemRow(idx, 'product_id', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-brand-500"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} - {p.name} (Stok: {p.stock} {p.unit_code})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Qty (Terkecil)
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={row.qty}
                      onChange={(e) => updateItemRow(idx, 'qty', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-brand-500"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                      Catatan
                    </label>
                    <input
                      type="text"
                      value={row.notes}
                      onChange={(e) => updateItemRow(idx, 'notes', e.target.value)}
                      placeholder="Opsional..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-brand-500"
                    />
                  </div>
                  <div className="flex justify-end sm:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Keterangan Mutasi
              </label>
              <textarea
                rows={2}
                value={formHeader.notes}
                onChange={(e) => setFormHeader({ ...formHeader, notes: e.target.value })}
                placeholder="Contoh: Transfer stok rutin ke cabang Bandung..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className={cn(
                  'rounded-lg px-5 py-2 text-sm font-semibold text-white',
                  isMasuk
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                )}
              >
                Simpan {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Detail Modal */}
      {selectedMutation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Berita Acara {isMasuk ? 'Mutasi Masuk' : 'Mutasi Keluar'}
                </h3>
                <p className="font-mono text-xs font-bold text-brand-600">
                  {selectedMutation.mutation_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMutation(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-400">Tanggal</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatDate(selectedMutation.mutation_date)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Gudang Asal</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedMutation.from_warehouse_name || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Gudang Tujuan</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedMutation.to_warehouse_name || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">PIC</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedMutation.pic_name}</p>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-right">Qty ({isMasuk ? 'Masuk' : 'Keluar'})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedMutation.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.product_sku}
                        </div>
                      </td>
                      <td
                        className={cn(
                          'px-3 py-2.5 text-right font-mono font-bold',
                          isMasuk ? 'text-emerald-700' : 'text-amber-700'
                        )}
                      >
                        {isMasuk ? '+' : '-'}
                        {item.qty} {item.unit_code || 'PCS'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak Berita Acara
              </button>
              <button
                type="button"
                onClick={() => setSelectedMutation(null)}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
