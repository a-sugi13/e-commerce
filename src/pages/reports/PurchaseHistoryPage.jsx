import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Eye,
  Printer,
  Download,
  FileCheck2,
  Wallet,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import { purchaseOrderService } from '../../services/purchaseOrderService';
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

export default function PurchaseHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [selectedPo, setSelectedPo] = useState(null);

  useEffect(() => {
    purchaseOrderService
      .getAll()
      .then(setOrders)
      .catch(() => toast.error('Gagal memuat riwayat pembelian (PO) dari MySQL'));
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((po) => {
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
  }, [orders, search, statusFilter]);

  const summary = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'Cancel');
    const totalSpend = valid.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const closed = orders.filter((o) => o.status === 'Closed' || o.status === 'Diterima').length;
    const ongoing = orders.filter(
      (o) =>
        o.status === 'Menunggu Approval' ||
        o.status === 'Release' ||
        o.status === 'Dikirim' ||
        o.status === 'Sebagian'
    ).length;
    return { total: orders.length, totalSpend, closed, ongoing };
  }, [orders]);

  const handleExportCsv = () => {
    const headers = ['No PO', 'Ref PR', 'Tanggal', 'Supplier', 'Gudang', 'Total (IDR)', 'Status'];
    const rows = filteredOrders.map((po) => [
      po.po_number,
      po.pr_number || '-',
      formatDate(po.po_date, 'yyyy-MM-dd'),
      `"${po.supplier_name || '-'}"`,
      `"${po.warehouse_name || '-'}"`,
      po.total,
      po.status,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'riwayat-transaksi-pembelian.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Riwayat pembelian CSV berhasil diunduh!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Laporan
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Riwayat Transaksi Pembelian</h2>
          <p className="text-sm text-slate-500">
            Rekap seluruh transaksi pembelian ke supplier yang diambil dari Purchase Order (PO).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Transaksi PO</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <FileCheck2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Nilai Pembelian</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalSpend)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">PO Selesai (Closed)</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.closed}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">PO Berjalan</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.ongoing}</p>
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
            placeholder="Cari nomor PO, ref PR, supplier, atau gudang..."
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
                <th className="px-5 py-3.5 font-medium">No. PO</th>
                <th className="px-5 py-3.5 font-medium">Ref. PR</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 font-medium">Supplier</th>
                <th className="px-5 py-3.5 font-medium">Gudang</th>
                <th className="px-5 py-3.5 text-right font-medium">Total Pembelian</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredOrders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {po.po_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500">
                    {po.pr_number || '-'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(po.po_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {po.supplier_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    {po.warehouse_name}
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
                    <button
                      type="button"
                      onClick={() => setSelectedPo(po)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada riwayat transaksi pembelian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Detail Transaksi Pembelian</h3>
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
                <p className="text-slate-400">Supplier</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPo.supplier_name}</p>
              </div>
              <div>
                <p className="text-slate-400">Gudang</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPo.warehouse_name}</p>
              </div>
              <div>
                <p className="text-slate-400">PPN</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedPo.ppn_percent}%</p>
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
                    <th className="px-3 py-2.5 text-right">Harga</th>
                    <th className="px-3 py-2.5 text-center">Diskon</th>
                    <th className="px-3 py-2.5 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedPo.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2.5 font-semibold text-slate-900">
                        {item.product_name}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {item.qty} {item.unit_code}
                      </td>
                      <td className="px-3 py-2.5 text-right">{formatCurrency(item.unit_price)}</td>
                      <td className="px-3 py-2.5 text-center text-emerald-700">
                        {item.discount_percent ? `${item.discount_percent}%` : '-'}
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
              <span>Total Pembelian (PPN {selectedPo.ppn_percent}%)</span>
              <span className="text-brand-600">{formatCurrency(selectedPo.total)}</span>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak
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
    </div>
  );
}
