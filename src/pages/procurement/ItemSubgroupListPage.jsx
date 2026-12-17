import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, FolderTree, CheckCircle2, Layers, X } from 'lucide-react';
import { itemGroupService, itemSubgroupService } from '../../services/itemGroupService';
import { cn } from '../../utils/cn';

const STATUSES = ['Aktif', 'Nonaktif'];

const statusBadgeStyles = {
  Aktif: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Nonaktif: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const EMPTY_FORM = {
  group_id: '',
  code: '',
  name: '',
  description: '',
  status: 'Aktif',
};

export default function ItemSubgroupListPage() {
  const [subgroups, setSubgroups] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubgroup, setEditingSubgroup] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    Promise.all([itemSubgroupService.getAll(), itemGroupService.getAll()])
      .then(([subData, groupData]) => {
        setSubgroups(subData);
        setGroups(groupData);
      })
      .catch(() => toast.error('Gagal memuat data sub kelompok barang dari MySQL'));
  }, []);

  const filteredSubgroups = useMemo(() => {
    return subgroups.filter((s) => {
      const matchGroup = groupFilter === 'Semua' || String(s.group_id) === String(groupFilter);
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.group_name || '').toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [subgroups, search, groupFilter]);

  const summary = useMemo(() => {
    const active = subgroups.filter((s) => s.status === 'Aktif').length;
    return { total: subgroups.length, active, totalGroups: groups.length };
  }, [subgroups, groups]);

  const openAddModal = () => {
    setEditingSubgroup(null);
    setFormData({
      ...EMPTY_FORM,
      group_id: groups[0] ? String(groups[0].id) : '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (sub) => {
    setEditingSubgroup(sub);
    setFormData({
      group_id: String(sub.group_id),
      code: sub.code,
      name: sub.name,
      description: sub.description || '',
      status: sub.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.group_id || !formData.code.trim() || !formData.name.trim()) {
      toast.error('Kelompok barang, kode, dan nama sub kelompok wajib diisi');
      return;
    }

    const payload = {
      group_id: Number(formData.group_id),
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      description: formData.description.trim(),
      status: formData.status,
    };

    try {
      if (editingSubgroup) {
        const updated = await itemSubgroupService.update(editingSubgroup.id, payload);
        setSubgroups((prev) => prev.map((s) => (s.id === editingSubgroup.id ? updated : s)));
        toast.success(`Sub kelompok "${updated.name}" diperbarui`);
      } else {
        const created = await itemSubgroupService.create(payload);
        setSubgroups((prev) => [created, ...prev]);
        toast.success(`Sub kelompok "${created.name}" berhasil ditambahkan ke MySQL`);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingSubgroup(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan sub kelompok barang');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await itemSubgroupService.remove(deleteTarget.id);
      setSubgroups((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      toast.success(`Sub kelompok "${deleteTarget.name}" telah dihapus`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus sub kelompok barang');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Setup
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Sub Kelompok Barang</h2>
          <p className="text-sm text-slate-500">
            Kelola sub kategori barang yang terhubung dengan Kelompok Barang utama.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Sub Kelompok
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Sub Kelompok</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <FolderTree className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sub Kelompok Aktif</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Kelompok Induk</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalGroups}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama sub kelompok, atau kelompok induk..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
        >
          <option value="Semua">Kelompok: Semua</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.code} - {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Kode Sub</th>
                <th className="px-5 py-3.5 font-medium">Nama Sub Kelompok</th>
                <th className="px-5 py-3.5 font-medium">Kelompok Induk</th>
                <th className="px-5 py-3.5 font-medium">Keterangan</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredSubgroups.map((sub) => (
                <tr key={sub.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {sub.code}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {sub.name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
                      {sub.group_code} &mdash; {sub.group_name}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{sub.description || '-'}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[sub.status]
                      )}
                    >
                      {sub.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(sub)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Edit Sub Kelompok"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sub)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus Sub Kelompok"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSubgroups.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada sub kelompok barang yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingSubgroup ? 'Edit Sub Kelompok Barang' : 'Tambah Sub Kelompok Barang'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kelompok Barang Induk
                </label>
                <select
                  required
                  value={formData.group_id}
                  onChange={(e) => setFormData({ ...formData, group_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih Kelompok Barang --</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.code} - {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kode Sub Kelompok
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="Contoh: ELK-AUD"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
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
                  Nama Sub Kelompok
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Contoh: Audio & Headphone"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Keterangan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Deskripsi singkat sub kelompok..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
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
                  {editingSubgroup ? 'Simpan Perubahan' : 'Tambah Sub Kelompok'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Sub Kelompok?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus sub kelompok{' '}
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
