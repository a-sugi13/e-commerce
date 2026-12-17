import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Building2,
  Folder,
  FolderOpen,
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronDown,
  MapPin,
  Network,
} from 'lucide-react';
import DraggableModal from '../../components/ui/DraggableModal';
import { organizationService } from '../../services/organizationService';
import { cn } from '../../utils/cn';

const ORG_TYPES = [
  { value: 'GROUP', label: 'Group / Holding', badge: 'bg-purple-100 text-purple-800' },
  { value: 'PT', label: 'PT / Perusahaan Induk', badge: 'bg-indigo-100 text-indigo-800' },
  { value: 'CABANG', label: 'Cabang Apotek', badge: 'bg-emerald-100 text-emerald-800' },
  { value: 'UNIT', label: 'Unit / Divisi', badge: 'bg-sky-100 text-sky-800' },
  { value: 'GUDANG', label: 'Gudang Farmasi', badge: 'bg-amber-100 text-amber-800' },
];

const EMPTY_FORM = {
  code: '',
  name: '',
  org_type: 'CABANG',
  parent_id: '',
  address: '',
  phone: '',
  status: 'Aktif',
};

function buildTree(items) {
  const map = new Map();
  items.forEach((it) => map.set(it.id, { ...it, children: [] }));
  const roots = [];
  map.forEach((node) => {
    if (node.parent_id && map.has(node.parent_id)) {
      map.get(node.parent_id).children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

export default function OrganizationSetupPage() {
  const [orgs, setOrgs] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = () => {
    organizationService
      .getAll()
      .then((data) => {
        setOrgs(data);
        // Auto-expand semua node di awal agar struktur langsung terlihat jelas
        const initialExpanded = {};
        data.forEach((o) => {
          initialExpanded[o.id] = true;
        });
        setExpanded((prev) => (Object.keys(prev).length === 0 ? initialExpanded : prev));
      })
      .catch(() => toast.error('Gagal memuat struktur organisasi dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const tree = useMemo(() => buildTree(orgs), [orgs]);

  const toggleExpand = (id) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openAddRoot = () => {
    setEditingOrg(null);
    setFormData({ ...EMPTY_FORM, org_type: 'PT', parent_id: '' });
    setIsModalOpen(true);
  };

  const openAddChild = (parentNode) => {
    setEditingOrg(null);
    const defaultChildType =
      parentNode.org_type === 'PT' ? 'CABANG' : parentNode.org_type === 'CABANG' ? 'GUDANG' : 'UNIT';
    setFormData({
      ...EMPTY_FORM,
      org_type: defaultChildType,
      parent_id: String(parentNode.id),
    });
    setExpanded((prev) => ({ ...prev, [parentNode.id]: true }));
    setIsModalOpen(true);
  };

  const openEdit = (node) => {
    setEditingOrg(node);
    setFormData({
      code: node.code,
      name: node.name,
      org_type: node.org_type || 'CABANG',
      parent_id: node.parent_id ? String(node.parent_id) : '',
      address: node.address || '',
      phone: node.phone || '',
      status: node.status || 'Aktif',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim() || !formData.name.trim()) {
      toast.error('Kode dan Nama Organisasi wajib diisi');
      return;
    }

    const payload = {
      code: formData.code.trim().toUpperCase(),
      name: formData.name.trim(),
      org_type: formData.org_type,
      parent_id: formData.parent_id ? Number(formData.parent_id) : null,
      address: formData.address.trim(),
      phone: formData.phone.trim(),
      status: formData.status,
    };

    try {
      if (editingOrg) {
        await organizationService.update(editingOrg.id, payload);
        toast.success(`Organisasi "${payload.name}" berhasil diperbarui`);
      } else {
        await organizationService.create(payload);
        toast.success(`Organisasi "${payload.name}" berhasil ditambahkan`);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data organisasi');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await organizationService.remove(deleteTarget.id);
      toast.success(`Organisasi "${deleteTarget.name}" berhasil dihapus`);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menghapus organisasi');
    }
  };

  const renderNode = (node, depth = 0) => {
    const hasChildren = node.children && node.children.length > 0;
    const isOpen = Boolean(expanded[node.id]);
    const typeMeta = ORG_TYPES.find((t) => t.value === node.org_type) || ORG_TYPES[1];

    return (
      <div key={node.id} className="select-none">
        <div
          className={cn(
            'group flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition hover:bg-blue-50/70',
            depth === 0 && 'bg-slate-50/80 font-semibold'
          )}
          style={{ paddingLeft: `${depth * 24 + 10}px` }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => toggleExpand(node.id)}
              className={cn(
                'flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:bg-slate-200/70',
                !hasChildren && 'invisible'
              )}
            >
              {isOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            </button>

            {hasChildren || node.org_type === 'PT' ? (
              isOpen ? (
                <FolderOpen className="h-4 w-4 shrink-0 fill-sky-200 text-sky-600" />
              ) : (
                <Folder className="h-4 w-4 shrink-0 fill-sky-200 text-sky-600" />
              )
            ) : (
              <Building2 className="h-4 w-4 shrink-0 text-blue-600" />
            )}

            <span className="font-mono text-xs font-bold text-blue-700">{node.code}:</span>
            <span className="truncate text-sm font-bold text-blue-800">{node.name}</span>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase',
                typeMeta.badge
              )}
            >
              {node.org_type}
            </span>
            {node.address && (
              <span className="hidden items-center gap-1 text-xs font-normal text-slate-400 xl:inline-flex">
                <MapPin className="h-3 w-3" />
                {node.address}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 opacity-90 transition group-hover:opacity-100">
            <button
              type="button"
              onClick={() => openAddChild(node)}
              title={`Tambah unit/cabang di bawah ${node.name}`}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-600"
            >
              <Plus className="h-3 w-3" />
              Anak
            </button>
            <button
              type="button"
              onClick={() => openEdit(node)}
              title="Edit Organisasi"
              className="rounded-md border border-amber-300 bg-white p-1 text-amber-600 hover:bg-amber-50"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(node)}
              title="Hapus Organisasi"
              className="rounded-md border border-rose-300 bg-white p-1 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {hasChildren && isOpen && (
          <div className="border-l border-dashed border-slate-200 ml-5">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Administrator &rsaquo; Struktur Organisasi
          </p>
          <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Network className="h-6 w-6 text-blue-600" />
            Setup Organisasi (PT &amp; Cabang Apotek)
          </h2>
          <p className="text-sm text-slate-500">
            Atur struktur perusahaan induk (PT), unit cabang apotek, hingga gudang. Setiap user akan
            ditempatkan sesuai lokasi tugasnya.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddRoot}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Induk (PT)
        </button>
      </div>

      {/* Tree View Card (OWL Plantation Style) */}
      <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white shadow-card">
        <div className="border-b border-blue-100 bg-gradient-to-r from-blue-50 to-sky-50 px-6 py-4">
          <h3 className="text-sm font-bold text-slate-900">Struktur Organisasi:</h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Silakan masukkan Induk (PT/Apotek) dan Anak Organisasi (Cabang / Unit / Gudang). Klik
            tombol hijau <strong>+ Anak</strong> pada baris mana pun untuk menambah cabang di
            bawahnya.
          </p>
        </div>

        <div className="space-y-1 p-5">
          {tree.length > 0 ? (
            tree.map((root) => renderNode(root, 0))
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              Belum ada struktur organisasi. Klik &quot;Tambah Induk (PT)&quot; untuk memulai.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <DraggableModal
          title={editingOrg ? 'Edit Organisasi' : 'Penambahan Organisasi Baru'}
          subtitle="Masukkan kode, nama, dan tipe unit organisasi."
          variant="sky"
          maxWidth="max-w-lg"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kode Organisasi *
                </label>
                <input
                  type="text"
                  required
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="cth: NFJKT"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tipe Organisasi
                </label>
                <select
                  value={formData.org_type}
                  onChange={(e) => setFormData({ ...formData, org_type: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {ORG_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Organisasi / Cabang Apotek *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="cth: Apotek Nisa Farma Surabaya"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Induk Organisasi (Opsional)
              </label>
              <select
                value={formData.parent_id}
                onChange={(e) => setFormData({ ...formData, parent_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="">-- Tidak Ada (Induk Utama / PT) --</option>
                {orgs
                  .filter((o) => !editingOrg || o.id !== editingOrg.id)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code} - {o.name} ({o.org_type})
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Alamat</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Alamat cabang..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Telepon</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="021-xxxxxxx"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {editingOrg ? 'Simpan Perubahan' : 'Simpan Organisasi'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Delete Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Organisasi?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Hapus <span className="font-semibold text-slate-900">{deleteTarget.name}</span>?
              Pastikan tidak ada cabang/unit di bawahnya.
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
