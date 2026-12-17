import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Download, Printer, Wallet, FileCheck2, Building2, TrendingUp } from 'lucide-react';
import { purchaseOrderService } from '../../services/purchaseOrderService';
import { formatCurrency } from '../../utils/formatCurrency';

export default function PurchaseChartPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    purchaseOrderService
      .getAll()
      .then(setOrders)
      .catch(() => toast.error('Gagal memuat data grafik pembelian dari MySQL'));
  }, []);

  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'Cancel'), [orders]);

  const summary = useMemo(() => {
    const totalSpend = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const avgOrder = validOrders.length > 0 ? Math.round(totalSpend / validOrders.length) : 0;
    const uniqueSuppliers = new Set(validOrders.map((o) => o.supplier_name)).size;
    return {
      totalSpend,
      totalOrders: validOrders.length,
      avgOrder,
      uniqueSuppliers,
    };
  }, [validOrders]);

  const bySupplierData = useMemo(() => {
    const map = {};
    for (const o of validOrders) {
      const key = o.supplier_name || 'Lainnya';
      if (!map[key]) {
        map[key] = { supplier: key, total: 0, count: 0 };
      }
      map[key].total += Number(o.total || 0);
      map[key].count += 1;
    }
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [validOrders]);

  const handleExportCsv = () => {
    const headers = ['Supplier', 'Jumlah PO', 'Total Pembelian (IDR)'];
    const rows = bySupplierData.map((d) => [`"${d.supplier}"`, d.count, d.total]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'grafik-pembelian-per-supplier.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Rekap grafik pembelian CSV berhasil diunduh!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pengadaan &rsaquo; Laporan
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Grafik Pembelian</h2>
          <p className="text-sm text-slate-500">
            Visualisasi total nilai pembelian barang berdasarkan Purchase Order (PO) per supplier.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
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
            onClick={handleExportCsv}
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
            <span className="text-sm font-medium text-slate-500">Total Pembelian</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalSpend)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Jumlah PO Aktif</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <FileCheck2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalOrders}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Rata-rata Nilai PO</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {formatCurrency(summary.avgOrder)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Supplier Bertransaksi</span>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <Building2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.uniqueSuppliers}</p>
        </div>
      </div>

      {/* Bar Chart by Supplier */}
      <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-slate-900">Total Pembelian per Supplier</h3>
          <p className="text-xs text-slate-500">Akumulasi nilai PO (termasuk PPN) per pemasok</p>
        </div>

        {bySupplierData.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Belum ada data Purchase Order untuk ditampilkan di grafik.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bySupplierData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="supplier"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(value), 'Total Pembelian']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#e2e8f0',
                    borderRadius: '0.75rem',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="total" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
