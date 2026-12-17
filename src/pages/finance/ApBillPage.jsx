import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { Plus, Search, Wallet, Clock, CheckCircle2, CreditCard, X } from 'lucide-react';
import api from '../../services/api';
import { purchaseOrderService } from '../../services/purchaseOrderService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const statusBadgeStyles = {
  'Belum Lunas': 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Sebagian: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Lunas: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

export default function ApBillPage() {
  const [bills, setBills] = useState([]);
  const [pos, setPos] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Transfer Bank');

  const [formData, setFormData] = useState({
    po_id: '',
    supplier_id: '',
    bill_date: new Date().toISOString().slice(0, 10),
    due_date: '',
    total_amount: '',
    notes: '',
  });

  const loadData = () => {
    Promise.all([api.get('/ap-bills'), purchaseOrderService.getAll()])
      .then(([billRes, poData]) => {
        setBills(billRes.data);
        setPos(poData.filter((p) => p.status !== 'Cancel'));
      })
      .catch(() => toast.error('Gagal memuat data Tagihan (AP) dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    const firstPo = pos[0];
    const due = new Date();
    due.setDate(due.getDate() + 30);
    setFormData({
      po_id: firstPo ? String(firstPo.id) : '',
      supplier_id: firstPo ? String(firstPo.supplier_id) : '',
      bill_date: new Date().toISOString().slice(0, 10),
      due_date: due.toISOString().slice(0, 10),
      total_amount: firstPo ? String(firstPo.total) : '',
      notes: firstPo ? `Tagihan untuk ${firstPo.po_number}` : '',
    });
    setIsCreateOpen(true);
  };

  const handleSelectPo = (poId) => {
    const po = pos.find((p) => String(p.id) === String(poId));
    setFormData((prev) => ({
      ...prev,
      po_id: poId,
      supplier_id: po ? String(po.supplier_id) : '',
      total_amount: po ? String(po.total) : '',
      notes: po ? `Tagihan untuk ${po.po_number}` : '',
    }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.po_id || !formData.due_date || !formData.total_amount) {
      toast.error('PO, tanggal jatuh tempo, dan nominal tagihan wajib diisi');
      return;
    }
    try {
      const { data } = await api.post('/ap-bills', formData);
      toast.success(`Tagihan ${data.bill_number} berhasil dicatat!`);
      setIsCreateOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mencatat tagihan AP');
    }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    const amount = Number(payAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Nominal pembayaran harus lebih dari 0');
      return;
    }
    try {
      await api.patch(`/ap-bills/${payTarget.id}/pay`, {
        amount,
        payment_method: payMethod,
      });
      toast.success(`Pembayaran untuk ${payTarget.bill_number} berhasil dicatat!`);
      setPayTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mencatat pembayaran');
    }
  };

  const summary = useMemo(() => {
    const totalBills = bills.reduce((sum, b) => sum + b.total_amount, 0);
    const totalPaid = bills.reduce((sum, b) => sum + b.paid_amount, 0);
    const totalUnpaid = bills.reduce((sum, b) => sum + b.remaining_amount, 0);
    const lunasCount = bills.filter((b) => b.status === 'Lunas').length;
    return { totalBills, totalPaid, totalUnpaid, lunasCount };
  }, [bills]);

  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const matchStatus = statusFilter === 'Semua' || b.status === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        b.bill_number.toLowerCase().includes(q) ||
        b.po_number.toLowerCase().includes(q) ||
        b.supplier_name.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [bills, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Keuangan &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Tagihan Supplier (AP)</h2>
          <p className="text-sm text-slate-500">
            Kelola tagihan/hutang pembelian ke supplier dari Purchase Order beserta pelunasannya.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={pos.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Catat Tagihan (AP)
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Tagihan (AP)</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalBills)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sisa Hutang</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatCurrency(summary.totalUnpaid)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Sudah Dibayar</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CreditCard className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {formatCurrency(summary.totalPaid)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tagihan Lunas</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.lunasCount}</p>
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
            placeholder="Cari nomor tagihan AP, nomor PO, atau supplier..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['Semua', 'Belum Lunas', 'Sebagian', 'Lunas'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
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

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. Tagihan</th>
                <th className="px-5 py-3.5 font-medium">Ref. PO</th>
                <th className="px-5 py-3.5 font-medium">Supplier &amp; Rekening</th>
                <th className="px-5 py-3.5 font-medium">Jatuh Tempo</th>
                <th className="px-5 py-3.5 text-right font-medium">Total</th>
                <th className="px-5 py-3.5 text-right font-medium">Sisa Hutang</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                    {bill.bill_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600">
                    {bill.po_number}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{bill.supplier_name}</div>
                    <div className="text-[11px] text-slate-500">
                      {bill.supplier_bank || 'Rekening belum diisi'}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                    {formatDate(bill.due_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-slate-900">
                    {formatCurrency(bill.total_amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-rose-600">
                    {formatCurrency(bill.remaining_amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        statusBadgeStyles[bill.status]
                      )}
                    >
                      {bill.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    {bill.status !== 'Lunas' && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayTarget(bill);
                          setPayAmount(String(bill.remaining_amount));
                          setPayMethod('Transfer Bank');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                        Bayar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {filteredBills.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada tagihan supplier (AP). Klik &quot;Catat Tagihan (AP)&quot; untuk
                    membuat tagihan dari PO.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create AP Bill Modal */}
      {isCreateOpen && (
        <DraggableModal
          title="Catat Tagihan Supplier (AP)"
          subtitle="Tahan & geser header untuk memindahkan jendela"
          variant="rose"
          maxWidth="max-w-md"
          onClose={() => setIsCreateOpen(false)}
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Referensi Purchase Order (PO)
              </label>
              <select
                required
                value={formData.po_id}
                onChange={(e) => handleSelectPo(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">-- Pilih PO --</option>
                {pos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.po_number} - {p.supplier_name} ({formatCurrency(p.total)})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tgl Tagihan
                </label>
                <IndonesianDateInput
                  required
                  value={formData.bill_date}
                  onChange={(val) => setFormData({ ...formData, bill_date: val })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Jatuh Tempo
                </label>
                <IndonesianDateInput
                  required
                  value={formData.due_date}
                  onChange={(val) => setFormData({ ...formData, due_date: val })}
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nominal Tagihan (Rp)
              </label>
              <input
                type="number"
                min="1"
                required
                value={formData.total_amount}
                onChange={(e) => setFormData({ ...formData, total_amount: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Catatan</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Simpan Tagihan
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Pay Bill Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Bayar Tagihan Supplier</h3>
                <p className="font-mono text-xs text-brand-600">{payTarget.bill_number}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handlePaySubmit} className="mt-4 space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <p>
                  Supplier: <strong className="text-slate-900">{payTarget.supplier_name}</strong>
                </p>
                <p className="mt-0.5">Rekening: {payTarget.supplier_bank || '-'}</p>
                <p className="mt-1">
                  Sisa Hutang:{' '}
                  <strong className="text-rose-600">
                    {formatCurrency(payTarget.remaining_amount)}
                  </strong>
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nominal Bayar (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  max={payTarget.remaining_amount}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Metode Pembayaran
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Giro / Cek">Giro / Cek</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Konfirmasi Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
