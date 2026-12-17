import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import {
  Plus,
  Search,
  Eye,
  FileCheck2,
  ClipboardList,
  Wallet,
  CheckCircle2,
  Printer,
  ArrowRight,
  Lock,
  X,
} from 'lucide-react';
import { purchaseOrderService } from '../../services/purchaseOrderService';
import { purchaseRequestService } from '../../services/purchaseRequestService';
import { supplierService } from '../../services/supplierService';
import { warehouseService } from '../../services/branchWarehouseService';
import { productService } from '../../services/productService';
import { unitConversionService } from '../../services/unitConversionService';
import { userService } from '../../services/userService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const STATUS_OPTIONS = ['Semua', 'Menunggu Approval', 'Release', 'Sebagian', 'Closed', 'Cancel'];

const statusBadgeStyles = {
  Draft: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  'Menunggu Approval': 'bg-purple-50 text-purple-700 ring-purple-600/20',
  Release: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Dikirim: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Sebagian: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Diterima: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Closed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Cancel: 'bg-slate-200 text-slate-500 line-through ring-slate-400/30',
};

export default function PurchaseOrderPage() {
  const [pos, setPos] = useState([]);
  const [approvedPrs, setApprovedPrs] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts] = useState([]);
  const [conversions, setConversions] = useState([]);
  const [users, setUsers] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedPo, setSelectedPo] = useState(null);
  const [closeTargetPo, setCloseTargetPo] = useState(null);

  const [prSearchQuery, setPrSearchQuery] = useState('');
  const [selectedPrId, setSelectedPrId] = useState('');
  const [formHeader, setFormHeader] = useState({
    supplier_id: '',
    warehouse_id: '',
    approver_id: '',
    po_date: new Date().toISOString().slice(0, 10),
    expected_date: '',
    ppn_percent: 11,
    notes: '',
  });
  const [poItems, setPoItems] = useState([]);

  const loadAll = () => {
    Promise.all([
      purchaseOrderService.getAll(),
      purchaseRequestService.getAll(),
      supplierService.getAll(),
      warehouseService.getAll(),
      productService.getAll(),
      unitConversionService.getAll(),
      userService.getAll(),
    ])
      .then(([poData, prData, supData, whData, prodData, convData, userData]) => {
        setPos(poData);
        setApprovedPrs(prData.filter((pr) => pr.status === 'Disetujui'));
        setSuppliers(supData.filter((s) => s.status === 'Aktif'));
        setWarehouses(whData.filter((w) => w.status === 'Aktif'));
        setProducts(prodData);
        setConversions(convData.filter((c) => c.status === 'Aktif'));
        setUsers(userData.filter((u) => u.status === 'Aktif'));
      })
      .catch(() => toast.error('Gagal memuat data Purchase Order dari MySQL'));
  };

  useEffect(() => {
    loadAll();
  }, []);

  const populateItemsFromPr = (pr) => {
    if (!pr) {
      setPoItems([]);
      return;
    }

    const mapped = (pr.items || []).map((item) => {
      const prod = products.find((p) => Number(p.id) === Number(item.product_id));
      // Pastikan PO menggunakan satuan konversi jika tersedia
      const matchingConvs = conversions.filter(
        (c) => String(c.to_unit_id) === String(prod?.unit_id)
      );
      let unitId = item.unit_id;
      let unitCode = item.unit_code || prod?.unit_code || 'PCS';
      let factor = Number(item.conversion_factor) || 1;

      if (factor <= 1 && matchingConvs.length > 0) {
        unitId = matchingConvs[0].from_unit_id;
        unitCode = matchingConvs[0].from_code;
        factor = Number(matchingConvs[0].conversion_factor);
      }

      const estBaseBuyPrice = Math.round((prod?.price || 100000) * 0.7);
      const unitPrice = estBaseBuyPrice * factor;

      return {
        product_id: item.product_id,
        product_sku: item.product_sku,
        product_name: item.product_name,
        base_unit_code: item.base_unit_code || prod?.unit_code || 'PCS',
        unit_id: unitId,
        unit_code: unitCode,
        conversion_factor: factor,
        qty: Number(item.qty) || 1,
        unit_price: unitPrice,
        discount_percent: 0,
      };
    });

    setPoItems(mapped);
  };

  const getSupplierPpn = (supplierId) => {
    const sup = suppliers.find((s) => String(s.id) === String(supplierId));
    if (
      !sup ||
      sup.tax_percent === null ||
      sup.tax_percent === undefined ||
      sup.tax_percent === ''
    ) {
      return '';
    }
    const num = Number(sup.tax_percent);
    return Number.isNaN(num) || num <= 0 ? '' : String(num);
  };

  const openCreateFromPr = (pr = null) => {
    const targetPr = pr || approvedPrs[0] || null;
    const defaultApprover =
      users.find((u) => u.role === 'Manager' || u.role === 'Admin') || users[0];
    const defaultSupplierId = suppliers[0] ? String(suppliers[0].id) : '';
    setPrSearchQuery('');
    setSelectedPrId(targetPr ? String(targetPr.id) : '');
    setFormHeader({
      supplier_id: defaultSupplierId,
      warehouse_id: warehouses[0] ? String(warehouses[0].id) : '',
      approver_id: defaultApprover ? String(defaultApprover.id) : '',
      po_date: new Date().toISOString().slice(0, 10),
      expected_date: '',
      ppn_percent: getSupplierPpn(defaultSupplierId),
      notes: targetPr ? `Referensi ${targetPr.pr_number} (${targetPr.department})` : '',
    });
    populateItemsFromPr(targetPr);
    setIsCreateOpen(true);
  };

  const handleSupplierChange = (nextSupplierId) => {
    setFormHeader((prev) => ({
      ...prev,
      supplier_id: nextSupplierId,
      ppn_percent: getSupplierPpn(nextSupplierId),
    }));
  };

  const handleSelectPrChange = (prId) => {
    setSelectedPrId(prId);
    const pr = approvedPrs.find((p) => String(p.id) === String(prId));
    if (pr) {
      setFormHeader((prev) => ({
        ...prev,
        notes: `Referensi ${pr.pr_number} (${pr.department})`,
      }));
      populateItemsFromPr(pr);
    } else {
      setPoItems([]);
    }
  };

  const filteredModalPrs = useMemo(() => {
    const q = prSearchQuery.trim().toLowerCase();
    if (!q) return approvedPrs;
    return approvedPrs.filter(
      (pr) =>
        pr.pr_number.toLowerCase().includes(q) ||
        pr.requested_by.toLowerCase().includes(q) ||
        (pr.department || '').toLowerCase().includes(q)
    );
  }, [approvedPrs, prSearchQuery]);

  const updatePoItem = (idx, field, value) => {
    setPoItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: Number(value) || 0 } : item))
    );
  };

  const poTotals = useMemo(() => {
    let gross = 0;
    let discountTotal = 0;
    for (const it of poItems) {
      const lineGross = (Number(it.qty) || 0) * (Number(it.unit_price) || 0);
      const discPct = Math.min(Math.max(Number(it.discount_percent) || 0, 0), 100);
      const lineDisc = Math.round((lineGross * discPct) / 100);
      gross += lineGross;
      discountTotal += lineDisc;
    }
    const subtotal = gross - discountTotal;
    const ppnRate = Math.min(Math.max(Number(formHeader.ppn_percent) || 0, 0), 100);
    const tax = Math.round((subtotal * ppnRate) / 100);
    return { gross, discountTotal, subtotal, ppnRate, tax, total: subtotal + tax };
  }, [poItems, formHeader.ppn_percent]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPrId) {
      toast.error('Pilih Nomor PR yang sudah disetujui terlebih dahulu');
      return;
    }
    if (!formHeader.supplier_id || !formHeader.warehouse_id || !formHeader.approver_id) {
      toast.error('Supplier, Gudang Tujuan, dan Approver PO wajib dipilih');
      return;
    }
    if (poItems.length === 0) {
      toast.error('Tidak ada item barang untuk dibuatkan PO');
      return;
    }

    try {
      const res = await purchaseOrderService.create({
        pr_id: Number(selectedPrId),
        supplier_id: Number(formHeader.supplier_id),
        warehouse_id: Number(formHeader.warehouse_id),
        approver_id: Number(formHeader.approver_id),
        po_date: formHeader.po_date,
        expected_date: formHeader.expected_date || null,
        ppn_percent: Number(formHeader.ppn_percent) || 0,
        notes: formHeader.notes,
        items: poItems,
      });
      toast.success(
        `PO ${res.po_number} diajukan (Menunggu Approval). Setelah di-approve akan berubah menjadi Release.`
      );
      setIsCreateOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mengajukan Purchase Order');
    }
  };

  const handleApprovePo = async (po) => {
    try {
      await purchaseOrderService.updateStatus(po.id, 'Release');
      setPos((prev) => prev.map((p) => (p.id === po.id ? { ...p, status: 'Release' } : p)));
      setSelectedPo((prev) => (prev && prev.id === po.id ? { ...prev, status: 'Release' } : prev));
      toast.success(
        `PO ${po.po_number} disetujui & berstatus Release! Kini siap diterima di Gudang.`
      );
    } catch {
      toast.error('Gagal menyetujui PO');
    }
  };

  const filteredPos = useMemo(() => {
    return pos.filter((po) => {
      const matchStatus = statusFilter === 'Semua' || po.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        po.po_number.toLowerCase().includes(q) ||
        (po.pr_number || '').toLowerCase().includes(q) ||
        (po.supplier_name || '').toLowerCase().includes(q) ||
        (po.warehouse_name || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [pos, search, statusFilter]);

  const confirmManualClosePo = async () => {
    if (!closeTargetPo) return;
    try {
      await purchaseOrderService.updateStatus(closeTargetPo.id, 'Closed');
      setPos((prev) =>
        prev.map((p) => (p.id === closeTargetPo.id ? { ...p, status: 'Closed' } : p))
      );
      setSelectedPo((prev) =>
        prev && prev.id === closeTargetPo.id ? { ...prev, status: 'Closed' } : prev
      );
      toast.success(`PO ${closeTargetPo.po_number} berhasil ditutup (Closed) secara manual`);
      setCloseTargetPo(null);
    } catch {
      toast.error('Gagal menutup PO secara manual');
    }
  };

  const summary = useMemo(() => {
    const totalValue = pos
      .filter((p) => p.status !== 'Cancel')
      .reduce((sum, p) => sum + Number(p.total || 0), 0);
    const closedCount = pos.filter((p) => p.status === 'Closed' || p.status === 'Diterima').length;
    return {
      totalPo: pos.length,
      outstandingPr: approvedPrs.length,
      totalValue,
      received: closedCount,
    };
  }, [pos, approvedPrs]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Purchase Order (PO)</h2>
          <p className="text-sm text-slate-500">
            Buat pesanan pembelian ke supplier langsung dari PR Outstanding yang sudah disetujui.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCreateFromPr()}
          disabled={approvedPrs.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Buat PO dari PR
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">PR Outstanding (Siap PO)</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <ClipboardList className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.outstandingPr}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Purchase Order</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <FileCheck2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalPo}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Nilai PO</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalValue)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">PO Selesai (Closed)</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.received}</p>
        </div>
      </div>

      {/* Outstanding Approved PRs Section */}
      {approvedPrs.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-amber-900">
                PR Outstanding (Sudah Disetujui &amp; Siap Diproses ke PO)
              </h3>
              <p className="text-xs text-amber-700">
                Klik &quot;Proses ke PO&quot; untuk menarik otomatis seluruh barang dari PR
                tersebut.
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {approvedPrs.map((pr) => (
              <div
                key={pr.id}
                className="flex items-center justify-between rounded-xl border border-amber-200/80 bg-white p-3.5"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-brand-700">{pr.pr_number}</span>
                  <p className="text-xs font-semibold text-slate-800">
                    {pr.requested_by} &bull; {pr.department}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatDate(pr.request_date)} &bull; {pr.items.length} item barang
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCreateFromPr(pr)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
                >
                  Proses ke PO
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor PO, nomor PR, supplier, atau gudang..."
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

      {/* PO Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. PO</th>
                <th className="px-5 py-3.5 font-medium">Ref. PR</th>
                <th className="px-5 py-3.5 font-medium">Supplier &amp; Approver</th>
                <th className="px-5 py-3.5 font-medium">Gudang Tujuan</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 text-right font-medium">Total (Inc. PPN)</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredPos.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {po.po_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600">
                    {po.pr_number || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{po.supplier_name}</div>
                    {po.approver_name && (
                      <div className="text-[11px] text-slate-500">Approver: {po.approver_name}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    {po.warehouse_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(po.po_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                    {formatCurrency(po.total)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[po.status]
                      )}
                    >
                      {po.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedPo(po)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </button>
                      {po.status === 'Menunggu Approval' && (
                        <button
                          type="button"
                          onClick={() => handleApprovePo(po)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                          title="Approve PO agar berubah menjadi Release"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve &rarr; Release
                        </button>
                      )}
                      {(po.status === 'Release' ||
                        po.status === 'Dikirim' ||
                        po.status === 'Sebagian') && (
                        <button
                          type="button"
                          onClick={() => setCloseTargetPo(po)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 transition hover:bg-amber-100"
                          title="Tutup PO secara manual (tidak terima sisa barang)"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          Close PO
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredPos.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada Purchase Order. Pilih salah satu PR Outstanding di atas untuk membuat
                    PO.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create PO Modal (Lookup by PR Number) */}
      {isCreateOpen && (
        <DraggableModal
          title="Buat Purchase Order (PO)"
          subtitle="Cari & pilih Nomor PR yang sudah disetujui — item barang & satuan konversi otomatis dimuat."
          variant="indigo"
          maxWidth="max-w-4xl"
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-5">
            {/* PR Lookup Box */}
            <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-brand-900">
                    Cari Nomor PR (Disetujui)
                  </label>
                  <input
                    type="text"
                    value={prSearchQuery}
                    onChange={(e) => setPrSearchQuery(e.target.value)}
                    placeholder="Ketik nomor PR, misal: PR-2026-0003..."
                    className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-brand-900">
                    Pilih PR Outstanding
                  </label>
                  <select
                    required
                    value={selectedPrId}
                    onChange={(e) => handleSelectPrChange(e.target.value)}
                    className="w-full rounded-lg border border-brand-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-brand-500"
                  >
                    <option value="">-- Pilih Nomor PR --</option>
                    {filteredModalPrs.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.pr_number} — {pr.requested_by} ({pr.items.length} item)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Supplier, Warehouse, Approver, PPN, Dates */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Supplier</label>
                <select
                  required
                  value={formHeader.supplier_id}
                  onChange={(e) => handleSupplierChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name}
                      {s.tax_percent && Number(s.tax_percent) > 0
                        ? ` (PPN ${Number(s.tax_percent)}%)`
                        : ' (Non-PPN)'}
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
                  value={formHeader.warehouse_id}
                  onChange={(e) => setFormHeader({ ...formHeader, warehouse_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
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
                  Approver PO (User Persetujuan)
                </label>
                <select
                  required
                  value={formHeader.approver_id}
                  onChange={(e) => setFormHeader({ ...formHeader, approver_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih Approver --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal PO
                </label>
                <IndonesianDateInput
                  required
                  value={formHeader.po_date}
                  onChange={(val) => setFormHeader({ ...formHeader, po_date: val })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Estimasi Tiba
                </label>
                <IndonesianDateInput
                  value={formHeader.expected_date}
                  onChange={(val) => setFormHeader({ ...formHeader, expected_date: val })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  PPN (%) — Isi 0 jika Non-PKP
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={formHeader.ppn_percent}
                  onChange={(e) => setFormHeader({ ...formHeader, ppn_percent: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
                />
              </div>
            </div>

            {/* Auto-Loaded PR Items Table with Per-Item Discount */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Satuan PO</th>
                    <th className="px-3 py-2.5 text-center">Qty PO</th>
                    <th className="px-3 py-2.5 text-right">Harga Beli</th>
                    <th className="px-3 py-2.5 text-center">Diskon (%)</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {poItems.map((item, idx) => {
                    const lineGross = (Number(item.qty) || 0) * (Number(item.unit_price) || 0);
                    const discPct = Math.min(Math.max(Number(item.discount_percent) || 0, 0), 100);
                    const lineSub = lineGross - Math.round((lineGross * discPct) / 100);
                    return (
                      <tr key={idx}>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">{item.product_name}</div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {item.product_sku} &bull; {item.qty * item.conversion_factor}{' '}
                            {item.base_unit_code}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="rounded-md bg-brand-50 px-2 py-0.5 font-mono font-bold text-brand-700">
                            {item.unit_code} (&times;{item.conversion_factor})
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="1"
                            value={item.qty}
                            onChange={(e) => updatePoItem(idx, 'qty', e.target.value)}
                            className="w-16 rounded-md border border-slate-200 px-2 py-1 text-center font-semibold outline-none focus:border-brand-500"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <input
                            type="number"
                            min="0"
                            value={item.unit_price}
                            onChange={(e) => updatePoItem(idx, 'unit_price', e.target.value)}
                            className="w-28 rounded-md border border-slate-200 px-2 py-1 text-right font-semibold outline-none focus:border-brand-500"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={item.discount_percent}
                            onChange={(e) => updatePoItem(idx, 'discount_percent', e.target.value)}
                            className="w-16 rounded-md border border-slate-200 px-2 py-1 text-center font-semibold text-emerald-700 outline-none focus:border-brand-500"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                          {formatCurrency(lineSub)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="ml-auto max-w-xs space-y-1.5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Total Bruto</span>
                <span>{formatCurrency(poTotals.gross)}</span>
              </div>
              {poTotals.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Total Diskon Barang</span>
                  <span>-{formatCurrency(poTotals.discountTotal)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>DPP / Subtotal</span>
                <span>{formatCurrency(poTotals.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>PPN ({poTotals.ppnRate}%)</span>
                <span>{formatCurrency(poTotals.tax)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total PO</span>
                <span className="text-brand-600">{formatCurrency(poTotals.total)}</span>
              </div>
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
                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Ajukan PO untuk Approval
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Detail PO Modal */}
      {selectedPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Detail Purchase Order</h3>
                <p className="font-mono text-xs font-bold text-brand-600">{selectedPo.po_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPo(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-400">Ref. PR</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-800">
                  {selectedPo.pr_number || '-'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Supplier</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPo.supplier_name}</p>
              </div>
              <div>
                <p className="text-slate-400">Gudang Tujuan</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPo.warehouse_name}</p>
              </div>
              <div>
                <p className="text-slate-400">Status</p>
                <span
                  className={cn(
                    'mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                    statusBadgeStyles[selectedPo.status]
                  )}
                >
                  {selectedPo.status}
                </span>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Qty PO</th>
                    <th className="px-3 py-2.5 text-center">Konversi</th>
                    <th className="px-3 py-2.5 text-right">Harga Beli</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPo.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.product_sku}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold">
                        {item.qty} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono text-brand-700">
                        = {item.base_qty} {item.base_unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-right">{formatCurrency(item.unit_price)}</td>
                      <td className="px-3 py-2.5 text-right font-bold">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-between border-t border-dashed border-slate-200 pt-4 text-base font-bold text-slate-900">
              <span>Total PO (Termasuk PPN 11%)</span>
              <span className="text-brand-600">{formatCurrency(selectedPo.total)}</span>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak PO
              </button>
              <button
                type="button"
                onClick={() => setSelectedPo(null)}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Manual Close PO Confirmation Modal */}
      {closeTargetPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Tutup PO Secara Manual?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Anda akan mengubah status{' '}
              <span className="font-mono font-bold text-slate-900">{closeTargetPo.po_number}</span>{' '}
              menjadi <strong>Closed</strong>. Sisa barang yang belum dikirim oleh supplier tidak
              akan dapat diterima lagi di menu Penerimaan Barang.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCloseTargetPo(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmManualClosePo}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Ya, Close PO
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
