import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowLeftRight,
  CheckCircle2,
  Ruler,
  X,
} from 'lucide-react';
import { unitConversionService } from '../../services/unitConversionService';
import { unitService } from '../../services/unitService';
import { cn } from '../../utils/cn';

const STATUSES = ['Aktif', 'Nonaktif'];

const statusBadgeStyles = {
  Aktif: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Nonaktif: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const EMPTY_FORM = {
  from_unit_id: '',
  to_unit_id: '',
  conversion_factor: '',
  notes: '',
  status: 'Aktif',
};

export default function UnitConversionListPage() {
  const [conversions, setConversions] = useState([]);
  const [units, setUnits] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    Promise.all([unitConversionService.getAll(), unitService.getAll()])
      .then(([convData, unitData]) => {
        setConversions(convData);
        setUnits(unitData);
      })
      .catch(() => toast.error('Gagal memuat data konversi satuan dari MySQL'));
  }, []);

  const filteredConversions = useMemo(() => {
    return conversions.filter((c) => {
      const matchStatus = statusFilter === 'Semua' || c.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.from_code.toLowerCase().includes(q) ||
        c.from_name.toLowerCase().includes(q) ||
        c.to_code.toLowerCase().includes(q) ||
        c.to_name.toLowerCase().includes(q) ||
        (c.notes || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [conversions, search, statusFilter]);

  const summary = useMemo(() => {
    const active = conversions.filter((c) => c.status === 'Aktif').length;
    return { total: conversions.length, active, totalUnits: units.length };
  }, [conversions, units]);

  const selectedFromUnit = units.find((u) => String(u.id) === String(formData.from_unit_id));
  const selectedToUnit = units.find((u) => String(u.id) === String(formData.to_unit_id));

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      ...EMPTY_FORM,
      from_unit_id: units[0] ? String(units[0].id) : '',
      to_unit_id: units[1] ? String(units[1].id) : '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      from_unit_id: String(item.from_unit_id),
      to_unit_id: String(item.to_unit_id),
      conversion_factor: String(item.conversion_factor),
      notes: item.notes || '',
      status: item.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const factor = Number(formData.conversion_factor);

    if (!formData.from_unit_id || !formData.to_unit_id) {
      toast.error('Satuan asal dan satuan tujuan wajib dipilih');
      return;
    }
    if (formData.from_unit_id === formData.to_unit_id) {
      toast.error('Satuan asal dan satuan tujuan tidak boleh sama');
      return;
    }
    if (Number.isNaN(factor) || factor <= 0) {
      toast.error('Faktor konversi harus lebih dari 0');
      return;
    }

    const payload = {
      from_unit_id: Number(formData.from_unit_id),
      to_unit_id: Number(formData.to_unit_id),
      conversion_factor: factor,
      notes: formData.notes.trim(),
      status: formData.status,
    };

    try {
      if (editingItem) {
        const updated = await unitConversionService.update(editingItem.id, payload);
        setConversions((prev) => prev.map((c) => (c.id === editingItem.id ? updated : c)));
        toast.success(`Konversi ${updated.from_code} → ${updated.to_code} diperbarui`);
      } else {
        const created = await unitConversionService.create(payload);
        setConversions((prev) => [created, ...prev]);
        toast.success(`Konversi ${created.from_code} → ${created.to_code} disimpan ke MySQL`);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingItem(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan konversi satuan');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await unitConversionService.remove(deleteTarget.id);
      setConversions((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Konversi ${deleteTarget.from_code} → ${deleteTarget.to_code} dihapus`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus konversi satuan');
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
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Konversi Satuan</h2>
          <p className="text-sm text-slate-500">
            Atur rasio konversi antar satuan barang (misal: 1 BOX = 12 PCS, 1 KG = 1000 GR).
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Konversi
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Aturan Konversi</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Konversi Aktif</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Master Satuan</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Ruler className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalUnits}</p>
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
            placeholder="Cari satuan asal, satuan tujuan, atau keterangan..."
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

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Rumus Konversi</th>
                <th className="px-5 py-3.5 font-medium">Satuan Asal</th>
                <th className="px-5 py-3.5 font-medium">Satuan Tujuan</th>
                <th className="px-5 py-3.5 text-right font-medium">Faktor</th>
                <th className="px-5 py-3.5 font-medium">Keterangan</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredConversions.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-2.5 py-1 font-mono text-xs font-bold text-brand-700">
                      1 {item.from_code} = {item.conversion_factor} {item.to_code}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                    {item.from_code}{' '}
                    <span className="text-xs font-normal text-slate-500">({item.from_name})</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                    {item.to_code}{' '}
                    <span className="text-xs font-normal text-slate-500">({item.to_name})</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                    {item.conversion_factor}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{item.notes || '-'}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[item.status]
                      )}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Edit Konversi"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus Konversi"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredConversions.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada aturan konversi yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? 'Edit Konversi Satuan' : 'Tambah Konversi Satuan'}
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Satuan Asal
                  </label>
                  <select
                    required
                    value={formData.from_unit_id}
                    onChange={(e) => setFormData({ ...formData, from_unit_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">-- Pilih --</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} - {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Satuan Tujuan
                  </label>
                  <select
                    required
                    value={formData.to_unit_id}
                    onChange={(e) => setFormData({ ...formData, to_unit_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">-- Pilih --</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code} - {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Faktor Konversi
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    required
                    value={formData.conversion_factor}
                    onChange={(e) =>
                      setFormData({ ...formData, conversion_factor: e.target.value })
                    }
                    placeholder="Contoh: 12"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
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

              {/* Live Formula Preview */}
              {selectedFromUnit && selectedToUnit && formData.conversion_factor && (
                <div className="rounded-lg bg-brand-50 px-3.5 py-2.5 text-center font-mono text-xs font-bold text-brand-700">
                  Preview: 1 {selectedFromUnit.code} = {formData.conversion_factor}{' '}
                  {selectedToUnit.code}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Keterangan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Contoh: 1 Box berisi 12 Pcs"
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
                  {editingItem ? 'Simpan Perubahan' : 'Tambah Konversi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Konversi Satuan?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus aturan{' '}
              <span className="font-semibold text-slate-900">
                1 {deleteTarget.from_code} = {deleteTarget.conversion_factor} {deleteTarget.to_code}
              </span>
              ?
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
