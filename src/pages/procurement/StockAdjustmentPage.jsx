import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  SlidersHorizontal,
  CheckCircle2,
  Eye,
  Printer,
  RefreshCw,
  AlertTriangle,
  Plus,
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

export default function StockAdjustmentPage() {
  const { currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [warehouses, setWarehouses] = useState([]);
  const [adjustments, setAdjustments] = useState([]);
  const [pendingOpnames, setPendingOpnames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  // Mode: 'list' | 'form' | 'detail'
  const [mode, setMode] = useState('list');
  const [detailData, setDetailData] = useState(null);

  // Form state
  const todayStr = new Date().toISOString().slice(0, 10);
  const [adjustmentDate, setAdjustmentDate] = useState(todayStr);
  const [warehouseId, setWarehouseId] = useState('');
  const [sourceOpnameId, setSourceOpnameId] = useState('');
  const [reason, setReason] = useState('Penyesuaian selisih (GAP) hasil Stok Opname');
  const [items, setItems] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [whList, adjRes, soRes] = await Promise.all([
        warehouseService.getAll(),
        fetch(`${API_BASE}/warehouse/stock-adjustments`).then((r) => r.json()),
        fetch(`${API_BASE}/warehouse/stock-opnames?status=Selesai`).then((r) => r.json()),
      ]);
      setWarehouses(Array.isArray(whList) ? whList : []);
      setAdjustments(Array.isArray(adjRes) ? adjRes : []);
      const withGap = (Array.isArray(soRes) ? soRes : []).filter((s) => Number(s.total_gap_items) > 0);
      setPendingOpnames(withGap);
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

  // Auto-open form if redirected from StockOpnamePage with ?opnameId=...
  useEffect(() => {
    const opnameId = searchParams.get('opnameId');
    if (opnameId) {
      handleSelectOpname(opnameId);
      setMode('form');
    }
  }, [searchParams]);

  const handleSelectOpname = async (opId) => {
    setSourceOpnameId(String(opId || ''));
    if (!opId) {
      setItems([]);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-opnames/${opId}`);
      const data = await res.json();
      setWarehouseId(String(data.warehouse_id));
      setReason(`Adjustment selisih (GAP) dari ${data.opname_number}`);
      const gapItems = (data.items || [])
        .filter((it) => Number(it.gap_qty) !== 0)
        .map((it) => ({
          product_id: it.product_id,
          code: it.product_code,
          name: it.product_name,
          unit: it.unit || 'Pcs',
          system_qty: Number(it.system_qty),
          physical_qty: Number(it.physical_qty),
          unit_cost: Number(it.unit_cost),
          notes: it.notes || '',
        }));
      setItems(gapItems);
    } catch (err) {
      alert('Gagal memuat data GAP dari Stok Opname: ' + err.message);
    }
  };

  const handleViewDetail = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-adjustments/${id}`);
      const data = await res.json();
      setDetailData(data);
      setMode('detail');
    } catch (err) {
      alert('Gagal memuat detail adjustment: ' + err.message);
    }
  };

  const totalGapValue = useMemo(
    () =>
      items.reduce(
        (acc, it) => acc + (Number(it.physical_qty) - Number(it.system_qty)) * Number(it.unit_cost || 0),
        0
      ),
    [items]
  );

  const handlePostAdjustment = async () => {
    if (!warehouseId) return alert('Pilih gudang terlebih dahulu.');
    if (items.length === 0) return alert('Tidak ada item selisih (GAP) untuk diproses.');
    if (
      !window.confirm(
        `Posting Stok Adjustment untuk ${items.length} item? Stok sistem akan langsung diperbarui mengikuti stok fisik.`
      )
    ) {
      return;
    }

    setPosting(true);
    try {
      const res = await fetch(`${API_BASE}/warehouse/stock-adjustments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adjustment_date: adjustmentDate,
          warehouse_id: Number(warehouseId),
          branch_code: currentUser?.org_code || 'NFJKT',
          source_opname_id: sourceOpnameId ? Number(sourceOpnameId) : null,
          reason,
          created_by: currentUser?.name || currentUser?.username || 'Admin',
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal memposting Stok Adjustment');

      alert(`Stok Adjustment ${data.adjustment_number} berhasil diposting! Stok sistem telah disesuaikan.`);
      setSearchParams({});
      setMode('list');
      await loadData();
    } catch (err) {
      alert(err.message);
    } finally {
      setPosting(false);
    }
  };

  const handlePrintAdjustment = (data) => {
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
        <td style="text-align:right;font-weight:bold;color:${it.adjustment_qty < 0 ? '#dc2626' : '#16a34a'}">${it.adjustment_qty > 0 ? '+' : ''}${it.adjustment_qty}</td>
        <td style="text-align:right">${formatRp(it.adjustment_value)}</td>
        <td>${it.notes || '-'}</td>
      </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head>
          <title>Berita Acara Stok Adjustment - ${data.adjustment_number}</title>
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
          <h2>BERITA ACARA PENYESUAIAN STOK (STOCK ADJUSTMENT)</h2>
          <div class="sub">APOTEK NISA FARMA — ${data.warehouse_name || 'Gudang Farmasi'}</div>
          <table class="meta">
            <tr>
              <td><strong>No. Adjustment:</strong> ${data.adjustment_number}</td>
              <td><strong>Tanggal:</strong> ${formatDateID(data.adjustment_date)}</td>
              <td><strong>Ref. Opname:</strong> ${data.opname_number || 'Manual'}</td>
              <td><strong>Status:</strong> ${data.status}</td>
            </tr>
            <tr>
              <td colspan="2"><strong>Alasan:</strong> ${data.reason || '-'}</td>
              <td colspan="2"><strong>Total Nilai Adjustment:</strong> ${formatRp(data.total_gap_value)}</td>
            </tr>
          </table>
          <table class="grid">
            <thead>
              <tr>
                <th>No</th><th>Kode</th><th>Nama Obat / Produk</th><th>Satuan</th>
                <th>Stok Sebelum</th><th>Stok Sesudah (Fisik)</th><th>Qty Adjustment</th><th>Nilai Adjustment</th><th>Catatan</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
          <div class="sign">
            <div>Diproses Oleh<div class="line">${data.created_by || '...................'}</div></div>
            <div>Diverifikasi Oleh (APJ)<div class="line">...................</div></div>
            <div>Disetujui Oleh (Owner/Manager)<div class="line">...................</div></div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-600 uppercase">
            Gudang &rsaquo; Proses &rsaquo; Stok Adjustment
          </p>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mt-1">
            <SlidersHorizontal className="w-6 h-6 text-emerald-600" />
            Stok Adjustment (Penyesuaian Selisih / GAP)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Sesuaikan stok sistem secara resmi berdasarkan hasil selisih (GAP) dari proses Stok Opname.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode !== 'list' ? (
            <button
              onClick={() => {
                setSearchParams({});
                setMode('list');
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 text-sm font-medium"
            >
              Kembali ke Daftar
            </button>
          ) : (
            <button
              onClick={() => {
                setSourceOpnameId('');
                setItems([]);
                setMode('form');
              }}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center gap-2 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Proses Adjustment Baru
            </button>
          )}
        </div>
      </div>

      {/* Pending Opnames Banner */}
      {mode === 'list' && pendingOpnames.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-900">
                Ada {pendingOpnames.length} dokumen Stok Opname dengan selisih (GAP) menunggu Adjustment!
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Klik tombol di kanan untuk langsung menarik item GAP dan menyesuaikan stok sistem.
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              handleSelectOpname(pendingOpnames[0].id);
              setMode('form');
            }}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
          >
            Proses {pendingOpnames[0].opname_number}
          </button>
        </div>
      )}

      {/* LIST MODE */}
      {mode === 'list' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-700">Riwayat Stok Adjustment</h2>
            <button
              onClick={loadData}
              className="px-3 py-1.5 text-xs text-slate-600 hover:text-emerald-600 flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">No. Adjustment</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Ref. Stok Opname</th>
                  <th className="px-4 py-3">Gudang</th>
                  <th className="px-4 py-3 text-center">Jml Item</th>
                  <th className="px-4 py-3 text-right">Nilai Selisih</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-400">
                      Memuat riwayat adjustment...
                    </td>
                  </tr>
                ) : adjustments.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                      Belum ada riwayat Stok Adjustment.
                    </td>
                  </tr>
                ) : (
                  adjustments.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-semibold text-emerald-700">{row.adjustment_number}</td>
                      <td className="px-4 py-3">{formatDateID(row.adjustment_date)}</td>
                      <td className="px-4 py-3 font-medium text-indigo-600">
                        {row.opname_number || 'Manual'}
                      </td>
                      <td className="px-4 py-3">{row.warehouse_name || '-'}</td>
                      <td className="px-4 py-3 text-center">{row.total_items}</td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          row.total_gap_value < 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {formatRp(row.total_gap_value)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleViewDetail(row.id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                          title="Lihat Detail"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Sumber Dokumen Stok Opname
              </label>
              <select
                value={sourceOpnameId}
                onChange={(e) => handleSelectOpname(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-indigo-300 rounded-lg bg-indigo-50/30 font-medium"
              >
                <option value="">-- Pilih Stok Opname (Ada GAP) --</option>
                {pendingOpnames.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.opname_number} ({op.total_gap_items} item GAP)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tanggal Adjustment</label>
              <IndonesianDateInput value={adjustmentDate} onChange={setAdjustmentDate} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Gudang</label>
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
              <label className="block text-xs font-semibold text-slate-600 mb-1">Alasan Adjustment</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700">
                Daftar Item Selisih (GAP) yang Akan Di-Adjust ({items.length} item)
              </h3>
              <span className="text-sm font-bold text-slate-800">
                Total Nilai GAP:{' '}
                <span className={totalGapValue < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                  {formatRp(totalGapValue)}
                </span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Kode</th>
                    <th className="px-4 py-3">Nama Obat / Produk</th>
                    <th className="px-4 py-3 text-center">Satuan</th>
                    <th className="px-4 py-3 text-right">Stok Sistem</th>
                    <th className="px-4 py-3 text-right">Stok Fisik (Target)</th>
                    <th className="px-4 py-3 text-right">Qty Adjustment</th>
                    <th className="px-4 py-3 text-right">Nilai Adjustment</th>
                    <th className="px-4 py-3">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                        Pilih dokumen <strong>Stok Opname</strong> di atas untuk menarik daftar item yang memiliki selisih (GAP).
                      </td>
                    </tr>
                  ) : (
                    items.map((it) => {
                      const gap = Number(it.physical_qty) - Number(it.system_qty);
                      const gapVal = gap * Number(it.unit_cost || 0);
                      return (
                        <tr key={it.product_id} className="hover:bg-slate-50">
                          <td className="px-4 py-2.5 font-mono text-xs">{it.code}</td>
                          <td className="px-4 py-2.5 font-medium">{it.name}</td>
                          <td className="px-4 py-2.5 text-center">{it.unit}</td>
                          <td className="px-4 py-2.5 text-right">{it.system_qty}</td>
                          <td className="px-4 py-2.5 text-right font-bold text-indigo-700">
                            {it.physical_qty}
                          </td>
                          <td
                            className={`px-4 py-2.5 text-right font-bold ${
                              gap < 0 ? 'text-rose-600' : 'text-emerald-600'
                            }`}
                          >
                            {gap > 0 ? `+${gap}` : gap}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold">{formatRp(gapVal)}</td>
                          <td className="px-4 py-2.5 text-xs text-slate-500">{it.notes || '-'}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                disabled={posting || items.length === 0}
                onClick={handlePostAdjustment}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {posting ? 'Memproses...' : 'Posting Adjustment & Update Stok Sistem'}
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
              <h2 className="text-lg font-bold text-slate-800">{detailData.adjustment_number}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Tanggal: {formatDateID(detailData.adjustment_date)} &bull; Ref. Opname:{' '}
                {detailData.opname_number || 'Manual'} &bull; Gudang: {detailData.warehouse_name}
              </p>
            </div>
            <button
              onClick={() => handlePrintAdjustment(detailData)}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Cetak Berita Acara (A4)
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Nama Obat / Produk</th>
                  <th className="px-4 py-3 text-center">Satuan</th>
                  <th className="px-4 py-3 text-right">Stok Sebelum</th>
                  <th className="px-4 py-3 text-right">Stok Sesudah</th>
                  <th className="px-4 py-3 text-right">Qty Adjustment</th>
                  <th className="px-4 py-3 text-right">Nilai Adjustment</th>
                  <th className="px-4 py-3">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(detailData.items || []).map((it) => (
                  <tr key={it.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{it.product_code}</td>
                    <td className="px-4 py-2.5 font-medium">{it.product_name}</td>
                    <td className="px-4 py-2.5 text-center">{it.unit || 'Pcs'}</td>
                    <td className="px-4 py-2.5 text-right">{it.system_qty}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{it.physical_qty}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold ${
                        it.adjustment_qty < 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {it.adjustment_qty > 0 ? `+${it.adjustment_qty}` : it.adjustment_qty}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatRp(it.adjustment_value)}
                    </td>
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
