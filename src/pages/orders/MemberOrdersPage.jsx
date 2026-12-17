import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Phone,
  MapPin,
} from 'lucide-react';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { openWhatsApp, buildOrderStatusMessage } from '../../utils/whatsapp';
import { cn } from '../../utils/cn';

const STATUS_BADGES = {
  'Menunggu Konfirmasi': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Diproses: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Dibatalkan: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export default function MemberOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');

  const loadOrders = () => {
    api
      .get('/member/orders')
      .then(({ data }) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => toast.error('Gagal memuat daftar pesanan online'));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (order, nextStatus) => {
    try {
      await api.put(`/member/orders/${order.id}/status`, { status: nextStatus });
      toast.success(
        nextStatus === 'Selesai'
          ? `Pesanan ${order.order_number} selesai & stok otomatis terpotong!`
          : `Status ${order.order_number} diubah menjadi ${nextStatus}`
      );
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memperbarui status pesanan');
    }
  };

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === 'Semua' || o.status === statusFilter;
      const matchSearch =
        !q ||
        (o.order_number || '').toLowerCase().includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_phone || '').toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, search, statusFilter]);

  const counts = useMemo(
    () => ({
      pending: orders.filter((o) => o.status === 'Menunggu Konfirmasi').length,
      processing: orders.filter((o) => o.status === 'Diproses').length,
      done: orders.filter((o) => o.status === 'Selesai').length,
    }),
    [orders]
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Menu Utama &rsaquo; Pesanan Online
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Pesanan Online Member</h2>
        <p className="text-sm text-slate-500">
          Kelola pesanan yang masuk dari aplikasi HP member terverifikasi. Stok otomatis terpotong
          saat pesanan ditandai Selesai.
        </p>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Menunggu Konfirmasi</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{counts.pending}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sedang Diproses</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Truck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-sky-600">{counts.processing}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Pesanan Selesai</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{counts.done}</p>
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
            placeholder="Cari no. order, nama member, atau no. HP..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Semua', 'Menunggu Konfirmasi', 'Diproses', 'Selesai', 'Dibatalkan'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition',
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

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.map((ord) => (
          <div
            key={ord.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-brand-700">
                    {ord.order_number}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
                      STATUS_BADGES[ord.status] || 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {ord.status}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">{ord.customer_name}</span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {ord.customer_phone}
                  </span>
                  <span>{formatDate(ord.created_at, 'dd MMM yyyy HH:mm')}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                    {ord.delivery_method}
                  </span>
                  {ord.payment_method && (
                    <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                      {ord.payment_method}
                    </span>
                  )}
                </div>
                {ord.delivery_address && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    {ord.delivery_address}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ord.customer_phone && (
                  <button
                    type="button"
                    onClick={() => openWhatsApp(ord.customer_phone, buildOrderStatusMessage(ord))}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-400 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Kirim WA
                  </button>
                )}
                {ord.status === 'Menunggu Konfirmasi' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(ord, 'Diproses')}
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                  >
                    Proses Pesanan
                  </button>
                )}
                {(ord.status === 'Menunggu Konfirmasi' || ord.status === 'Diproses') && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateStatus(ord, 'Selesai')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Selesai &amp; Potong Stok
                    </button>
                    <button
                      type="button"
                      onClick={() => updateStatus(ord, 'Dibatalkan')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Batal
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-3 divide-y divide-slate-100 text-xs">
              {ord.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between py-1.5">
                  <span className="font-medium text-slate-800">
                    {it.product_name}{' '}
                    <span className="text-slate-400">
                      × {it.qty} {it.unit_code}
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrency(it.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-sm font-bold">
              <span className="text-xs font-normal text-slate-500">
                {ord.notes ? `Catatan: ${ord.notes}` : ''}
              </span>
              <span className="text-emerald-700">Total: {formatCurrency(ord.total_amount)}</span>
            </div>
          </div>
        ))}

        {filteredOrders.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
            <ShoppingBag className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            Belum ada pesanan online dari member.
          </div>
        )}
      </div>
    </div>
  );
}
