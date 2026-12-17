import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { RotateCcw, Plus, Search, Eye, Wallet, PackageMinus, Printer, X } from 'lucide-react';
import { poReturnService } from '../../services/poReturnService';
import { purchaseOrderService } from '../../services/purchaseOrderService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

export default function PoReturnPage() {
  const [returns, setReturns] = useState([]);
  const [receivedPos, setReceivedPos] = useState([]);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedReturn, setSelectedReturn] = useState(null);

  const [selectedPoId, setSelectedPoId] = useState('');
  const [formHeader, setFormHeader] = useState({
    warehouse_id: '',
    return_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [returnItems, setReturnItems] = useState([]);

  const loadData = () => {
    Promise.all([poReturnService.getAll(), purchaseOrderService.getAll()])
      .then(([retData, poData]) => {
        setReturns(retData);
        setReceivedPos(
          poData.filter(
            (po) => po.status === 'Closed' || po.status === 'Sebagian' || po.status === 'Diterima'
          )
        );
      })
      .catch(() => toast.error('Gagal memuat data Return PO dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const populateFromPo = (po) => {
    if (!po) {
      setReturnItems([]);
      return;
    }
    setFormHeader((prev) => ({
      ...prev,
      warehouse_id: String(po.warehouse_id),
    }));
    setReturnItems(
      (po.items || []).map((item) => ({
        product_id: item.product_id,
        product_sku: item.product_sku,
        product_name: item.product_name,
        unit_id: item.unit_id,
        unit_code: item.unit_code || 'BOX',
        base_unit_code: item.base_unit_code || 'PCS',
        conversion_factor: Number(item.conversion_factor) || 1,
        max_qty: Number(item.qty) || 0,
        qty_return: 0,
        unit_price: Number(item.unit_price) || 0,
      }))
    );
  };

  const openCreateModal = () => {
    const firstPo = receivedPos[0] || null;
    setSelectedPoId(firstPo ? String(firstPo.id) : '');
    setFormHeader({
      warehouse_id: firstPo ? String(firstPo.warehouse_id) : '',
      return_date: new Date().toISOString().slice(0, 10),
      reason: '',
    });
    populateFromPo(firstPo);
    setIsCreateOpen(true);
  };

  const handleSelectPoChange = (poId) => {
    setSelectedPoId(poId);
    const po = receivedPos.find((p) => String(p.id) === String(poId));
    populateFromPo(po);
  };

  const updateReturnQty = (idx, value) => {
    setReturnItems((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const val = Math.min(Math.max(Number(value) || 0, 0), item.max_qty);
        return { ...item, qty_return: val };
      })
    );
  };

  const totalReturnValue = useMemo(
    () => returnItems.reduce((sum, it) => sum + it.qty_return * it.unit_price, 0),
    [returnItems]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPoId) {
      toast.error('Pilih Nomor PO yang sudah diterima');
      return;
    }
    if (!formHeader.reason.trim()) {
      toast.error('Alasan retur wajib diisi');
      return;
    }
    const itemsToReturn = returnItems.filter((it) => it.qty_return > 0);
    if (itemsToReturn.length === 0) {
      toast.error('Isi Qty Retur minimal pada 1 barang');
      return;
    }

    try {
      const res = await poReturnService.create({
        po_id: Number(selectedPoId),
        warehouse_id: Number(formHeader.warehouse_id),
        return_date: formHeader.return_date,
        reason: formHeader.reason.trim(),
        items: itemsToReturn,
      });
      toast.success(
        `Return PO ${res.return_number} berhasil! Stok otomatis dikurangi di productsdetail.`
      );
      setIsCreateOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan Return PO');
    }
  };

  const filteredReturns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return returns;
    return returns.filter(
      (r) =>
        r.return_number.toLowerCase().includes(q) ||
        (r.po_number || '').toLowerCase().includes(q) ||
        (r.supplier_name || '').toLowerCase().includes(q) ||
        (r.reason || '').toLowerCase().includes(q)
    );
  }, [returns, search]);

  const summary = useMemo(() => {
    const totalVal = returns.reduce((sum, r) => sum + Number(r.total_amount || 0), 0);
    const totalUnits = returns.reduce(
      (sum, r) => sum + r.items.reduce((s, it) => s + Number(it.base_qty_deducted || 0), 0),
      0
    );
    return { count: returns.length, totalVal, totalUnits };
  }, [returns]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Return PO (Retur Pembelian)</h2>
          <p className="text-sm text-slate-500">
            Catat pengembalian barang rusak / tidak sesuai ke supplier dan kurangi stok gudang
            otomatis.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={receivedPos.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Buat Return PO
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Transaksi Retur</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <RotateCcw className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.count}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Nilai Retur</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatCurrency(summary.totalVal)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Unit Dikembalikan (Terkecil)</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <PackageMinus className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {summary.totalUnits.toLocaleString('id-ID')}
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
            placeholder="Cari nomor Return PO, nomor PO, supplier, atau alasan retur..."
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
                <th className="px-5 py-3.5 font-medium">No. Return PO</th>
                <th className="px-5 py-3.5 font-medium">Ref. PO</th>
                <th className="px-5 py-3.5 font-medium">Supplier</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 font-medium">Alasan Retur</th>
                <th className="px-5 py-3.5 text-right font-medium">Nilai Retur</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredReturns.map((ret) => (
                <tr key={ret.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-rose-600">
                    {ret.return_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-brand-700">
                    {ret.po_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {ret.supplier_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(ret.return_date)}
                  </td>
                  <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-600">
                    {ret.reason}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-rose-600">
                    {formatCurrency(ret.total_amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedReturn(ret)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {filteredReturns.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi Return PO. Retur dapat dibuat dari PO yang sudah berstatus
                    &quot;Diterima&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Return PO Modal */}
      {isCreateOpen && (
        <DraggableModal
          title="Buat Return PO"
          subtitle="Pilih PO yang sudah diterima, lalu masukkan Qty barang yang akan dikembalikan ke supplier."
          variant="rose"
          maxWidth="max-w-4xl"
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pilih Nomor PO (Status Diterima)
                </label>
                <select
                  required
                  value={selectedPoId}
                  onChange={(e) => handleSelectPoChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-brand-500"
                >
                  <option value="">-- Pilih PO --</option>
                  {receivedPos.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.po_number} - {po.supplier_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal Retur
                </label>
                <IndonesianDateInput
                  required
                  value={formHeader.return_date}
                  onChange={(val) => setFormHeader({ ...formHeader, return_date: val })}
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Alasan Pengembalian (Retur)
              </label>
              <textarea
                rows={2}
                required
                value={formHeader.reason}
                onChange={(e) => setFormHeader({ ...formHeader, reason: e.target.value })}
                placeholder="Contoh: Kemasan rusak saat pengiriman / barang cacat produksi..."
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Qty PO</th>
                    <th className="px-3 py-2.5 text-center">Qty Retur</th>
                    <th className="px-3 py-2.5 text-center">Stok Dikurangi</th>
                    <th className="px-3 py-2.5 text-right">Subtotal Retur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {returnItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-slate-900">{item.product_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {item.product_sku}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-slate-600">
                        {item.max_qty} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="number"
                          min="0"
                          max={item.max_qty}
                          value={item.qty_return}
                          onChange={(e) => updateReturnQty(idx, e.target.value)}
                          className="w-20 rounded-md border border-slate-200 px-2 py-1 text-center font-semibold outline-none focus:border-rose-500"
                        />{' '}
                        <span className="font-mono text-slate-500">{item.unit_code}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-600">
                        -{Math.round(item.qty_return * item.conversion_factor)}{' '}
                        {item.base_unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold text-slate-900">
                        {formatCurrency(item.qty_return * item.unit_price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <div className="text-sm font-bold text-slate-900">
                Total Nilai Retur:{' '}
                <span className="text-rose-600">{formatCurrency(totalReturnValue)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  Simpan Return PO
                </button>
              </div>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Detail Return Modal */}
      {selectedReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Nota Return PO</h3>
                <p className="font-mono text-xs font-bold text-rose-600">
                  {selectedReturn.return_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReturn(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-slate-400">Ref. PO</p>
                <p className="mt-0.5 font-mono font-semibold text-slate-800">
                  {selectedReturn.po_number}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Supplier</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedReturn.supplier_name}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Gudang</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {selectedReturn.warehouse_name}
                </p>
              </div>
            </div>

            <p className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
              <strong>Alasan Retur:</strong> {selectedReturn.reason}
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5">Produk</th>
                    <th className="px-3 py-2.5 text-center">Qty Retur</th>
                    <th className="px-3 py-2.5 text-center">Stok Dikurangi</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedReturn.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {item.product_name}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {item.qty_return} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-center font-mono font-bold text-rose-600">
                        -{item.base_qty_deducted} {item.base_unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex justify-between border-t border-dashed border-slate-200 pt-4 text-base font-bold text-slate-900">
              <span>Total Nilai Retur</span>
              <span className="text-rose-600">{formatCurrency(selectedReturn.total_amount)}</span>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak Nota Retur
              </button>
              <button
                type="button"
                onClick={() => setSelectedReturn(null)}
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
