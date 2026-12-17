import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FileSpreadsheet, Search, Eye, Clock, Package } from 'lucide-react';
import api from '../../services/api';
import { organizationService } from '../../services/organizationService';
import { warehouseService } from '../../services/branchWarehouseService';
import { itemGroupService } from '../../services/itemGroupService';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const TABS = [
  { key: 'monthly', label: 'Persediaan Fisik dan Harga Bulanan' },
  { key: 'yearly', label: 'Persediaan Fisik dan Harga Setahun' },
  { key: 'unit', label: 'Persediaan Fisik dan Harga Per Unit' },
  { key: 'aging', label: 'Usia Stok Barang' },
];

function fmtNum(n) {
  return Number(n || 0).toLocaleString('id-ID');
}

export default function PhysicalInventoryReportPage() {
  const [activeTab, setActiveTab] = useState('monthly');
  const [orgs, setOrgs] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [groups, setGroups] = useState([]);

  const [orgId, setOrgId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      organizationService.getAll(),
      warehouseService.getAll(),
      itemGroupService.getAll(),
    ])
      .then(([orgData, whData, grpData]) => {
        setOrgs(orgData);
        setWarehouses(whData);
        setGroups(grpData);
      })
      .catch(() => {});
  }, []);

  const fetchReport = async (tab = activeTab) => {
    setLoading(true);
    try {
      const params = {
        mode: tab,
        period: tab === 'yearly' ? period.slice(0, 4) : period.slice(0, 7),
      };
      if (warehouseId) params.warehouse_id = warehouseId;
      if (groupId) params.group_id = groupId;
      if (search.trim()) params.search = search.trim();

      const { data } = await api.get('/reports/physical-inventory', { params });
      setRows(data.rows || []);
    } catch {
      toast.error('Gagal memuat Laporan Persediaan Fisik dan Harga');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const branchOrgs = useMemo(
    () => orgs.filter((o) => o.org_type === 'CABANG'),
    [orgs]
  );

  const filteredWarehouses = useMemo(() => {
    if (!orgId) return warehouses;
    const selectedOrg = branchOrgs.find((o) => String(o.id) === String(orgId));
    if (!selectedOrg) return warehouses;

    const orgWords = String(selectedOrg.name || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['apotek', 'apotik', 'nisa', 'farma', 'cabang', 'group'].includes(w));

    return warehouses.filter((w) => {
      const hay = `${w.name || ''} ${w.branch_name || ''} ${w.address || ''}`.toLowerCase();
      return orgWords.some((word) => hay.includes(word));
    });
  }, [orgId, branchOrgs, warehouses]);

  const handleOrgChange = (nextOrgId) => {
    setOrgId(nextOrgId);
    setWarehouseId('');
  };

  const pagination = usePagination(rows, 20);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        qty_opening: acc.qty_opening + r.qty_opening,
        val_opening: acc.val_opening + r.val_opening,
        qty_in: acc.qty_in + r.qty_in,
        val_in: acc.val_in + r.val_in,
        qty_out: acc.qty_out + r.qty_out,
        val_out: acc.val_out + r.val_out,
        qty_return_po: acc.qty_return_po + r.qty_return_po,
        val_return_po: acc.val_return_po + r.val_return_po,
        qty_closing: acc.qty_closing + r.qty_closing,
        val_closing: acc.val_closing + r.val_closing,
      }),
      {
        qty_opening: 0,
        val_opening: 0,
        qty_in: 0,
        val_in: 0,
        qty_out: 0,
        val_out: 0,
        qty_return_po: 0,
        val_return_po: 0,
        qty_closing: 0,
        val_closing: 0,
      }
    );
  }, [rows]);

  const handleExportExcel = () => {
    if (rows.length === 0) {
      toast.error('Tidak ada data untuk diekspor');
      return;
    }

    const headers =
      activeTab === 'aging'
        ? [
            'No',
            'Gudang',
            'Kode Barang',
            'Nama Barang',
            'Satuan',
            'No Batch',
            'Tgl Terima',
            'Usia Stok (Hari)',
            'Tgl Kedaluwarsa',
            'Sisa Hari ED',
            'Saldo Akhir',
            'Harga Satuan',
            'Total Rupiah',
          ]
        : [
            'No',
            'Gudang',
            'Periode',
            'Kode Barang',
            'Nama Barang',
            'Satuan',
            'Saldo Awal Qty',
            'Saldo Awal Harga',
            'Saldo Awal Rp',
            'Penerimaan Qty',
            'Penerimaan Harga',
            'Penerimaan Rp',
            'Pengeluaran Qty',
            'Pengeluaran Harga',
            'Pengeluaran Rp',
            'Retur PO Qty',
            'Retur PO Harga',
            'Retur PO Rp',
            'Saldo Akhir Qty',
            'Saldo Akhir Harga',
            'Saldo Akhir Rp',
          ];

    const csvRows = rows.map((r, idx) =>
      activeTab === 'aging'
        ? [
            idx + 1,
            r.warehouse_label,
            r.sku,
            r.name,
            r.unit_code,
            r.batch_number,
            r.last_receipt_date ? String(r.last_receipt_date).slice(0, 10) : '-',
            r.age_days ?? '-',
            r.expired_date ? String(r.expired_date).slice(0, 10) : '-',
            r.days_to_expiry ?? '-',
            r.qty_closing,
            r.unit_price,
            r.val_closing,
          ]
        : [
            idx + 1,
            r.warehouse_label,
            r.period,
            r.sku,
            r.name,
            r.unit_code,
            r.qty_opening,
            r.unit_price,
            r.val_opening,
            r.qty_in,
            r.unit_price,
            r.val_in,
            r.qty_out,
            r.unit_price,
            r.val_out,
            r.qty_return_po,
            r.unit_price,
            r.val_return_po,
            r.qty_closing,
            r.unit_price,
            r.val_closing,
          ]
    );

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCsv).join(','), ...csvRows.map((row) => row.map(escapeCsv).join(','))].join(
        '\r\n'
      );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Persediaan_Fisik_Harga_${activeTab}_${period}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Laporan berhasil diekspor ke Excel (CSV)');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Gudang &rsaquo; Laporan
          </p>
          <h2 className="mt-0.5 text-xl font-bold uppercase tracking-tight text-slate-900">
            Persediaan Fisik dan Harga
          </h2>
        </div>
      </div>

      {/* OWL-Style Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'rounded-t-lg px-4 py-2 text-xs font-semibold transition',
              activeTab === tab.key
                ? 'bg-slate-800 text-white shadow-sm'
                : 'bg-cyan-600/90 text-white hover:bg-cyan-700'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Perusahaan / Cabang
            </label>
            <select
              value={orgId}
              onChange={(e) => handleOrgChange(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Seluruhnya</option>
              {branchOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} - {o.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Gudang</label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Seluruhnya</option>
              {filteredWarehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} - {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">Kelompok</label>
            <select
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
            >
              <option value="">Seluruhnya</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Nama Barang
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Nama / SKU..."
                className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-2.5 text-xs outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              {activeTab === 'yearly' ? 'Tahun' : 'Periode (Bulan)'}
            </label>
            {activeTab === 'yearly' ? (
              <input
                type="number"
                min="2020"
                max="2035"
                value={period.slice(0, 4)}
                onChange={(e) => setPeriod(`${e.target.value}-01`)}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
              />
            ) : (
              <input
                type="month"
                value={period.slice(0, 7)}
                onChange={(e) => setPeriod(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-blue-500"
              />
            )}
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => fetchReport(activeTab)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-900 disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Excel
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          {activeTab === 'aging' ? (
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-blue-700 text-[11px] font-semibold text-white">
                <tr>
                  <th className="border border-blue-600 px-3 py-2.5 text-center">No.</th>
                  <th className="border border-blue-600 px-3 py-2.5">Gudang</th>
                  <th className="border border-blue-600 px-3 py-2.5">Kode Barang</th>
                  <th className="border border-blue-600 px-3 py-2.5">Nama Barang</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-center">Satuan</th>
                  <th className="border border-blue-600 px-3 py-2.5">No. Batch</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-center">Tgl Terima</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-center">Usia Stok</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-center">Expired Date</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-right">Saldo Akhir</th>
                  <th className="border border-blue-600 px-3 py-2.5 text-right">Total Rupiah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pagination.paginatedItems.map((r, idx) => (
                  <tr key={r.product_id} className="hover:bg-blue-50/40">
                    <td className="border-r border-slate-100 px-3 py-2 text-center text-slate-500">
                      {(pagination.page - 1) * pagination.pageSize + idx + 1}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 text-slate-600">
                      {r.warehouse_label}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 font-mono font-semibold text-brand-700">
                      {r.sku}
                    </td>
                    <td className="border-r border-slate-100 px-3 py-2 font-semibold text-slate-900">
                      {r.name}
                    </td>
                    <td className="border-r border-slate-100 px-3 py-2 text-center font-mono">
                      {r.unit_code}
                    </td>
                    <td className="border-r border-slate-100 px-3 py-2 font-mono text-slate-700">
                      {r.batch_number}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 text-center">
                      {r.last_receipt_date ? formatDate(r.last_receipt_date) : '-'}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 text-center">
                      {r.age_days !== null ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          <Clock className="h-3 w-3" />
                          {r.age_days} hr
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 text-center">
                      {r.expired_date ? formatDate(r.expired_date) : '-'}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-3 py-2 text-right font-mono font-bold">
                      {fmtNum(r.qty_closing)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-bold text-emerald-700">
                      {fmtNum(r.val_closing)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse text-left text-[11px]">
              <thead className="bg-cyan-600 font-semibold text-white">
                <tr>
                  <th rowSpan={2} className="border border-cyan-500/80 px-2.5 py-2 text-center">
                    No.
                  </th>
                  <th rowSpan={2} className="border border-cyan-500/80 px-2.5 py-2">
                    Gudang
                  </th>
                  <th rowSpan={2} className="border border-cyan-500/80 px-2.5 py-2 text-center">
                    Periode
                  </th>
                  <th rowSpan={2} className="border border-cyan-500/80 px-2.5 py-2">
                    Kode Barang
                  </th>
                  <th rowSpan={2} className="min-w-[180px] border border-cyan-500/80 px-2.5 py-2">
                    Nama Barang
                  </th>
                  <th rowSpan={2} className="border border-cyan-500/80 px-2.5 py-2 text-center">
                    Satuan
                  </th>
                  <th colSpan={3} className="border border-amber-800/80 bg-amber-900/90 px-2 py-1.5 text-center">
                    Saldo Awal
                  </th>
                  <th colSpan={3} className="border border-teal-700/80 bg-teal-800 px-2 py-1.5 text-center">
                    Penerimaan
                  </th>
                  <th colSpan={3} className="border border-slate-600/80 bg-slate-700 px-2 py-1.5 text-center">
                    Pengeluaran
                  </th>
                  <th colSpan={3} className="border border-rose-900/80 bg-rose-950/90 px-2 py-1.5 text-center">
                    Retur PO
                  </th>
                  <th colSpan={3} className="border border-blue-800/80 bg-blue-900 px-2 py-1.5 text-center">
                    Saldo Akhir
                  </th>
                </tr>
                <tr className="text-[10px]">
                  {[
                    { key: 'open', cls: 'border-amber-800/60 bg-amber-800/85' },
                    { key: 'in', cls: 'border-teal-600/60 bg-teal-700/90' },
                    { key: 'out', cls: 'border-slate-500/60 bg-slate-600/90' },
                    { key: 'ret', cls: 'border-rose-800/60 bg-rose-900/85' },
                    { key: 'close', cls: 'border-blue-700/60 bg-blue-800/90' },
                  ].map((grp) => (
                    <>
                      <th key={`q-${grp.key}`} className={`border px-2 py-1.5 text-right ${grp.cls}`}>
                        Kuantitas
                      </th>
                      <th key={`p-${grp.key}`} className={`border px-2 py-1.5 text-right ${grp.cls}`}>
                        Harga Satuan
                      </th>
                      <th key={`v-${grp.key}`} className={`border px-2 py-1.5 text-right ${grp.cls}`}>
                        Total Rupiah
                      </th>
                    </>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pagination.paginatedItems.map((r, idx) => (
                  <tr key={r.product_id} className="hover:bg-blue-50/40">
                    <td className="border-r border-slate-100 px-2.5 py-2 text-center text-slate-500">
                      {(pagination.page - 1) * pagination.pageSize + idx + 1}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-2.5 py-2 text-slate-600">
                      {r.warehouse_label}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-2.5 py-2 text-center font-mono">
                      {r.period}
                    </td>
                    <td className="whitespace-nowrap border-r border-slate-100 px-2.5 py-2 font-mono font-semibold text-brand-700">
                      {r.sku}
                    </td>
                    <td className="border-r border-slate-100 px-2.5 py-2 font-semibold text-slate-900">
                      {r.name}
                    </td>
                    <td className="border-r border-slate-100 px-2.5 py-2 text-center font-mono">
                      {r.unit_code}
                    </td>

                    {/* Saldo Awal */}
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono">
                      {r.qty_opening ? fmtNum(r.qty_opening) : ''}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-slate-500">
                      {r.qty_opening ? fmtNum(r.unit_price) : ''}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-right font-mono font-semibold">
                      {r.val_opening ? fmtNum(r.val_opening) : ''}
                    </td>

                    {/* Penerimaan */}
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-emerald-700">
                      {r.qty_in ? fmtNum(r.qty_in) : ''}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-slate-500">
                      {r.qty_in ? fmtNum(r.unit_price) : ''}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-right font-mono font-semibold text-emerald-700">
                      {r.val_in ? fmtNum(r.val_in) : ''}
                    </td>

                    {/* Pengeluaran */}
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-amber-700">
                      {r.qty_out ? fmtNum(r.qty_out) : ''}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-slate-500">
                      {r.qty_out ? fmtNum(r.unit_price) : ''}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-right font-mono font-semibold text-amber-700">
                      {r.val_out ? fmtNum(r.val_out) : ''}
                    </td>

                    {/* Retur PO */}
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-rose-700">
                      {r.qty_return_po ? fmtNum(r.qty_return_po) : ''}
                    </td>
                    <td className="border-r border-slate-100 px-2 py-2 text-right font-mono text-slate-500">
                      {r.qty_return_po ? fmtNum(r.unit_price) : ''}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2 text-right font-mono font-semibold text-rose-700">
                      {r.val_return_po ? fmtNum(r.val_return_po) : ''}
                    </td>

                    {/* Saldo Akhir */}
                    <td className="border-r border-slate-100 bg-blue-50/40 px-2 py-2 text-right font-mono font-bold text-slate-900">
                      {fmtNum(r.qty_closing)}
                    </td>
                    <td className="border-r border-slate-100 bg-blue-50/40 px-2 py-2 text-right font-mono text-slate-600">
                      {fmtNum(r.unit_price)}
                    </td>
                    <td className="bg-blue-50/40 px-2 py-2 text-right font-mono font-bold text-blue-800">
                      {fmtNum(r.val_closing)}
                    </td>
                  </tr>
                ))}

                {rows.length > 0 && (
                  <tr className="bg-slate-100 font-bold text-slate-900">
                    <td colSpan={6} className="border-r border-slate-200 px-3 py-2.5 text-right">
                      GRAND TOTAL ({rows.length} Item)
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono">
                      {fmtNum(totals.qty_opening)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5" />
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono">
                      {fmtNum(totals.val_opening)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-emerald-700">
                      {fmtNum(totals.qty_in)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5" />
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-emerald-700">
                      {fmtNum(totals.val_in)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-amber-700">
                      {fmtNum(totals.qty_out)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5" />
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-amber-700">
                      {fmtNum(totals.val_out)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-rose-700">
                      {fmtNum(totals.qty_return_po)}
                    </td>
                    <td className="border-r border-slate-200 px-2 py-2.5" />
                    <td className="border-r border-slate-200 px-2 py-2.5 text-right font-mono text-rose-700">
                      {fmtNum(totals.val_return_po)}
                    </td>
                    <td className="border-r border-slate-200 bg-blue-100/60 px-2 py-2.5 text-right font-mono">
                      {fmtNum(totals.qty_closing)}
                    </td>
                    <td className="border-r border-slate-200 bg-blue-100/60 px-2 py-2.5" />
                    <td className="bg-blue-100/60 px-2 py-2.5 text-right font-mono text-blue-900">
                      {fmtNum(totals.val_closing)}
                    </td>
                  </tr>
                )}

                {rows.length === 0 && !loading && (
                  <tr>
                    <td colSpan={21} className="px-4 py-10 text-center text-sm text-slate-500">
                      <Package className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      Tidak ada data persediaan pada filter yang dipilih.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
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
