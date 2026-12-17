import { Link } from 'react-router-dom';
import { TrendingUp, ShoppingBag, Users, Package, ArrowUpRight, ShoppingCart } from 'lucide-react';
import SalesAreaChart from '../../components/charts/SalesAreaChart';
import CategoryPieChart from '../../components/charts/CategoryPieChart';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { MONTHLY_SALES_DATA, CATEGORY_SALES_DATA, RECENT_TRANSACTIONS } from '../../utils/mockData';
import { cn } from '../../utils/cn';

const stats = [
  {
    label: 'Total Penjualan (Des)',
    value: formatCurrency(125450000),
    trend: '+15,7%',
    icon: TrendingUp,
  },
  {
    label: 'Transaksi Bulan Ini',
    value: '890',
    trend: '+17,9%',
    icon: ShoppingBag,
  },
  {
    label: 'Total Pelanggan',
    value: '432',
    trend: '+8,4%',
    icon: Users,
  },
  {
    label: 'Produk Aktif',
    value: '186',
    trend: '+4,2%',
    icon: Package,
  },
];

const statusBadgeStyles = {
  Selesai: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Diproses: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Dibatalkan: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Menu Utama &rsaquo; Dashboard
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Dashboard Penjualan</h2>
          <p className="text-sm text-slate-500">
            Ringkasan performa penjualan, profit, dan transaksi terbaru toko Anda.
          </p>
        </div>
        <Link
          to="/pos"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <ShoppingCart className="h-4 w-4" />
          Buka Kasir (POS)
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, trend, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-surface-border bg-surface p-5 shadow-card"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-bold text-slate-900">{value}</p>
            <div className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>{trend}</span>
              <span className="text-slate-400">dari bulan lalu</span>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Tren Penjualan &amp; Profit 2026
              </h3>
              <p className="text-xs text-slate-500">Perbandingan omzet kotor dan profit bulanan</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />
                Penjualan
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Profit
              </span>
            </div>
          </div>
          <SalesAreaChart data={MONTHLY_SALES_DATA} />
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="mb-2">
            <h3 className="text-base font-semibold text-slate-900">Penjualan per Kategori</h3>
            <p className="text-xs text-slate-500">Distribusi kontribusi kategori produk</p>
          </div>
          <CategoryPieChart data={CATEGORY_SALES_DATA} />
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-surface-border px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Transaksi Terbaru</h3>
            <p className="text-xs text-slate-500">5 transaksi terakhir yang tercatat di sistem</p>
          </div>
          <Link
            to="/transactions"
            className="text-xs font-semibold text-brand-600 hover:text-brand-700"
          >
            Lihat Semua &rarr;
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">No. Invoice</th>
                <th className="px-5 py-3 font-medium">Pelanggan</th>
                <th className="px-5 py-3 font-medium">Tanggal</th>
                <th className="px-5 py-3 font-medium">Metode</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
                <th className="px-5 py-3 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {RECENT_TRANSACTIONS.map((trx) => (
                <tr key={trx.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-medium text-brand-600">
                    {trx.id}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-800">{trx.customer}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(trx.date, 'dd MMM yyyy, HH:mm')}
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
