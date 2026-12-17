import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Eye,
  Printer,
  CheckCircle2,
  Clock,
  XCircle,
  Receipt,
  Wallet,
  X,
} from 'lucide-react';
import { transactionService } from '../../services/transactionService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const STATUS_OPTIONS = ['Semua', 'Selesai', 'Diproses', 'Dibatalkan'];
const PAYMENT_OPTIONS = ['Semua', 'QRIS', 'Tunai', 'Transfer Bank', 'Kartu Debit'];

const statusBadgeStyles = {
  Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Diproses: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Dibatalkan: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export default function TransactionListPage() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [paymentFilter, setPaymentFilter] = useState('Semua');
  const [selectedTrx, setSelectedTrx] = useState(null);

  useEffect(() => {
    transactionService
      .getAll()
      .then(setTransactions)
      .catch(() => toast.error('Gagal memuat riwayat transaksi dari MySQL'));
  }, []);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((trx) => {
      const matchStatus = statusFilter === 'Semua' || trx.status === statusFilter;
      const matchPayment = paymentFilter === 'Semua' || trx.payment === paymentFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q || trx.id.toLowerCase().includes(q) || trx.customer.toLowerCase().includes(q);
      return matchStatus && matchPayment && matchSearch;
    });
  }, [transactions, search, statusFilter, paymentFilter]);

  const summary = useMemo(() => {
    const completed = transactions.filter((t) => t.status === 'Selesai');
    const processing = transactions.filter((t) => t.status === 'Diproses').length;
    const cancelled = transactions.filter((t) => t.status === 'Dibatalkan').length;
    const revenue = completed.reduce((sum, t) => sum + t.total, 0);
    return {
      total: transactions.length,
      revenue,
      processing,
      cancelled,
    };
  }, [transactions]);

  const updateStatus = async (id, nextStatus) => {
    try {
      await transactionService.updateStatus(id, nextStatus);
      setTransactions((prev) =>
        prev.map((trx) => (trx.id === id ? { ...trx, status: nextStatus } : trx))
      );
      setSelectedTrx((prev) => (prev && prev.id === id ? { ...prev, status: nextStatus } : prev));
      toast.success(`Status ${id} diubah menjadi ${nextStatus}`);
    } catch {
      toast.error('Gagal memperbarui status transaksi di MySQL');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Penjualan &rsaquo; Laporan
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Riwayat Transaksi Penjualan</h2>
        <p className="text-sm text-slate-500">
          Pantau seluruh transaksi penjualan, status pembayaran, dan detail invoice.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Transaksi</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Pendapatan (Selesai)</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.revenue)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sedang Diproses</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.processing}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Dibatalkan</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <XCircle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">{summary.cancelled}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor invoice atau nama pelanggan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                Status: {status}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
          >
            {PAYMENT_OPTIONS.map((method) => (
              <option key={method} value={method}>
                Metode: {method}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. Invoice</th>
                <th className="px-5 py-3.5 font-medium">Pelanggan</th>
                <th className="px-5 py-3.5 font-medium">Tanggal</th>
                <th className="px-5 py-3.5 text-center font-medium">Item</th>
                <th className="px-5 py-3.5 font-medium">Metode</th>
                <th className="px-5 py-3.5 text-right font-medium">Total</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredTransactions.map((trx) => (
                <tr key={trx.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-brand-600">
                    {trx.id}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">
                    {trx.customer}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(trx.date, 'dd MMM yyyy, HH:mm')}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center text-slate-600">
                    {trx.items}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{trx.payment}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                    {formatCurrency(trx.total)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[trx.status]
                      )}
                    >
                      {trx.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedTrx(trx)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 transition hover:bg-brand-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </button>
                      {trx.status === 'Diproses' && (
                        <button
                          type="button"
                          onClick={() => updateStatus(trx.id, 'Selesai')}
                          className="rounded-lg p-1.5 text-emerald-600 transition hover:bg-emerald-50"
                          title="Tandai Selesai"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada transaksi yang sesuai dengan filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Detail Modal */}
      {selectedTrx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Detail Invoice</h3>
                <p className="text-xs font-semibold text-brand-600">{selectedTrx.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrx(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-slate-400">Pelanggan</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedTrx.customer}</p>
              </div>
              <div>
                <p className="text-slate-400">Tanggal</p>
                <p className="mt-0.5 font-semibold text-slate-800">
                  {formatDate(selectedTrx.date, 'dd MMM yyyy, HH:mm')}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Metode Pembayaran</p>
                <p className="mt-0.5 font-semibold text-slate-800">{selectedTrx.payment}</p>
              </div>
              <div>
                <p className="text-slate-400">Status</p>
                <span
                  className={cn(
                    'mt-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
                    statusBadgeStyles[selectedTrx.status]
                  )}
                >
                  {selectedTrx.status}
                </span>
              </div>
            </div>

            <div className="mt-4 divide-y divide-slate-100 text-sm">
              {selectedTrx.lineItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-medium text-slate-800">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {item.qty} &times; {formatCurrency(item.price)}
                    </p>
                  </div>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(item.qty * item.price)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-dashed border-slate-200 pt-4 text-base font-bold text-slate-900">
              <span>Total Pembayaran</span>
              <span className="text-brand-600">{formatCurrency(selectedTrx.total)}</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              {selectedTrx.status === 'Diproses' ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedTrx.id, 'Selesai')}
                    className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Tandai Selesai
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStatus(selectedTrx.id, 'Dibatalkan')}
                    className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                  >
                    Batalkan
                  </button>
                </div>
              ) : (
                <div />
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Cetak Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTrx(null)}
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
