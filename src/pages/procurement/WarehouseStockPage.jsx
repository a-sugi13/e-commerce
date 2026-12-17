import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Boxes,
  Search,
  AlertTriangle,
  ShieldAlert,
  PackageCheck,
  CalendarRange,
} from 'lucide-react';
import Pagination from '../../components/ui/Pagination';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { usePagination } from '../../hooks/usePagination';
import { warehouseStockService } from '../../services/warehouseStockService';
import { warehouseService } from '../../services/branchWarehouseService';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

function getExpiryStatus(expiredDate) {
  if (!expiredDate) {
    return { key: 'none', label: 'Tanpa ED', style: 'bg-slate-100 text-slate-600 ring-slate-500/20' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(expiredDate);
  exp.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { key: 'expired', label: 'Kedaluwarsa', style: 'bg-rose-50 text-rose-700 ring-rose-600/20' };
  }
  if (diffDays <= 90) {
    return {
      key: 'near',
      label: `Mendekati ED (${diffDays} hr)`,
      style: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    };
  }
  return { key: 'safe', label: 'Aman', style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' };
}

export default function WarehouseStockPage() {
  const [rows, setRows] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseFilter, setWarehouseFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [expiryFilter, setExpiryFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    warehouseService
      .getAll()
      .then(setWarehouses)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = {};
    if (warehouseFilter) params.warehouse_id = warehouseFilter;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;

    warehouseStockService
      .getAll(params)
      .then(setRows)
      .catch(() => toast.error('Gagal memuat data Monitoring Stok Gudang dari MySQL'));
  }, [warehouseFilter, startDate, endDate]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const expStatus = getExpiryStatus(r.expired_date).key;
      const matchExpiry = expiryFilter === 'all' || expStatus === expiryFilter;
      const matchSearch =
        !q ||
        (r.product_name || '').toLowerCase().includes(q) ||
        (r.product_sku || '').toLowerCase().includes(q) ||
        (r.batch_number || '').toLowerCase().includes(q) ||
        (r.warehouse_name || '').toLowerCase().includes(q);
      return matchExpiry && matchSearch;
    });
  }, [rows, expiryFilter, search]);

  const pagination = usePagination(filteredRows, 15);

  const summary = useMemo(() => {
    let totalQtyIn = 0;
    let nearExpiry = 0;
    let expired = 0;
    rows.forEach((r) => {
      totalQtyIn += Number(r.qty_in_period || 0);
      const st = getExpiryStatus(r.expired_date).key;
      if (st === 'near') nearExpiry += 1;
      if (st === 'expired') expired += 1;
    });
    return {
      totalBatches: rows.length,
      totalQtyIn,
      nearExpiry,
      expired,
    };
  }, [rows]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Gudang &rsaquo; Laporan
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">
          Monitoring Stok Gudang &amp; Batch (Per Periode)
        </h2>
        <p className="text-sm text-slate-500">
          Pantau stok masuk per gudang, nomor batch, dan tanggal kedaluwarsa (FEFO) berdasarkan
          periode penerimaan.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Batch Tercatat</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalBatches}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Unit Masuk (Periode)</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <PackageCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {summary.totalQtyIn.toLocaleString('id-ID')}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Mendekati ED (&le;90 Hari)</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.nearExpiry}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sudah Kedaluwarsa</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <ShieldAlert className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">{summary.expired}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk, SKU, no. batch, atau gudang..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
          >
            <option value="">Semua Gudang</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.code} - {w.name}
              </option>
            ))}
          </select>

          <select
            value={expiryFilter}
            onChange={(e) => setExpiryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
          >
            <option value="all">Semua Status ED</option>
            <option value="expired">Sudah Kedaluwarsa</option>
            <option value="near">Mendekati ED (&le;90 hari)</option>
            <option value="safe">Aman</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <CalendarRange className="h-4 w-4 text-slate-400" />
          <span className="font-medium text-slate-500">Periode Terima:</span>
          <IndonesianDateInput
            value={startDate}
            onChange={(val) => setStartDate(val)}
            className="w-36 py-1.5"
          />
          <span className="text-slate-400">s/d</span>
          <IndonesianDateInput
            value={endDate}
            onChange={(val) => setEndDate(val)}
            className="w-36 py-1.5"
          />
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="font-medium text-brand-600 hover:underline"
            >
              Reset Periode
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Gudang</th>
                <th className="px-5 py-3.5 font-medium">Produk</th>
                <th className="px-5 py-3.5 font-medium">No. Batch</th>
                <th className="px-5 py-3.5 font-medium">Tgl Kedaluwarsa (ED)</th>
                <th className="px-5 py-3.5 text-center font-medium">Status ED</th>
                <th className="px-5 py-3.5 text-right font-medium">Qty Masuk (Periode)</th>
                <th className="px-5 py-3.5 text-right font-medium">Stok Total Saat Ini</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map((row, idx) => {
                const expStatus = getExpiryStatus(row.expired_date);
                return (
                  <tr key={`${row.warehouse_id}-${row.product_id}-${row.batch_number}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs font-semibold text-slate-700">
                      {row.warehouse_name}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{row.product_name}</div>
                      <div className="font-mono text-xs text-slate-400">{row.product_sku}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                      {row.batch_number}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-700">
                      {row.expired_date ? formatDate(row.expired_date) : '-'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                          expStatus.style
                        )}
                      >
                        {expStatus.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono font-semibold text-emerald-700">
                      +{row.qty_in_period.toLocaleString('id-ID')} {row.base_unit_code || 'PCS'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono font-bold text-slate-900">
                      {row.current_total_stock.toLocaleString('id-ID')} {row.base_unit_code || 'PCS'}
                    </td>
                  </tr>
                );
              })}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada data stok batch pada periode ini. Lakukan penerimaan barang (Goods
                    Receipt) terlebih dahulu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          pageSize={pagination.pageSize}
          onPageChange={pagination.setPage}
          onPageSizeChange={pagination.setPageSize}
        />
      </div>
    </div>
  );
}
