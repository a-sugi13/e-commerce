import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import {
  Plus,
  Search,
  Eye,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Trash2,
  Pencil,
  Save,
  Printer,
  Sparkles,
  Send,
  X,
} from 'lucide-react';
import { purchaseRequestService } from '../../services/purchaseRequestService';
import { productService } from '../../services/productService';
import { unitConversionService } from '../../services/unitConversionService';
import { formatDate } from '../../utils/formatDate';
import { printPurchaseRequest } from '../../utils/printPurchaseRequest';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

const STATUS_OPTIONS = ['Semua', 'Draft', 'Diajukan', 'Disetujui', 'Ditolak', 'Selesai', 'Cancel'];

const statusBadgeStyles = {
  Draft: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  Diajukan: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Disetujui: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Ditolak: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Selesai: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Cancel: 'bg-slate-200 text-slate-500 line-through ring-slate-400/30',
};

export default function PurchaseRequestPage() {
  const { currentUser } = useAuth();
  const [prs, setPrs] = useState([]);
  const [products, setProducts] = useState([]);
  const [conversions, setConversions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPr, setEditingPr] = useState(null);
  const [selectedPr, setSelectedPr] = useState(null);

  const [formHeader, setFormHeader] = useState({
    request_date: new Date().toISOString().slice(0, 10),
    requested_by: 'Admin Toko',
    department: 'Gudang',
    notes: '',
  });
  const [formItems, setFormItems] = useState([]);

  const loadData = () => {
    Promise.all([
      purchaseRequestService.getAll(),
      productService.getAll(),
      unitConversionService.getAll(),
    ])
      .then(([prData, prodData, convData]) => {
        setPrs(prData);
        setProducts(prodData);
        setConversions(convData);
      })
      .catch(() => toast.error('Gagal memuat data Purchase Request dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const getUnitOptionsForProduct = (product) => {
    if (!product) return [];
    const options = [
      {
        unit_id: product.unit_id,
        code: product.unit_code || 'PCS',
        label: `${product.unit_code || 'PCS'} (Satuan Terkecil, ×1)`,
        factor: 1,
      },
    ];

    conversions
      .filter((c) => c.status === 'Aktif' && String(c.to_unit_id) === String(product.unit_id))
      .forEach((c) => {
        options.push({
          unit_id: c.from_unit_id,
          code: c.from_code,
          label: `${c.from_code} (Konversi: 1 ${c.from_code} = ${c.conversion_factor} ${c.to_code})`,
          factor: Number(c.conversion_factor),
        });
      });

    return options;
  };

  const filteredPrs = useMemo(() => {
    return prs.filter((pr) => {
      const matchStatus = statusFilter === 'Semua' || pr.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        pr.pr_number.toLowerCase().includes(q) ||
        pr.requested_by.toLowerCase().includes(q) ||
        (pr.department || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [prs, search, statusFilter]);

  const summary = useMemo(() => {
    return {
      total: prs.length,
      pending: prs.filter((p) => p.status === 'Diajukan').length,
      approved: prs.filter((p) => p.status === 'Disetujui').length,
      rejected: prs.filter((p) => p.status === 'Ditolak').length,
    };
  }, [prs]);

  const openCreateModal = () => {
    setEditingPr(null);
    const firstProd = products[0];
    setFormHeader({
      request_date: new Date().toISOString().slice(0, 10),
      requested_by: 'Admin Toko',
      department: 'Gudang',
      priority: 'N',
      notes: '',
    });
    if (firstProd) {
      const unitOpts = getUnitOptionsForProduct(firstProd);
      const preferredUnit = unitOpts[1] || unitOpts[0];
      setFormItems([
        {
          product_id: String(firstProd.id),
          unit_id: String(preferredUnit.unit_id || ''),
          conversion_factor: preferredUnit.factor,
          qty: 1,
          notes: '',
        },
      ]);
    } else {
      setFormItems([]);
    }
    setIsCreateOpen(true);
  };

  const addItemRow = () => {
    setFormItems((prev) => [
      ...prev,
      {
        product_id: '',
        unit_id: '',
        conversion_factor: 1,
        qty: 1,
        notes: '',
      },
    ]);
  };

  const fillLowStockProducts = () => {
    const lowStock = products.filter((p) => p.stock < p.min_stock);
    if (lowStock.length === 0) {
      toast('Semua produk stoknya masih aman di atas batas minimum.', { icon: 'ℹ️' });
      return;
    }

    const rows = lowStock.map((p) => {
      const unitOpts = getUnitOptionsForProduct(p);
      const preferredUnit = unitOpts[1] || unitOpts[0];
      const neededBase = Math.max(p.max_stock - p.stock, 1);
      const qty = Math.max(1, Math.ceil(neededBase / preferredUnit.factor));
      return {
        product_id: String(p.id),
        unit_id: String(preferredUnit.unit_id || ''),
        conversion_factor: preferredUnit.factor,
        qty,
        notes: `Restock otomatis (Stok: ${p.stock} < Min: ${p.min_stock})`,
      };
    });
    setFormItems(rows);
    toast.success(`${rows.length} produk di bawah batas minimum berhasil ditambahkan`);
  };

  const updateItemRow = (index, field, value) => {
    setFormItems((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        if (field === 'product_id') {
          const prod = products.find((p) => String(p.id) === String(value));
          const unitOpts = getUnitOptionsForProduct(prod);
          const preferred = unitOpts[1] || unitOpts[0];
          return {
            ...row,
            product_id: value,
            unit_id: preferred ? String(preferred.unit_id || '') : '',
            conversion_factor: preferred ? preferred.factor : 1,
          };
        }
        if (field === 'unit_id') {
          const prod = products.find((p) => String(p.id) === String(row.product_id));
          const unitOpts = getUnitOptionsForProduct(prod);
          const chosen = unitOpts.find((u) => String(u.unit_id) === String(value));
          return {
            ...row,
            unit_id: value,
            conversion_factor: chosen ? chosen.factor : 1,
          };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const removeItemRow = (index) => {
    setFormItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const openEditModal = (pr) => {
    setEditingPr(pr);
    setFormHeader({
      request_date: String(pr.request_date || new Date().toISOString().slice(0, 10)).slice(0, 10),
      requested_by: pr.requested_by || 'Admin Toko',
      department: pr.department || 'Gudang',
      priority: pr.priority || 'N',
      notes: pr.notes || '',
    });
    setFormItems(
      (pr.items || []).map((it) => ({
        product_id: String(it.product_id),
        unit_id: String(it.unit_id || ''),
        conversion_factor: Number(it.conversion_factor) || 1,
        qty: Number(it.qty) || 1,
        notes: it.notes || '',
      }))
    );
    setIsCreateOpen(true);
  };

  const submitPrWithStatus = async (initialStatus) => {
    if (!formHeader.requested_by.trim()) {
      toast.error('Nama pemohon wajib diisi');
      return;
    }
    if (formItems.length === 0) {
      toast.error('Minimal harus ada 1 item barang');
      return;
    }
    if (formItems.some((i) => !i.product_id)) {
      toast.error('Pilih produk terlebih dahulu pada semua baris barang');
      return;
    }

    const payload = {
      ...formHeader,
      status: initialStatus,
      items: formItems.map((i) => ({
        product_id: Number(i.product_id),
        unit_id: i.unit_id ? Number(i.unit_id) : null,
        conversion_factor: Number(i.conversion_factor) || 1,
        qty: Number(i.qty) || 1,
        notes: i.notes,
      })),
    };

    try {
      if (editingPr) {
        await purchaseRequestService.update(editingPr.id, payload);
        toast.success(
          `PR ${editingPr.pr_number} berhasil diperbarui (${initialStatus === 'Draft' ? 'Draft' : 'Diajukan'})!`
        );
      } else {
        const res = await purchaseRequestService.create(payload);
        toast.success(
          `PR ${res.pr_number} berhasil disimpan (${initialStatus === 'Draft' ? 'Draft' : 'Diajukan'})!`
        );
      }
      setIsCreateOpen(false);
      setEditingPr(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan Purchase Request');
    }
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    submitPrWithStatus('Diajukan');
  };

  const handleUpdateStatus = async (id, nextStatus) => {
    try {
      await purchaseRequestService.updateStatus(id, nextStatus);
      setPrs((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)));
      setSelectedPr((prev) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
      toast.success(`Status PR diubah menjadi ${nextStatus}`);
    } catch {
      toast.error('Gagal memperbarui status PR');
    }
  };

  const handleCancelDraft = async (pr) => {
    try {
      await purchaseRequestService.remove(pr.id);
      setPrs((prev) => prev.map((p) => (p.id === pr.id ? { ...p, status: 'Cancel' } : p)));
      setSelectedPr((prev) => (prev && prev.id === pr.id ? { ...prev, status: 'Cancel' } : prev));
      toast.success(`PR ${pr.pr_number} dibatalkan (status diubah menjadi Cancel)`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal membatalkan PR');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Purchase Request (Permintaan Pembelian)
          </h2>
          <p className="text-sm text-slate-500">
            Ajukan permintaan pembelian barang ke divisi pengadaan sebelum pembuatan Purchase Order.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Buat Permintaan (PR)
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total PR</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Menunggu Persetujuan</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.pending}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Disetujui</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.approved}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Ditolak</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">{summary.rejected}</p>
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
            placeholder="Cari nomor PR, nama pemohon, atau departemen..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((st) => (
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
                <th className="px-5 py-3.5 font-medium">No. PR</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 font-medium">Pemohon &amp; Dept</th>
                <th className="px-5 py-3.5 text-center font-medium">Jumlah Item</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredPrs.map((pr) => (
                <tr key={pr.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {pr.pr_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {formatDate(pr.request_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{pr.requested_by}</div>
                    <div className="text-xs text-slate-500">{pr.department}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-semibold text-slate-700">
                    {pr.items.length} item
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[pr.status]
                      )}
                    >
                      {pr.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => printPurchaseRequest(pr, products, currentUser)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        title="Cetak PR"
                      >
                        <Printer className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPr(pr)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </button>
                      {pr.status === 'Draft' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(pr)}
                            className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50"
                            title="Edit PR (Draft)"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(pr.id, 'Diajukan')}
                            className="rounded-lg p-1.5 text-brand-600 hover:bg-brand-50"
                            title="Ajukan PR untuk Persetujuan"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelDraft(pr)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Cancel PR (Ubah status ke Cancel)"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {pr.status === 'Diajukan' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(pr.id, 'Disetujui')}
                            className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                            title="Setujui PR"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(pr.id, 'Ditolak')}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                            title="Tolak PR"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredPrs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada Permintaan Pembelian (PR). Klik &quot;Buat Permintaan (PR)&quot; untuk
                    memulai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PR Modal */}
      {isCreateOpen && (
        <DraggableModal
          title={
            editingPr
              ? `Edit Permintaan Pembelian (${editingPr.pr_number})`
              : 'Buat Permintaan Pembelian (Purchase Request)'
          }
          subtitle="Pilih produk dan satuan pembelian (konversi otomatis ke satuan terkecil)."
          variant="amber"
          maxWidth="max-w-4xl"
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">No. PR</label>
                <input
                  type="text"
                  disabled
                  value={editingPr ? editingPr.pr_number : ''}
                  placeholder="(Otomatis saat disimpan)"
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-xs font-bold text-brand-700 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Tanggal</label>
                <IndonesianDateInput
                  required
                  value={formHeader.request_date}
                  onChange={(val) => setFormHeader({ ...formHeader, request_date: val })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Pemohon</label>
                <input
                  type="text"
                  required
                  value={formHeader.requested_by}
                  onChange={(e) => setFormHeader({ ...formHeader, requested_by: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Departemen
                </label>
                <input
                  type="text"
                  value={formHeader.department}
                  onChange={(e) => setFormHeader({ ...formHeader, department: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            {/* Prioritas PR (Option / Radio Button) */}
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5">
              <span className="text-xs font-semibold text-slate-700">Prioritas:</span>
              {[
                { code: 'N', label: 'N = Normal', activeCls: 'text-slate-800' },
                { code: 'R', label: 'R = Rutin', activeCls: 'text-sky-700' },
                { code: 'U', label: 'U = Urgent', activeCls: 'text-rose-700' },
              ].map((opt) => (
                <label
                  key={opt.code}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 text-xs font-semibold',
                    (formHeader.priority || 'N') === opt.code ? opt.activeCls : 'text-slate-500'
                  )}
                >
                  <input
                    type="radio"
                    name="pr_priority"
                    value={opt.code}
                    checked={(formHeader.priority || 'N') === opt.code}
                    onChange={(e) => setFormHeader({ ...formHeader, priority: e.target.value })}
                    className="h-3.5 w-3.5 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            {/* Items Section */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">Daftar Barang Diminta</h4>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={fillLowStockProducts}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Isi Otomatis Di Bawah Min Stok
                  </button>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Baris
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {formItems.map((row, idx) => {
                  const prod = products.find((p) => String(p.id) === String(row.product_id));
                  const unitOpts = getUnitOptionsForProduct(prod);
                  const totalBase = (Number(row.qty) || 0) * (Number(row.conversion_factor) || 1);

                  return (
                    <div
                      key={idx}
                      className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12 sm:items-end"
                    >
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Produk
                        </label>
                        <select
                          required
                          value={row.product_id}
                          onChange={(e) => updateItemRow(idx, 'product_id', e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-brand-500"
                        >
                          <option value="">-- Pilih Produk --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.sku} - {p.name} (Stok: {p.stock} {p.unit_code})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Satuan Pembelian
                        </label>
                        <select
                          disabled
                          value={row.unit_id}
                          className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-2 text-xs text-slate-600 outline-none"
                        >
                          {!row.product_id ? (
                            <option value="">Otomatis dari Master Barang</option>
                          ) : (
                            unitOpts.map((u) => (
                              <option key={u.unit_id} value={u.unit_id}>
                                {u.label}
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                          Qty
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

                      <div className="flex items-center justify-between gap-1.5 sm:col-span-2">
                        <div className="text-right">
                          <span className="block text-[10px] text-slate-400">Konversi</span>
                          <span className="font-mono text-xs font-bold text-brand-700">
                            = {totalBase} {prod?.unit_code || 'PCS'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => submitPrWithStatus('Draft')}
                            title="Simpan Draft PR"
                            className="rounded-lg p-1.5 text-blue-600 transition hover:bg-blue-50"
                          >
                            <Save className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItemRow(idx)}
                            title="Hapus Baris"
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Catatan (Opsional)
              </label>
              <textarea
                rows={2}
                value={formHeader.notes}
                onChange={(e) => setFormHeader({ ...formHeader, notes: e.target.value })}
                placeholder="Catatan tambahan untuk permintaan pembelian..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => submitPrWithStatus('Draft')}
                className="rounded-lg border border-brand-200 bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
              >
                Simpan sebagai Draft
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Simpan &amp; Ajukan PR
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Detail PR Modal */}
      {selectedPr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Detail Purchase Request</h3>
                <p className="font-mono text-xs font-bold text-brand-600">{selectedPr.pr_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPr(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-400">Tanggal</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatDate(selectedPr.request_date)}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Pemohon</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPr.requested_by}</p>
              </div>
              <div>
                <p className="text-slate-400">Departemen</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPr.department}</p>
              </div>
              <div>
                <p className="text-slate-400">Status</p>
                <span
                  className={cn(
                    'mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                    statusBadgeStyles[selectedPr.status]
                  )}
                >
                  {selectedPr.status}
                </span>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Qty Diminta</th>
                    <th className="px-3 py-2.5 text-center">Faktor</th>
                    <th className="px-3 py-2.5 text-right">Total Satuan Terkecil</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPr.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.product_sku}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold text-slate-800">
                        {item.qty} {item.unit_code || 'PCS'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-500">
                        &times;{item.conversion_factor}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-brand-700">
                        {item.base_qty} {item.base_unit_code || 'PCS'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {selectedPr.notes && (
              <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <strong>Catatan:</strong> {selectedPr.notes}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
              {selectedPr.status === 'Diajukan' ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedPr.id, 'Disetujui')}
                    className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Setujui PR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(selectedPr.id, 'Ditolak')}
                    className="rounded-lg bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                  >
                    Tolak PR
                  </button>
                </div>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => printPurchaseRequest(selectedPr, products, currentUser)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak PR
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPr(null)}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
