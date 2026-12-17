import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Warehouse, CheckCircle2, Store, User } from 'lucide-react';
import { branchService, warehouseService } from '../../services/branchWarehouseService';
import DraggableModal from '../../components/ui/DraggableModal';
import { cn } from '../../utils/cn';

const WAREHOUSE_TYPES = ['Gudang Utama', 'Gudang Cabang', 'Gudang Transit'];
const STATUSES = ['Aktif', 'Nonaktif'];

const typeBadgeStyles = {
  'Gudang Utama': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  'Gudang Cabang': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  'Gudang Transit': 'bg-amber-50 text-amber-700 ring-amber-600/20',
};

const statusBadgeStyles = {
  Aktif: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Nonaktif: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const EMPTY_FORM = {
  branch_id: '',
  code: '',
  name: '',
  type: 'Gudang Cabang',
  pic_name: '',
  address: '',
  status: 'Aktif',
};

export default function WarehouseListPage() {
  const [warehouses, setWarehouses] = useState([]);
  const [branches, setBranches] = useState([]);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    Promise.all([warehouseService.getAll(), branchService.getAll()])
      .then(([wData, bData]) => {
        setWarehouses(wData);
        setBranches(bData);
      })
      .catch(() => toast.error('Gagal memuat data gudang dari MySQL'));
  }, []);

  const filteredWarehouses = useMemo(() => {
    return warehouses.filter((w) => {
      const matchBranch = branchFilter === 'Semua' || String(w.branch_id) === String(branchFilter);
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        w.code.toLowerCase().includes(q) ||
        w.name.toLowerCase().includes(q) ||
        (w.branch_name || '').toLowerCase().includes(q) ||
        (w.pic_name || '').toLowerCase().includes(q);
      return matchBranch && matchSearch;
    });
  }, [warehouses, search, branchFilter]);

  const summary = useMemo(() => {
    const active = warehouses.filter((w) => w.status === 'Aktif').length;
    return { total: warehouses.length, active, totalBranches: branches.length };
  }, [warehouses, branches]);

  const openAddModal = () => {
    setEditingWarehouse(null);
    const nextCode = `GDG-${String(warehouses.length + 1).padStart(3, '0')}`;
    setFormData({
      ...EMPTY_FORM,
      code: nextCode,
      branch_id: branches[0] ? String(branches[0].id) : '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (wh) => {
    setEditingWarehouse(wh);
    setFormData({
      branch_id: String(wh.branch_id),
      code: wh.code,
      name: wh.name,
      type: wh.type,
      pic_name: wh.pic_name || '',
      address: wh.address || '',
      status: wh.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.branch_id || !formData.code.trim() || !formData.name.trim()) {
      toast.error('Cabang, kode gudang, dan nama gudang wajib diisi');
      return;
    }

    const payload = {
      branch_id: Number(formData.branch_id),
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      type: formData.type,
      pic_name: formData.pic_name.trim(),
      address: formData.address.trim(),
      status: formData.status,
    };

    try {
      if (editingWarehouse) {
        const updated = await warehouseService.update(editingWarehouse.id, payload);
        setWarehouses((prev) => prev.map((w) => (w.id === editingWarehouse.id ? updated : w)));
        toast.success(`Gudang "${updated.name}" diperbarui`);
      } else {
        const created = await warehouseService.create(payload);
        setWarehouses((prev) => [created, ...prev]);
        toast.success(`Gudang "${created.name}" ditambahkan ke MySQL`);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingWarehouse(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data gudang');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await warehouseService.remove(deleteTarget.id);
      setWarehouses((prev) => prev.filter((w) => w.id !== deleteTarget.id));
      toast.success(`Gudang "${deleteTarget.name}" telah dihapus`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus gudang');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Gudang &rsaquo; Setup
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Master Gudang</h2>
          <p className="text-sm text-slate-500">
            Kelola multi-gudang (Utama, Cabang, Transit) untuk penerimaan barang &amp; mutasi stok.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Gudang
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Gudang</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Warehouse className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Gudang Aktif</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Cabang</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Store className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalBranches}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama gudang, cabang, atau PIC..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
        >
          <option value="Semua">Cabang: Semua</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.code} - {b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Kode</th>
                <th className="px-5 py-3.5 font-medium">Nama Gudang &amp; Alamat</th>
                <th className="px-5 py-3.5 font-medium">Toko / Cabang</th>
                <th className="px-5 py-3.5 text-center font-medium">Tipe</th>
                <th className="px-5 py-3.5 font-medium">PIC Gudang</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredWarehouses.map((wh) => (
                <tr key={wh.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {wh.code}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{wh.name}</div>
                    <div className="mt-0.5 text-xs text-slate-500">{wh.address || '-'}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      {wh.branch_code} &mdash; {wh.branch_name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        typeBadgeStyles[wh.type]
                      )}
                    >
                      {wh.type}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      {wh.pic_name || '-'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[wh.status]
                      )}
                    >
                      {wh.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(wh)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Edit Gudang"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(wh)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus Gudang"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredWarehouses.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada gudang yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <DraggableModal
          title={editingWarehouse ? 'Edit Gudang' : 'Tambah Gudang Baru'}
          subtitle="Tahan & geser header untuk memindahkan jendela"
          variant="emerald"
          maxWidth="max-w-lg"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Toko / Cabang
              </label>
              <select
                required
                value={formData.branch_id}
                onChange={(e) => setFormData({ ...formData, branch_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">-- Pilih Cabang --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} - {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Gudang
                </label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="GDG-005"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tipe Gudang
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  {WAREHOUSE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Gudang</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Gudang Cabang Semarang"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  PIC Gudang
                </label>
                <input
                  type="text"
                  value={formData.pic_name}
                  onChange={(e) => setFormData({ ...formData, pic_name: e.target.value })}
                  placeholder="Nama Kepala Gudang"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat</label>
              <textarea
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Alamat lokasi gudang..."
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
                {editingWarehouse ? 'Simpan Perubahan' : 'Tambah Gudang'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Gudang?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus gudang{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span>?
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
