import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Download, Printer, TrendingUp, Wallet, Percent, ShoppingBag } from 'lucide-react';
import { MONTHLY_SALES_DATA } from '../../utils/mockData';
import { formatCurrency } from '../../utils/formatCurrency';

const PERIODS = [
  { id: 'all', label: 'Tahunan 2026 (Jan–Des)' },
  { id: 's2', label: 'Semester 2 (Jul–Des)' },
  { id: 'q4', label: 'Kuartal 4 (Okt–Des)' },
];

export default function SalesReportPage() {
  const [period, setPeriod] = useState('all');

  const filteredData = useMemo(() => {
    if (period === 's2') return MONTHLY_SALES_DATA.slice(6);
    if (period === 'q4') return MONTHLY_SALES_DATA.slice(9);
    return MONTHLY_SALES_DATA;
  }, [period]);

  const totals = useMemo(() => {
    const penjualan = filteredData.reduce((sum, d) => sum + d.penjualan, 0);
    const profit = filteredData.reduce((sum, d) => sum + d.profit, 0);
    const transaksi = filteredData.reduce((sum, d) => sum + d.transaksi, 0);
    const margin = penjualan > 0 ? ((profit / penjualan) * 100).toFixed(1) : '0.0';
    return { penjualan, profit, transaksi, margin };
  }, [filteredData]);

  const handleExportCSV = () => {
    const headers = ['Bulan', 'Jumlah Transaksi', 'Penjualan (IDR)', 'Profit (IDR)', 'Margin (%)'];
    const rows = filteredData.map((d) => {
      const margin = ((d.profit / d.penjualan) * 100).toFixed(1);
      return [d.month, d.transaksi, d.penjualan, d.profit, `${margin}%`];
    });

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `laporan-penjualan-${period}-2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success('Laporan CSV berhasil diunduh!');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Penjualan &rsaquo; Laporan
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Grafik Penjualan</h2>
          <p className="text-sm text-slate-500">
            Analisis omzet, profit bersih, dan margin penjualan per periode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-500"
          >
            {PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Omzet</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(totals.penjualan)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Profit</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {formatCurrency(totals.profit)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Rata-rata Margin</span>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{totals.margin}%</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Transaksi</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {totals.transaksi.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* Bar Chart */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Perbandingan Penjualan &amp; Profit Bulanan
            </h3>
            <p className="text-xs text-slate-500">Visualisasi omzet kotor vs profit bersih</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
              Penjualan
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Profit
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={filteredData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 12 }}
                tickFormatter={(value) => `${(value / 1000000).toFixed(0)}jt`}
              />
              <Tooltip
                formatter={(value, name) => [
                  formatCurrency(value),
                  name === 'penjualan' ? 'Penjualan' : 'Profit',
                ]}
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '0.75rem',
                  fontSize: '13px',
                }}
              />
              <Bar dataKey="penjualan" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="profit" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Recap Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="border-b border-surface-border px-5 py-4">
          <h3 className="text-base font-semibold text-slate-900">Rekapitulasi Bulanan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Bulan</th>
                <th className="px-5 py-3.5 text-center font-medium">Transaksi</th>
                <th className="px-5 py-3.5 text-right font-medium">Penjualan</th>
                <th className="px-5 py-3.5 text-right font-medium">Profit</th>
                <th className="px-5 py-3.5 text-right font-medium">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredData.map((row) => {
                const margin = ((row.profit / row.penjualan) * 100).toFixed(1);
                return (
                  <tr key={row.month} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                      {row.month} 2026
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center text-slate-600">
                      {row.transaksi.toLocaleString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-slate-900">
                      {formatCurrency(row.penjualan)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-emerald-600">
                      {formatCurrency(row.profit)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right text-slate-600">
                      {margin}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 font-bold text-slate-900">
              <tr>
                <td className="px-5 py-3.5">Total Periode</td>
                <td className="px-5 py-3.5 text-center">
                  {totals.transaksi.toLocaleString('id-ID')}
                </td>
                <td className="px-5 py-3.5 text-right">{formatCurrency(totals.penjualan)}</td>
                <td className="px-5 py-3.5 text-right text-emerald-600">
                  {formatCurrency(totals.profit)}
                </td>
                <td className="px-5 py-3.5 text-right">{totals.margin}%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
