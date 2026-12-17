import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ClipboardCheck,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Save,
  Eye,
  Printer,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { warehouseService } from '../../services/branchWarehouseService';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { formatDate as formatDateID } from '../../utils/formatDate';

const API_BASE = 'http://localhost:8001/api/v1';

const formatRp = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number(val || 0));

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function StockOpnamePage() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [warehouses, setWarehouses] = useState([]);
  const [opnames, setOpnames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Mode: 'list' | 'form' | 'detail'
  const [mode, setMode] = useState('list');
  const [editingId, setEditingId] = useState(null);
  const [detailData, setDetailData] = useState(null);

  // Form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [opnameDate, setOpnameDate] = useState(todayStr);
  const [periodMonth, setPeriodMonth] = useState(new Date().getMonth() + 1);
  const [periodYear, setPeriodYear] = useState(new Date().getFullYear());
  const [warehouseId, setWarehouseId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemSearch, setItemSearch] = useState('');
  const [onlyGapFilter, setOnlyGapFilter] = useState(false);
  const [listSearch, setListSearch] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [whList, soRes] = await Promise.all([
        warehouseService.getAll(),
        fetch(`${API_BASE}/warehouse/stock-opnames`).then((r) => r.json()),
      ]);
      setWarehouses(Array.isArray(whList) ? whList : []);
      setOpnames(Array.isArray(soRes) ? soRes : []);
      if (!warehouseId && Array.isArray(whList) && whList.length > 0) {
        setWarehouseId(String(whList[0].id));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartNew = async () => {
    const defMonth = new Date().getMonth() + 1;
    const defYear = new Date().getFullYear();
    const defWh = warehouseId || (warehouses[0] ? String(warehouses[0].id) : '');
    setEditingId(null);
    setOpnameDate(todayStr);
    setPeriodMonth(defMonth);
    setPeriodYear(defYear);
    if (defWh) setWarehouseId(defWh);
    setNotes('Stok Opname Akhir Bulan');
    setItemSearch('');
    setOnlyGapFilter(false);
    setMode('form');
    await loadPrepareItems(defWh, defYear, defMonth);
  };

  const loadPrepareItems = async (whId = warehouseId, yr = periodYear, mo = periodMonth) => {
    setLoadingItems(true);
    try {
      const params = new URLSearchParams();
      if (whId) params.set('warehouse_id', whId);
      if (yr) params.set('period_year', yr);
      if (mo) params.set('period_month', mo);
      const res = await fetch(`${API_BASE}/warehouse/stock-opnames/prepare?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memuat data stok');
      setItems(
        (Array.isArray(data) ? data : []).map((it) => ({
          ...it,
          notes: '',
        }))
      );
    } catch (err) {
      alert('Gagal memuat data stok sistem: ' + err.message);
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    if (mode === 'form' && !editingId && warehouseId) {
      loadPrepareItems(warehouseId, periodYear, periodMonth);
    }
  }, [warehouseId, periodYear, periodMonth]);

  const handleEditDraft = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-opnames/${id}`);
      const data = await res.json();
      setEditingId(data.id);
      setOpnameDate(String(data.opname_date).slice(0, 10));
      setPeriodMonth(Number(data.period_month));
      setPeriodYear(Number(data.period_year));
      setWarehouseId(String(data.warehouse_id));
      setNotes(data.notes || '');
      setItems(
        (data.items || []).map((it) => ({
          product_id: it.product_id,
          code: it.product_code,
          name: it.product_name,
          unit: it.unit || 'Pcs',
          system_qty: Number(it.system_qty),
          physical_qty: Number(it.physical_qty),
          unit_cost: Number(it.unit_cost),
          notes: it.notes || '',
        }))
      );
      setMode('form');
    } catch (err) {
      alert('Gagal membuka draft opname: ' + err.message);
    }
  };

  const handleViewDetail = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-opnames/${id}`);
      const data = await res.json();
      setDetailData(data);
      setMode('detail');
    } catch (err) {
      alert('Gagal memuat detail opname: ' + err.message);
    }
  };

  const handlePhysicalChange = (productId, val) => {
    const num = val === '' ? 0 : Number(val);
    setItems((prev) =>
      prev.map((it) => (it.product_id === productId ? { ...it, physical_qty: num } : it))
    );
  };

  const handleNoteChange = (productId, val) => {
    setItems((prev) =>
      prev.map((it) => (it.product_id === productId ? { ...it, notes: val } : it))
    );
  };

  const summary = useMemo(() => {
    let totalItems = items.length;
    let totalGapItems = 0;
    let totalPlus = 0;
    let totalMinus = 0;
    let totalGapValue = 0;
    for (const it of items) {
      const gap = Number(it.physical_qty) - Number(it.system_qty);
      if (gap !== 0) {
        totalGapItems += 1;
        if (gap > 0) totalPlus += gap;
        else totalMinus += Math.abs(gap);
        totalGapValue += gap * Number(it.unit_cost || 0);
      }
    }
    return { totalItems, totalGapItems, totalPlus, totalMinus, totalGapValue };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((it) => {
      const gap = Number(it.physical_qty) - Number(it.system_qty);
      if (onlyGapFilter && gap === 0) return false;
      if (!q) return true;
      return (
        String(it.name || '').toLowerCase().includes(q) ||
        String(it.code || '').toLowerCase().includes(q)
      );
    });
  }, [items, itemSearch, onlyGapFilter]);

  const filteredOpnames = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return opnames;
    return opnames.filter(
      (o) =>
        String(o.opname_number || '').toLowerCase().includes(q) ||
        String(o.warehouse_name || '').toLowerCase().includes(q) ||
        String(o.status || '').toLowerCase().includes(q)
    );
  }, [opnames, listSearch]);

  const handleSave = async (targetStatus) => {
    if (!warehouseId) return alert('Pilih gudang terlebih dahulu.');
    if (items.length === 0) return alert('Daftar barang masih kosong.');
    if (
      targetStatus === 'Selesai' &&
      !window.confirm(
        `Finalisasi Stok Opname ini? Terdapat ${summary.totalGapItems} item dengan selisih (GAP).`
      )
    ) {
      return;
    }

    setSaving(true);
    try {
      const payload = {
        opname_date: opnameDate,
        period_year: Number(periodYear),
        period_month: Number(periodMonth),
        warehouse_id: Number(warehouseId),
        branch_code: currentUser?.org_code || 'NFJKT',
        status: targetStatus,
        notes,
        created_by: currentUser?.name || currentUser?.username || 'Admin',
        items,
      };
      const url = editingId
        ? `${API_BASE}/warehouse/stock-opnames/${editingId}`
        : `${API_BASE}/warehouse/stock-opnames`;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal menyimpan Stok Opname');

      alert(
        targetStatus === 'Selesai'
          ? 'Stok Opname berhasil difinalisasi! Jika ada GAP, silakan lanjutkan ke proses Stok Adjustment.'
          : 'Draft Stok Opname berhasil disimpan.'
      );
      setMode('list');
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOpname = async (id) => {
    if (!window.confirm('Batalkan dokumen Stok Opname ini? (Status akan diubah menjadi Cancel)')) return;
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-opnames/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Cancel' }),
      });
      if (!res.ok) throw new Error('Gagal membatalkan opname');
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handlePrintOpname = (data) => {
    const win = window.open('', '_blank', 'width=960,height=720');
    const rowsHtml = (data.items || [])
      .map(
        (it, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td>${it.product_code || '-'}</td>
        <td>${it.product_name || '-'}</td>
        <td style="text-align:center">${it.unit || 'Pcs'}</td>
        <td style="text-align:right">${it.system_qty}</td>
        <td style="text-align:right">${it.physical_qty}</td>
        <td style="text-align:right;font-weight:bold;color:${it.gap_qty < 0 ? '#dc2626' : it.gap_qty > 0 ? '#16a34a' : '#334155'}">${it.gap_qty > 0 ? '+' : ''}${it.gap_qty}</td>
        <td style="text-align:right">${formatRp(it.gap_value)}</td>
        <td>${it.notes || '-'}</td>
      </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head>
          <title>Berita Acara Stok Opname - ${data.opname_number}</title>
          <style>
            @page { size: A4 landscape; margin: 14mm; }
            body { font-family: Arial, sans-serif; font-size: 11px; color: #1e293b; }
            h2 { margin: 0 0 4px 0; text-align: center; }
            .sub { text-align: center; color: #475569; margin-bottom: 14px; }
            .meta { width: 100%; margin-bottom: 12px; border-collapse: collapse; }
            .meta td { padding: 3px 6px; }
            table.grid { width: 100%; border-collapse: collapse; margin-top: 8px; }
            table.grid th, table.grid td { border: 1px solid #cbd5e1; padding: 5px 7px; }
            table.grid th { background: #f1f5f9; }
            .sign { display: flex; justify-content: space-between; margin-top: 32px; text-align: center; }
            .sign div { width: 28%; }
            .line { margin-top: 52px; border-top: 1px solid #334155; padding-top: 4px; }
          </style>
        </head>
        <body>
          <h2>BERITA ACARA STOK OPNAME AKHIR BULAN</h2>
          <div class="sub">APOTEK NISA FARMA — ${data.warehouse_name || 'Gudang Farmasi'}</div>
          <table class="meta">
            <tr>
              <td><strong>No. Opname:</strong> ${data.opname_number}</td>
              <td><strong>Tanggal:</strong> ${formatDateID(data.opname_date)}</td>
              <td><strong>Periode:</strong> ${MONTHS[(data.period_month || 1) - 1]} ${data.period_year}</td>
              <td><strong>Status:</strong> ${data.status}</td>
            </tr>
            <tr>
              <td colspan="2"><strong>Petugas:</strong> ${data.created_by || '-'}</td>
              <td colspan="2"><strong>Total Item GAP:</strong> ${data.total_gap_items} item (${formatRp(data.total_gap_value)})</td>
            </tr>
          </table>
          <table class="grid">
            <thead>
              <tr>
                <th>No</th><th>Kode</th><th>Nama Obat / Produk</th><th>Satuan</th>
                <th>Stok Sistem</th><th>Stok Fisik</th><th>Selisih (GAP)</th><th>Nilai GAP</th><th>Catatan</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="sign">
            <div>Dibuat Oleh (Petugas Gudang)<div class="line">${data.created_by || '...................'}</div></div>
            <div>Diperiksa Oleh (Apoteker / APJ)<div class="line">...................</div></div>
            <div>Disetujui Oleh (Kepala Cabang)<div class="line">...................</div></div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const statusBadge = (st) => {
    if (st === 'Adjusted') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (st === 'Selesai') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (st === 'Cancel') return 'bg-rose-100 text-rose-700 border-rose-200';
    return 'bg-amber-100 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">
            Gudang &rsaquo; Proses &rsaquo; Stok Opname
          </p>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mt-1">
            <ClipboardCheck className="w-6 h-6 text-indigo-600" />
            Stok Opname Akhir Bulan
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Hitung stok fisik obat/produk secara manual, bandingkan dengan stok sistem, dan lanjutkan selisih (GAP) ke Stok Adjustment.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode !== 'list' ? (
            <button
              onClick={() => setMode('list')}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Kembali ke Daftar
            </button>
          ) : (
            <button
              onClick={handleStartNew}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Mulai Stok Opname Baru
            </button>
          )}
        </div>
      </div>

      {/* LIST MODE */}
      {mode === 'list' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Cari nomor opname, gudang, atau status..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
            <button
              onClick={loadData}
              className="px-3 py-2 text-sm text-slate-600 hover:text-indigo-600 flex items-center gap-1.5"
            >
              <RefreshCw className="w-4 h-4" /> Refresh
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">No. Opname</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Periode</th>
                  <th className="px-4 py-3">Gudang</th>
                  <th className="px-4 py-3 text-center">Total Item</th>
                  <th className="px-4 py-3 text-center">Item GAP</th>
                  <th className="px-4 py-3 text-right">Nilai GAP</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-400">
                      Memuat data stok opname...
                    </td>
                  </tr>
                ) : filteredOpnames.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                      Belum ada dokumen Stok Opname. Klik <strong>Mulai Stok Opname Baru</strong> untuk memulai.
                    </td>
                  </tr>
                ) : (
                  filteredOpnames.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-indigo-700">{row.opname_number}</td>
                      <td className="px-4 py-3">{formatDateID(row.opname_date)}</td>
                      <td className="px-4 py-3">
                        {MONTHS[(row.period_month || 1) - 1]} {row.period_year}
                      </td>
                      <td className="px-4 py-3">{row.warehouse_name || '-'}</td>
                      <td className="px-4 py-3 text-center">{row.total_items}</td>
                      <td className="px-4 py-3 text-center">
                        {row.total_gap_items > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                            <AlertTriangle className="w-3 h-3" /> {row.total_gap_items} item
                          </span>
                        ) : (
                          <span className="text-xs text-emerald-600 font-medium">0 (Sesuai)</span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          row.total_gap_value < 0
                            ? 'text-rose-600'
                            : row.total_gap_value > 0
                            ? 'text-emerald-600'
                            : 'text-slate-600'
                        }`}
                      >
                        {formatRp(row.total_gap_value)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadge(
                            row.status
                          )}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleViewDetail(row.id)}
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                            title="Lihat Detail"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {row.status === 'Draft' && (
                            <>
                              <button
                                onClick={() => handleEditDraft(row.id)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-semibold"
                              >
                                Edit Draft
                              </button>
                              <button
                                onClick={() => handleCancelOpname(row.id)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                                title="Cancel Opname"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {row.status === 'Selesai' && row.total_gap_items > 0 && (
                            <button
                              onClick={() =>
                                navigate(`/procurement/warehouse/stock-adjustment?opnameId=${row.id}`)
                              }
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              Adjustment <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FORM MODE */}
      {mode === 'form' && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Opname</label>
              <IndonesianDateInput value={opnameDate} onChange={setOpnameDate} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Periode Bulan & Tahun</label>
              <div className="flex gap-2">
                <select
                  value={periodMonth}
                  onChange={(e) => setPeriodMonth(Number(e.target.value))}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {MONTHS.map((m, i) => (
                    <option key={m} value={i + 1}>
                      {m}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={periodYear}
                  onChange={(e) => setPeriodYear(Number(e.target.value))}
                  className="w-24 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Gudang Farmasi</label>
              <select
                value={warehouseId}
                onChange={(e) => setWarehouseId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Catatan</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan opname..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Item Diperiksa</p>
              <p className="text-xl font-bold text-slate-800 mt-1">{summary.totalItems} item</p>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
              <p className="text-xs text-amber-700">Item Berselisih (GAP)</p>
              <p className="text-xl font-bold text-amber-800 mt-1">{summary.totalGapItems} item</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Selisih Lebih / Kurang</p>
              <p className="text-sm font-bold mt-1.5">
                <span className="text-emerald-600">+{summary.totalPlus}</span> /{' '}
                <span className="text-rose-600">-{summary.totalMinus}</span>
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Nilai GAP</p>
              <p
                className={`text-xl font-bold mt-1 ${
                  summary.totalGapValue < 0
                    ? 'text-rose-600'
                    : summary.totalGapValue > 0
                    ? 'text-emerald-600'
                    : 'text-slate-800'
                }`}
              >
                {formatRp(summary.totalGapValue)}
              </p>
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Cari kode atau nama obat..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyGapFilter}
                  onChange={(e) => setOnlyGapFilter(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Tampilkan hanya yang ada selisih (GAP)
              </label>
            </div>

            <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Nama Obat / Produk</th>
                    <th className="px-4 py-3 text-center">Satuan</th>
                    <th className="px-4 py-3 text-right">Stok Sistem</th>
                    <th className="px-4 py-3 text-center w-36">Stok Fisik (Manual)</th>
                    <th className="px-4 py-3 text-right">Selisih (GAP)</th>
                    <th className="px-4 py-3 text-right">Nilai GAP</th>
                    <th className="px-4 py-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((it) => {
                    const gap = Number(it.physical_qty) - Number(it.system_qty);
                    const gapVal = gap * Number(it.unit_cost || 0);
                    return (
                      <tr
                        key={it.product_id}
                        className={gap !== 0 ? 'bg-amber-50/40 hover:bg-amber-50/70' : 'hover:bg-slate-50'}
                      >
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{it.code}</td>
                        <td className="px-4 py-2.5 font-medium text-slate-800">{it.name}</td>
                        <td className="px-4 py-2.5 text-center text-slate-500">{it.unit}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-700">
                          {it.system_qty}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <input
                            type="number"
                            min="0"
                            value={it.physical_qty}
                            onChange={(e) => handlePhysicalChange(it.product_id, e.target.value)}
                            className="w-28 px-2.5 py-1.5 text-right text-sm font-semibold border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                          />
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right font-bold ${
                            gap < 0 ? 'text-rose-600' : gap > 0 ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {gap > 0 ? `+${gap}` : gap}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-right text-xs font-semibold ${
                            gapVal < 0 ? 'text-rose-600' : gapVal > 0 ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        >
                          {formatRp(gapVal)}
                        </td>
                        <td className="px-4 py-2.5">
                          <input
                            type="text"
                            value={it.notes}
                            onChange={(e) => handleNoteChange(it.product_id, e.target.value)}
                            placeholder="Alasan selisih..."
                            className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-md"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-3">
              <button
                disabled={saving}
                onClick={() => handleSave('Draft')}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4 text-blue-600" />
                Simpan Draft
              </button>
              <button
                disabled={saving}
                onClick={() => handleSave('Selesai')}
                className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                Finalisasi Stok Opname
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DETAIL MODE */}
      {mode === 'detail' && detailData && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-800">{detailData.opname_number}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBadge(
                    detailData.status
                  )}`}
                >
                  {detailData.status}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Tanggal: {formatDateID(detailData.opname_date)} &bull; Gudang: {detailData.warehouse_name} &bull; Petugas:{' '}
                {detailData.created_by}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePrintOpname(detailData)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Cetak A4
              </button>
              {detailData.status === 'Selesai' && detailData.total_gap_items > 0 && (
                <button
                  onClick={() =>
                    navigate(`/procurement/warehouse/stock-adjustment?opnameId=${detailData.id}`)
                  }
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  Lanjut ke Stok Adjustment <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Obat / Produk</th>
                  <th className="px-4 py-3 text-center">Satuan</th>
                  <th className="px-4 py-3 text-right">Stok Sistem</th>
                  <th className="px-4 py-3 text-right">Stok Fisik</th>
                  <th className="px-4 py-3 text-right">Selisih (GAP)</th>
                  <th className="px-4 py-3 text-right">Nilai GAP</th>
                  <th className="px-4 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(detailData.items || []).map((it) => (
                  <tr key={it.id} className={it.gap_qty !== 0 ? 'bg-amber-50/40' : ''}>
                    <td className="px-4 py-2.5 font-mono text-xs">{it.product_code}</td>
                    <td className="px-4 py-2.5 font-medium">{it.product_name}</td>
                    <td className="px-4 py-2.5 text-center">{it.unit || 'Pcs'}</td>
                    <td className="px-4 py-2.5 text-right">{it.system_qty}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{it.physical_qty}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold ${
                        it.gap_qty < 0
                          ? 'text-rose-600'
                          : it.gap_qty > 0
                          ? 'text-emerald-600'
                          : 'text-slate-400'
                      }`}
                    >
                      {it.gap_qty > 0 ? `+${it.gap_qty}` : it.gap_qty}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatRp(it.gap_value)}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{it.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
