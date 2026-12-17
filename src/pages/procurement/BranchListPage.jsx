import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Store,
  CheckCircle2,
  Warehouse,
  Phone,
  User,
} from 'lucide-react';
import { branchService } from '../../services/branchWarehouseService';
import DraggableModal from '../../components/ui/DraggableModal';
import { cn } from '../../utils/cn';

const STATUSES = ['Aktif', 'Nonaktif'];

const statusBadgeStyles = {
  Aktif: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Nonaktif: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const EMPTY_FORM = {
  code: '',
  name: '',
  city: '',
  address: '',
  phone: '',
  manager_name: '',
  is_headquarters: false,
  status: 'Aktif',
};

export default function BranchListPage() {
  const [branches, setBranches] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    branchService
      .getAll()
      .then(setBranches)
      .catch(() => toast.error('Gagal memuat data toko/cabang dari MySQL'));
  }, []);

  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      const matchStatus = statusFilter === 'Semua' || b.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        (b.city || '').toLowerCase().includes(q) ||
        (b.manager_name || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [branches, search, statusFilter]);

  const summary = useMemo(() => {
    const active = branches.filter((b) => b.status === 'Aktif').length;
    const totalWarehouses = branches.reduce((sum, b) => sum + Number(b.warehouse_count || 0), 0);
    return { total: branches.length, active, totalWarehouses };
  }, [branches]);

  const openAddModal = () => {
    setEditingBranch(null);
    const nextCode = `CAB-${String(branches.length + 1).padStart(3, '0')}`;
    setFormData({ ...EMPTY_FORM, code: nextCode });
    setIsModalOpen(true);
  };

  const openEditModal = (branch) => {
    setEditingBranch(branch);
    setFormData({
      code: branch.code,
      name: branch.name,
      city: branch.city || '',
      address: branch.address || '',
      phone: branch.phone || '',
      manager_name: branch.manager_name || '',
      is_headquarters: Boolean(branch.is_headquarters),
      status: branch.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Kode dan nama cabang wajib diisi');
      return;
    }

    const payload = {
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      city: formData.city.trim(),
      address: formData.address.trim(),
      phone: formData.phone.trim(),
      manager_name: formData.manager_name.trim(),
      is_headquarters: formData.is_headquarters,
      status: formData.status,
    };

    try {
      if (editingBranch) {
        const updated = await branchService.update(editingBranch.id, payload);
        setBranches((prev) => prev.map((b) => (b.id === editingBranch.id ? updated : b)));
        toast.success(`Cabang "${updated.name}" diperbarui`);
      } else {
        const created = await branchService.create(payload);
        setBranches((prev) => [created, ...prev]);
        toast.success(`Cabang "${created.name}" ditambahkan ke MySQL`);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingBranch(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data cabang');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await branchService.remove(deleteTarget.id);
      setBranches((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      toast.success(`Cabang "${deleteTarget.name}" telah dihapus`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'Gagal menghapus cabang (pastikan tidak ada gudang yang masih terhubung)'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Administrator &rsaquo; Toko / Cabang
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Toko / Cabang Perusahaan</h2>
          <p className="text-sm text-slate-500">
            Kelola seluruh toko pusat dan cabang dalam satu perusahaan untuk operasional
            multi-cabang.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Cabang
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Toko / Cabang</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Store className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Cabang Aktif</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Gudang Terdaftar</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Warehouse className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalWarehouses}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama cabang, kota, atau kepala cabang..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="flex gap-2">
          {['Semua', ...STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                statusFilter === st
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Kode</th>
                <th className="px-5 py-3.5 font-medium">Nama Toko / Cabang</th>
                <th className="px-5 py-3.5 font-medium">Kepala Cabang &amp; Telp</th>
                <th className="px-5 py-3.5 font-medium">Kota</th>
                <th className="px-5 py-3.5 text-center font-medium">Jumlah Gudang</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredBranches.map((branch) => (
                <tr key={branch.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {branch.code}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{branch.name}</span>
                      {branch.is_headquarters && (
                        <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-700">
                          Pusat
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{branch.address || '-'}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 font-medium text-slate-800">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      {branch.manager_name || '-'}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {branch.phone || '-'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {branch.city || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-semibold text-slate-700">
                    {branch.warehouse_count ?? 0} Gudang
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[branch.status]
                      )}
                    >
                      {branch.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(branch)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Edit Cabang"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(branch)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus Cabang"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredBranches.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada cabang yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <DraggableModal
          title={editingBranch ? 'Edit Toko / Cabang' : 'Tambah Toko / Cabang'}
          subtitle="Tahan & geser header untuk memindahkan jendela"
          variant="sky"
          maxWidth="max-w-lg"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Cabang
                </label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="CAB-004"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-brand-500"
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Toko / Cabang
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Toko Cabang Semarang"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kepala Cabang
                </label>
                <input
                  type="text"
                  value={formData.manager_name}
                  onChange={(e) => setFormData({ ...formData, manager_name: e.target.value })}
                  placeholder="Nama Manager"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  No. Telepon
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="021-xxxx-xxxx"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kota</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="Semarang"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat</label>
              <textarea
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Alamat lengkap toko/cabang..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={formData.is_headquarters}
                onChange={(e) => setFormData({ ...formData, is_headquarters: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Tandai sebagai Kantor / Toko Pusat (Headquarters)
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
                {editingBranch ? 'Simpan Perubahan' : 'Tambah Cabang'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Cabang?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus cabang{' '}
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
