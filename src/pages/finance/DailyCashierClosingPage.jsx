import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Lock,
  Printer,
  Wallet,
  CreditCard,
  Receipt,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import api from '../../services/api';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

function printZReport(row) {
  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Z-Report ${row.closing_number}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; font-family: Arial, Helvetica, sans-serif; color: #111; }
    body { margin: 0; font-size: 11px; }
    h2 { text-align: center; margin: 0 0 4px; font-size: 15px; }
    .sub { text-align: center; color: #555; font-size: 10px; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { border: 1px solid #333; padding: 6px 8px; }
    th { background: #f1f5f9; text-align: left; }
    .right { text-align: right; font-variant-numeric: tabular-nums; }
    .bold { font-weight: 700; }
    .sigs { display: flex; justify-content: space-between; margin-top: 36px; text-align: center; }
    .sig { width: 40%; }
    .space { height: 55px; }
  </style>
</head>
<body>
  <h2>BERITA ACARA TUTUP KASIR HARIAN (Z-REPORT)</h2>
  <div class="sub">PT. NISA FARMA GROUP &bull; ${row.org_name || 'Apotek Pusat'}</div>
  <table>
    <tr><th style="width: 180px;">No. Z-Report</th><td>${row.closing_number}</td></tr>
    <tr><th>Tanggal</th><td>${formatDate(row.closing_date, 'dd-MM-yyyy')}</td></tr>
    <tr><th>Shift / Kasir</th><td>${row.shift_name} &bull; ${row.cashier_name}</td></tr>
    <tr><th>Jumlah Transaksi</th><td>${row.transaction_count} transaksi</td></tr>
  </table>
  <table>
    <tr><th>Komponen Rekonsiliasi</th><th class="right">Nominal (Rp)</th></tr>
    <tr><td>Modal Awal Laci</td><td class="right">${Number(row.opening_cash).toLocaleString('id-ID')}</td></tr>
    <tr><td>Penjualan Tunai (Sistem)</td><td class="right">${Number(row.system_cash_sales).toLocaleString('id-ID')}</td></tr>
    <tr><td>Penjualan Non-Tunai (QRIS / Transfer / EDC)</td><td class="right">${Number(row.system_non_cash_sales).toLocaleString('id-ID')}</td></tr>
    <tr class="bold"><td>Total Omzet Hari Ini</td><td class="right">${Number(row.system_total_sales).toLocaleString('id-ID')}</td></tr>
    <tr class="bold"><td>Kas Seharusnya di Laci (Modal + Tunai)</td><td class="right">${Number(row.expected_cash).toLocaleString('id-ID')}</td></tr>
    <tr class="bold"><td>Uang Fisik di Laci (Hasil Hitung)</td><td class="right">${Number(row.actual_cash).toLocaleString('id-ID')}</td></tr>
    <tr class="bold"><td>Selisih Kas (Fisik - Seharusnya)</td><td class="right">${Number(row.variance).toLocaleString('id-ID')}</td></tr>
  </table>
  ${row.notes ? `<p style="margin-top:10px;"><strong>Catatan:</strong> ${row.notes}</p>` : ''}
  <div class="sigs">
    <div class="sig"><div>Diserahkan Oleh (Kasir),</div><div class="space"></div><div class="bold">${row.cashier_name}</div></div>
    <div class="sig"><div>Diterima / Diperiksa Oleh (APJ / Finance),</div><div class="space"></div><div class="bold">_______________________</div></div>
  </div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
  const win = window.open('', '_blank', 'width=800,height=700');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
}

export default function DailyCashierClosingPage() {
  const { currentUser } = useAuth();
  const [closingDate, setClosingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [shiftName, setShiftName] = useState('Full Day');
  const [cashierName, setCashierName] = useState(currentUser?.name || 'Kasir');
  const [openingCash, setOpeningCash] = useState('500000');
  const [actualCash, setActualCash] = useState('');
  const [notes, setNotes] = useState('');
  const [preview, setPreview] = useState({
    transaction_count: 0,
    system_cash_sales: 0,
    system_non_cash_sales: 0,
    system_total_sales: 0,
  });
  const [closings, setClosings] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadHistory = () => {
    api
      .get('/finance/daily-closings')
      .then(({ data }) => setClosings(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (!closingDate) return;
    api
      .get('/finance/daily-closings/preview', { params: { date: closingDate } })
      .then(({ data }) => setPreview(data))
      .catch(() => {});
  }, [closingDate]);

  const expectedCash = (Number(openingCash) || 0) + (Number(preview.system_cash_sales) || 0);
  const actualNum = actualCash === '' ? null : Number(actualCash) || 0;
  const variance = actualNum !== null ? actualNum - expectedCash : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (actualCash === '') {
      toast.error('Masukkan jumlah uang fisik di laci hasil penghitungan');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/finance/daily-closings', {
        closing_date: closingDate,
        org_id: currentUser?.org_id || null,
        shift_name: shiftName,
        cashier_name: cashierName,
        opening_cash: Number(openingCash) || 0,
        system_cash_sales: preview.system_cash_sales,
        system_non_cash_sales: preview.system_non_cash_sales,
        transaction_count: preview.transaction_count,
        actual_cash: Number(actualCash) || 0,
        notes,
      });
      toast.success(`Tutup Kasir ${data.closing_number} berhasil disimpan!`);
      setActualCash('');
      setNotes('');
      loadHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan tutup kasir harian');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Keuangan &rsaquo; Proses
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">
          Tutup Kasir Harian (Z-Report)
        </h2>
        <p className="text-sm text-slate-500">
          Rekonsiliasi uang fisik di laci kasir dengan data penjualan sistem sebelum apotek tutup.
        </p>
      </div>

      {/* Live Preview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Transaksi</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Receipt className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{preview.transaction_count}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Penjualan Tunai</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-700">
            {formatCurrency(preview.system_cash_sales)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Non-Tunai (QRIS/Bank)</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-sky-700">
            {formatCurrency(preview.system_non_cash_sales)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Omzet Hari Ini</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(preview.system_total_sales)}
          </p>
        </div>
      </div>

      {/* Form Tutup Kasir */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
      >
        <h3 className="text-sm font-bold text-slate-900">Form Rekonsiliasi &amp; Tutup Kasir</h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal Tutup Kasir
            </label>
            <IndonesianDateInput required value={closingDate} onChange={setClosingDate} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Shift</label>
            <select
              value={shiftName}
              onChange={(e) => setShiftName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="Full Day">Full Day (Seharian)</option>
              <option value="Shift Pagi">Shift Pagi</option>
              <option value="Shift Sore">Shift Sore</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Nama Kasir</label>
            <input
              type="text"
              required
              value={cashierName}
              onChange={(e) => setCashierName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Modal Awal Laci (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kas Seharusnya (Modal + Tunai)
            </label>
            <input
              type="text"
              disabled
              value={formatCurrency(expectedCash)}
              className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 font-mono text-sm font-bold text-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Uang Fisik di Laci (Hasil Hitung) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={actualCash}
              onChange={(e) => setActualCash(e.target.value)}
              placeholder="Masukkan total uang fisik..."
              className="w-full rounded-lg border border-emerald-400 bg-emerald-50/40 px-3 py-2 font-mono text-sm font-bold text-slate-900 outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {variance !== null && (
          <div
            className={cn(
              'flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-bold',
              variance === 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : variance > 0
                  ? 'border-sky-200 bg-sky-50 text-sky-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
            )}
          >
            <span className="flex items-center gap-2">
              {variance === 0 ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              {variance === 0
                ? 'Kas Cocok (Seimbang)'
                : variance > 0
                  ? 'Selisih Lebih (Over)'
                  : 'Selisih Kurang (Short)'}
            </span>
            <span className="font-mono">
              {variance > 0 ? '+' : ''}
              {formatCurrency(variance)}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan Setoran (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="cth: Setor tunai ke brankas / rekening BCA"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Proses Tutup Kasir'}
          </button>
        </div>
      </form>

      {/* History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-900">Riwayat Tutup Kasir Harian (Z-Report)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">No. Z-Report</th>
                <th className="px-4 py-3 font-medium">Tanggal &amp; Shift</th>
                <th className="px-4 py-3 font-medium">Kasir</th>
                <th className="px-4 py-3 text-right font-medium">Omzet Sistem</th>
                <th className="px-4 py-3 text-right font-medium">Kas Fisik</th>
                <th className="px-4 py-3 text-right font-medium">Selisih</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {closings.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-brand-700">
                    {row.closing_number}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs">
                    <div className="font-semibold text-slate-800">
                      {formatDate(row.closing_date)}
                    </div>
                    <div className="text-slate-400">{row.shift_name}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-800">
                    {row.cashier_name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-semibold text-slate-900">
                    {formatCurrency(row.system_total_sales)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono font-bold text-emerald-700">
                    {formatCurrency(row.actual_cash)}
                  </td>
                  <td
                    className={cn(
                      'whitespace-nowrap px-4 py-3 text-right font-mono font-bold',
                      row.variance === 0
                        ? 'text-emerald-600'
                        : row.variance > 0
                          ? 'text-sky-600'
                          : 'text-rose-600'
                    )}
                  >
                    {row.variance > 0 ? '+' : ''}
                    {formatCurrency(row.variance)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => printZReport(row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Cetak Z-Report
                    </button>
                  </td>
                </tr>
              ))}
              {closings.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada riwayat tutup kasir harian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
