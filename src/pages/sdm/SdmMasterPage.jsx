import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Search } from 'lucide-react';
import api from '../../services/api';
import DraggableModal from '../../components/ui/DraggableModal';
import { cn } from '../../utils/cn';

const CATEGORY_META = {
  gender: {
    title: 'Setup Jenis Kelamin',
    subtitle: 'Kelola pilihan jenis kelamin untuk biodata karyawan apotek.',
    codePlaceholder: 'cth: L / P',
    namePlaceholder: 'cth: Laki-laki',
  },
  marital_status: {
    title: 'Setup Status Perkawinan',
    subtitle: 'Kelola pilihan status perkawinan karyawan (Menikah, Belum Menikah, dll).',
    codePlaceholder: 'cth: BM / M',
    namePlaceholder: 'cth: Menikah',
  },
  education: {
    title: 'Setup Pendidikan Terakhir',
    subtitle: 'Kelola daftar jenjang pendidikan karyawan (SMA, D3 Farmasi, S1 Apoteker, dll).',
    codePlaceholder: 'cth: S1F',
    namePlaceholder: 'cth: S1 Farmasi / Apoteker',
  },
  position: {
    title: 'Setup Jabatan',
    subtitle: 'Kelola daftar jabatan apotek (Owner, APJ, TTK, Kasir, Gudang, Purchasing, dll).',
    codePlaceholder: 'cth: APJ',
    namePlaceholder: 'cth: Apoteker Penanggung Jawab (APJ)',
  },
  employment_type: {
    title: 'Setup Tipe Karyawan',
    subtitle: 'Kelola daftar tipe kepegawaian (Tetap, Kontrak, Magang, Part-Time, dll).',
    codePlaceholder: 'cth: TTP',
    namePlaceholder: 'cth: Tetap',
  },
};

export default function SdmMasterPage({ category }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.position;
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [formData, setFormData] = useState({ code: '', name: '', status: 'Aktif' });

  const loadData = () => {
    api
      .get('/sdm-masters', { params: { category } })
      .then(({ data }) => setRows(Array.isArray(data) ? data : []))
      .catch(() => toast.error('Gagal memuat data master SDM'));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return r.code.toLowerCase().includes(q) || r.name.toLowerCase().includes(q);
  });

  const openAdd = () => {
    setEditingRow(null);
    setFormData({ code: '', name: '', status: 'Aktif' });
    setIsModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setFormData({ code: row.code, name: row.name, status: row.status || 'Aktif' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Kode dan Nama wajib diisi');
      return;
    }
    try {
      if (editingRow) {
        await api.put(`/sdm-masters/${editingRow.id}`, formData);
        toast.success('Data berhasil diperbarui');
      } else {
        await api.post('/sdm-masters', { ...formData, category });
        toast.success('Data berhasil ditambahkan');
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            SDM &rsaquo; Setup
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">{meta.title}</h2>
          <p className="text-sm text-slate-500">{meta.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Data
        </button>
      </div>

      <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:bg-white"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="w-16 px-5 py-3.5 text-center font-medium">No</th>
              <th className="w-36 px-5 py-3.5 font-medium">Kode</th>
              <th className="px-5 py-3.5 font-medium">Nama / Keterangan</th>
              <th className="w-32 px-5 py-3.5 text-center font-medium">Status</th>
              <th className="w-24 px-5 py-3.5 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {filtered.map((row, idx) => (
              <tr key={row.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5 text-center text-slate-500">{idx + 1}</td>
                <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                  {row.code}
                </td>
                <td className="px-5 py-3.5 font-semibold text-slate-900">{row.name}</td>
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      row.status === 'Aktif'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                    )}
                  >
                    {row.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => openEdit(row)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <DraggableModal
          title={editingRow ? `Edit ${meta.title}` : `Tambah ${meta.title}`}
          variant="sky"
          maxWidth="max-w-md"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Kode *</label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder={meta.codePlaceholder}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Nama *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={meta.namePlaceholder}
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
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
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
                Simpan
              </button>
            </div>
          </form>
        </DraggableModal>
      )}
    </div>
  );
}
