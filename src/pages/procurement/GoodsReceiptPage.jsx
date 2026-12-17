import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import {
  PackageCheck,
  Search,
  Eye,
  Truck,
  CheckCircle2,
  Printer,
  ArrowRight,
  X,
} from 'lucide-react';
import { goodsReceiptService } from '../../services/goodsReceiptService';
import { purchaseOrderService } from '../../services/purchaseOrderService';
import { formatDate } from '../../utils/formatDate';

export default function GoodsReceiptPage() {
  const [grns, setGrns] = useState([]);
  const [pendingPos, setPendingPos] = useState([]);
  const [search, setSearch] = useState('');
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [selectedGrn, setSelectedGrn] = useState(null);

  const [selectedPoId, setSelectedPoId] = useState('');
  const [formHeader, setFormHeader] = useState({
    warehouse_id: '',
    warehouse_name: '',
    receipt_date: new Date().toISOString().slice(0, 10),
    received_by: 'Dedi Pratama',
    delivery_note_no: '',
    notes: '',
  });
  const [receiveItems, setReceiveItems] = useState([]);

  const loadData = () => {
    Promise.all([goodsReceiptService.getAll(), purchaseOrderService.getAll()])
      .then(([grnData, poData]) => {
        setGrns(grnData);
        setPendingPos(
          poData.filter(
            (po) => po.status === 'Release' || po.status === 'Dikirim' || po.status === 'Sebagian'
          )
        );
      })
      .catch(() => toast.error('Gagal memuat data Penerimaan Barang dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const populateFromPo = (po) => {
    if (!po) {
      setReceiveItems([]);
      return;
    }
    setFormHeader((prev) => ({
      ...prev,
      warehouse_id: String(po.warehouse_id),
      warehouse_name: po.warehouse_name,
    }));
    setReceiveItems(
      (po.items || []).map((item) => {
        const ordered = Number(item.qty) || 0;
        const alreadyReceived = Number(item.qty_received_total) || 0;
        const remaining =
          item.qty_remaining !== undefined
            ? Number(item.qty_remaining)
            : Math.max(ordered - alreadyReceived, 0);
        return {
          product_id: item.product_id,
          product_sku: item.product_sku,
          product_name: item.product_name,
          unit_id: item.unit_id,
          unit_code: item.unit_code || 'BOX',
          base_unit_code: item.base_unit_code || 'PCS',
          conversion_factor: Number(item.conversion_factor) || 1,
          qty_ordered: ordered,
          qty_already_received: alreadyReceived,
          qty_remaining: remaining,
          qty_received: remaining,
          batch_number: '',
          expired_date: '',
        };
      })
    );
  };

  const openReceiveModal = (po = null) => {
    const targetPo = po || pendingPos[0] || null;
    setSelectedPoId(targetPo ? String(targetPo.id) : '');
    setFormHeader({
      warehouse_id: targetPo ? String(targetPo.warehouse_id) : '',
      warehouse_name: targetPo ? targetPo.warehouse_name : '',
      receipt_date: new Date().toISOString().slice(0, 10),
      received_by: 'Dedi Pratama',
      delivery_note_no: '',
      notes: '',
    });
    populateFromPo(targetPo);
    setIsReceiveOpen(true);
  };

  const handleSelectPoChange = (poId) => {
    setSelectedPoId(poId);
    const po = pendingPos.find((p) => String(p.id) === String(poId));
    populateFromPo(po);
  };

  const updateReceivedQty = (idx, val) => {
    setReceiveItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const num = Number(val) || 0;
        if (num > item.qty_remaining) {
          toast.error(
            `Qty diterima untuk ${item.product_name} tidak boleh melebihi sisa outstanding (${item.qty_remaining} ${item.unit_code})`
          );
          return { ...item, qty_received: item.qty_remaining };
        }
        return { ...item, qty_received: Math.max(num, 0) };
      })
    );
  };

  const updateItemField = (idx, field, val) => {
    setReceiveItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPoId) {
      toast.error('Pilih Nomor PO terlebih dahulu');
      return;
    }
    if (!formHeader.received_by.trim()) {
      toast.error('Nama penerima gudang wajib diisi');
      return;
    }
    const overItem = receiveItems.find((it) => Number(it.qty_received) > Number(it.qty_remaining));
    if (overItem) {
      toast.error(
        `Qty diterima ${overItem.product_name} melebihi sisa outstanding (${overItem.qty_remaining} ${overItem.unit_code})`
      );
      return;
    }
    if (receiveItems.every((it) => Number(it.qty_received) <= 0)) {
      toast.error('Minimal 1 barang harus memiliki Qty Diterima lebih dari 0');
      return;
    }
    const missingBatchItem = receiveItems.find(
      (it) => Number(it.qty_received) > 0 && !String(it.batch_number || '').trim()
    );
    if (missingBatchItem) {
      toast.error(`No. Batch wajib diisi untuk ${missingBatchItem.product_name}`);
      return;
    }
    const missingEdItem = receiveItems.find(
      (it) => Number(it.qty_received) > 0 && !String(it.expired_date || '').trim()
    );
    if (missingEdItem) {
      toast.error(`Tanggal Kedaluwarsa (ED) wajib diisi untuk ${missingEdItem.product_name}`);
      return;
    }

    try {
      const res = await goodsReceiptService.create({
        po_id: Number(selectedPoId),
        warehouse_id: Number(formHeader.warehouse_id),
        receipt_date: formHeader.receipt_date,
        received_by: formHeader.received_by.trim(),
        delivery_note_no: formHeader.delivery_note_no.trim(),
        notes: formHeader.notes.trim(),
        items: receiveItems,
      });
      toast.success(
        res.po_status === 'Sebagian'
          ? `Penerimaan parsial ${res.grn_number} berhasil! Sisa PO tetap tersedia di daftar Outstanding.`
          : `Penerimaan ${res.grn_number} berhasil & PO otomatis ditutup (Closed)!`
      );
      setIsReceiveOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan Penerimaan Barang');
    }
  };

  const filteredGrns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return grns;
    return grns.filter(
      (g) =>
        g.grn_number.toLowerCase().includes(q) ||
        (g.po_number || '').toLowerCase().includes(q) ||
        (g.supplier_name || '').toLowerCase().includes(q) ||
        (g.warehouse_name || '').toLowerCase().includes(q) ||
        (g.items || []).some((it) => (it.batch_number || '').toLowerCase().includes(q))
    );
  }, [grns, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Gudang &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">
            Penerimaan Barang (Goods Receipt)
          </h2>
          <p className="text-sm text-slate-500">
            Terima barang dari supplier berdasarkan Purchase Order &amp; tambah stok otomatis ke
            gudang.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openReceiveModal()}
          disabled={pendingPos.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <PackageCheck className="h-4 w-4" />
          Terima Barang dari PO
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">PO Menunggu Diterima</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{pendingPos.length}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Penerimaan (GRN)</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{grns.length}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Unit Masuk (Terkecil)</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <PackageCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {grns
              .reduce(
                (sum, g) => sum + g.items.reduce((s, it) => s + Number(it.base_qty_added || 0), 0),
                0
              )
              .toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* Outstanding POs */}
      {pendingPos.length > 0 && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 shadow-card">
          <h3 className="text-sm font-bold text-sky-900">
            Purchase Order Menunggu Penerimaan Gudang
          </h3>
          <p className="mb-3 text-xs text-sky-700">
            Klik &quot;Terima Barang&quot; untuk memverifikasi surat jalan dan menambahkan stok
            otomatis.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {pendingPos.map((po) => (
              <div
                key={po.id}
                className="flex items-center justify-between rounded-xl border border-sky-200/80 bg-white p-3.5"
              >
                <div>
                  <span className="font-mono text-xs font-bold text-brand-700">{po.po_number}</span>
                  <p className="text-xs font-semibold text-slate-800">{po.supplier_name}</p>
                  <p className="text-[11px] text-slate-500">
                    Tujuan: {po.warehouse_name} &bull; {po.items.length} item
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openReceiveModal(po)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  Terima Barang
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor GRN, nomor PO, supplier, gudang, atau no. batch..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* GRN Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. GRN</th>
                <th className="px-5 py-3.5 font-medium">Ref. PO</th>
                <th className="px-5 py-3.5 font-medium">Supplier</th>
                <th className="px-5 py-3.5 font-medium">Gudang</th>
                <th className="px-5 py-3.5 font-medium">Tgl Terima</th>
                <th className="px-5 py-3.5 font-medium">No. Surat Jalan</th>
                <th className="px-5 py-3.5 text-center font-medium">Item</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredGrns.map((grn) => (
                <tr key={grn.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-emerald-700">
                    {grn.grn_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-brand-700">
                    {grn.po_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {grn.supplier_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    {grn.warehouse_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(grn.receipt_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    {grn.delivery_note_no || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-semibold text-slate-700">
                    {grn.items.length}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedGrn(grn)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {filteredGrns.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi Penerimaan Barang. Terbitkan PO terlebih dahulu lalu terima
                    barang di sini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receive Modal */}
      {isReceiveOpen && (
        <DraggableModal
          title="Input Penerimaan Barang (GRN)"
          subtitle="Stok akan otomatis bertambah di tabel productsdetail dalam satuan terkecil."
          variant="emerald"
          maxWidth="max-w-5xl"
          onClose={() => setIsReceiveOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pilih Nomor PO
                </label>
                <select
                  required
                  value={selectedPoId}
                  onChange={(e) => handleSelectPoChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih PO --</option>
                  {pendingPos.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.po_number} - {po.supplier_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal Terima
                </label>
                <IndonesianDateInput
                  required
                  value={formHeader.receipt_date}
                  onChange={(val) => setFormHeader({ ...formHeader, receipt_date: val })}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  No. Surat Jalan
                </label>
                <input
                  type="text"
                  value={formHeader.delivery_note_no}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, delivery_note_no: e.target.value })
                  }
                  placeholder="SJ-SUP-2026-01"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Penerima (PIC Gudang)
                </label>
                <input
                  type="text"
                  required
                  value={formHeader.received_by}
                  onChange={(e) => setFormHeader({ ...formHeader, received_by: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Qty PO</th>
                    <th className="px-3 py-2.5 text-center">Sisa</th>
                    <th className="px-3 py-2.5 text-center">Qty Diterima</th>
                    <th className="px-3 py-2.5">No. Batch *</th>
                    <th className="px-3 py-2.5">Tgl Kedaluwarsa (ED) *</th>
                    <th className="px-3 py-2.5 text-right">Stok Masuk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receiveItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.product_sku}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-600">
                        {item.qty_ordered} {item.unit_code}
                        {item.qty_already_received > 0 && (
                          <div className="text-[10px] text-emerald-600">
                            Sudah: {item.qty_already_received}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-center font-semibold text-amber-700">
                        {item.qty_remaining} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="number"
                          min="0"
                          max={item.qty_remaining}
                          disabled={item.qty_remaining === 0}
                          value={item.qty_received}
                          onChange={(e) => updateReceivedQty(idx, e.target.value)}
                          className="w-20 rounded-md border border-slate-200 px-2 py-1 text-center font-semibold outline-none focus:border-brand-500 disabled:bg-slate-100"
                        />{' '}
                        <span className="font-mono text-slate-500">{item.unit_code}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          disabled={item.qty_remaining === 0 || Number(item.qty_received) === 0}
                          value={item.batch_number}
                          onChange={(e) => updateItemField(idx, 'batch_number', e.target.value)}
                          placeholder="cth: B260401"
                          className="w-28 rounded-md border border-slate-200 px-2 py-1 font-mono text-xs uppercase outline-none focus:border-brand-500 disabled:bg-slate-100"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <IndonesianDateInput
                          disabled={item.qty_remaining === 0 || Number(item.qty_received) === 0}
                          value={item.expired_date}
                          onChange={(val) => updateItemField(idx, 'expired_date', val)}
                          className="w-36 px-2 py-1"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                        +{Math.round(item.qty_received * item.conversion_factor)}{' '}
                        {item.base_unit_code}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setIsReceiveOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Konfirmasi Terima &amp; Tambah Stok
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Detail GRN Modal */}
      {selectedGrn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Bukti Penerimaan Barang (GRN)</h3>
                <p className="font-mono text-xs font-bold text-emerald-700">
                  {selectedGrn.grn_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGrn(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-4">
              <div>
                <p className="text-slate-400">Ref. PO</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-800">
                  {selectedGrn.po_number}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Supplier</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedGrn.supplier_name}</p>
              </div>
              <div>
                <p className="text-slate-400">Gudang</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedGrn.warehouse_name}</p>
              </div>
              <div>
                <p className="text-slate-400">Penerima</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedGrn.received_by}</p>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5">No. Batch</th>
                    <th className="px-3 py-2.5">Tgl Kedaluwarsa</th>
                    <th className="px-3 py-2.5 text-center">Qty Diterima</th>
                    <th className="px-3 py-2.5 text-right">Stok Masuk (Satuan Terkecil)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedGrn.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {item.product_name}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-700">
                        {item.batch_number || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600">
                        {item.expired_date ? formatDate(item.expired_date) : '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {item.qty_received} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">
                        +{item.base_qty_added} {item.base_unit_code}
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
                Cetak Bukti
              </button>
              <button
                type="button"
                onClick={() => setSelectedGrn(null)}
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
