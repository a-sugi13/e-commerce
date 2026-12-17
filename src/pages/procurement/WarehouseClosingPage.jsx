import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Lock, Unlock, CalendarCheck2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { warehouseService } from '../../services/branchWarehouseService';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

export default function WarehouseClosingPage() {
  const { currentUser } = useAuth();
  const [warehouses, setWarehouses] = useState([]);
  const [closings, setClosings] = useState([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [period, setPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const canReopen = currentUser?.role === 'Admin' || currentUser?.role === 'Owner';

  const loadData = () => {
    Promise.all([warehouseService.getAll(), api.get('/warehouse-closings')])
      .then(([whData, closeRes]) => {
        setWarehouses(whData);
        if (!warehouseId && whData.length > 0) setWarehouseId(String(whData[0].id));
        setClosings(Array.isArray(closeRes.data) ? closeRes.data : []);
      })
      .catch(() => toast.error('Gagal memuat data Tutup Buku Gudang'));
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClosePeriod = async (e) => {
    e.preventDefault();
    if (!warehouseId || !period) {
      toast.error('Pilih gudang dan periode terlebih dahulu');
      return;
    }
    setProcessing(true);
    try {
      const { data } = await api.post('/warehouse-closings/close', {
        warehouse_id: Number(warehouseId),
        period,
        closed_by: currentUser?.name || 'Admin',
        notes,
      });
      toast.success(
        `Tutup Buku Periode ${data.period} berhasil! (${data.total_items} item dikunci)`
      );
      setNotes('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses tutup buku gudang');
    } finally {
      setProcessing(false);
    }
  };

  const handleReopen = async (row) => {
    try {
      await api.post(`/warehouse-closings/${row.id}/reopen`);
      toast.success(`Periode ${row.period} (${row.warehouse_name}) dibuka kembali.`);
      loadData();
    } catch {
      toast.error('Gagal membuka kembali periode');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Gudang &rsaquo; Tutup Buku
        </p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
          <CalendarCheck2 className="h-6 w-6 text-brand-600" />
          Tutup Buku Gudang Per Periode
        </h2>
        <p className="text-sm text-slate-500">
          Kunci transaksi gudang dan simpan snapshot saldo akhir bulanan sebagai dasar Saldo Awal
          periode berikutnya dan Laporan Laba Rugi.
        </p>
      </div>

      {/* Info Banner */}
      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Efek Proses Tutup Buku:</strong> Setelah periode ditutup (<code>CLOSED</code>),
            transaksi Penerimaan Barang pada gudang &amp; bulan tersebut akan otomatis terkunci agar
            nilai persediaan dan HPP tidak berubah. Hanya <strong>Admin / Owner</strong> yang dapat
            membuka kembali (<em>Reopen</em>) jika diperlukan revisi.
          </div>
        </div>
      </div>

      {/* Form Tutup Buku */}
      <form
        onSubmit={handleClosePeriod}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
      >
        <h3 className="mb-4 text-sm font-bold text-slate-900">Proses Tutup Buku Baru</h3>
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Pilih Gudang</label>
            <select
              required
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="">-- Pilih Gudang --</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} - {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Periode (Bulan)
            </label>
            <input
              type="month"
              required
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="cth: Sudah stock opname akhir bulan"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={processing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {processing ? 'Memproses...' : 'Proses Tutup Buku'}
            </button>
          </div>
        </div>
      </form>

      {/* History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-900">Riwayat Tutup Buku Gudang</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Periode</th>
                <th className="px-5 py-3 font-medium">Gudang</th>
                <th className="px-5 py-3 text-center font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Total Item</th>
                <th className="px-5 py-3 text-right font-medium">Total Kuantitas</th>
                <th className="px-5 py-3 text-right font-medium">Nilai Persediaan Akhir</th>
                <th className="px-5 py-3 font-medium">Ditutup Oleh</th>
                <th className="px-5 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {closings.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {row.period}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {row.warehouse_code} — {row.warehouse_name}
                    {row.notes && (
                      <div className="text-[11px] font-normal text-slate-400">{row.notes}</div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold',
                        row.status === 'CLOSED'
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                          : 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20'
                      )}
                    >
                      {row.status === 'CLOSED' ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Tutup Buku (Terkunci)
                        </>
                      ) : (
                        'Dibuka Kembali'
                      )}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono">
                    {row.total_items.toLocaleString('id-ID')}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono">
                    {row.total_qty.toLocaleString('id-ID')}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono font-bold text-emerald-700">
                    {formatCurrency(row.total_value)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                    <div className="font-semibold text-slate-700">{row.closed_by}</div>
                    <div>{row.closed_at ? formatDate(row.closed_at, 'dd MMM yyyy HH:mm') : '-'}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    {row.status === 'CLOSED' && canReopen && (
                      <button
                        type="button"
                        onClick={() => handleReopen(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        Buka Kembali
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {closings.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada periode gudang yang ditutup. Pilih gudang &amp; periode di atas untuk
                    memproses tutup buku.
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
