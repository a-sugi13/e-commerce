import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import { Banknote, Search, Eye, Printer, Clock, CheckCircle2, ArrowRight, X } from 'lucide-react';
import api from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';

export default function ApCashierPage() {
  const [payments, setPayments] = useState([]);
  const [openBills, setOpenBills] = useState([]);
  const [search, setSearch] = useState('');
  const [payBill, setPayBill] = useState(null);
  const [selectedVoucher, setSelectedVoucher] = useState(null);

  const [formData, setFormData] = useState({
    payment_date: new Date().toISOString().slice(0, 10),
    amount: '',
    payment_method: 'Transfer Bank',
    reference_no: '',
    paid_by: 'Kasir Keuangan',
    notes: '',
  });

  const loadData = () => {
    Promise.all([api.get('/ap-payments'), api.get('/ap-bills')])
      .then(([payRes, billRes]) => {
        setPayments(payRes.data);
        setOpenBills(billRes.data.filter((b) => b.status !== 'Lunas'));
      })
      .catch(() => toast.error('Gagal memuat data Kasir Pembayaran (AP) dari MySQL'));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openPayModal = (bill) => {
    setPayBill(bill);
    setFormData({
      payment_date: new Date().toISOString().slice(0, 10),
      amount: String(bill.remaining_amount),
      payment_method: 'Transfer Bank',
      reference_no: '',
      paid_by: 'Kasir Keuangan',
      notes: `Pembayaran ${bill.bill_number} (${bill.supplier_name})`,
    });
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    const amount = Number(formData.amount);
    if (Number.isNaN(amount) || amount <= 0) {
      toast.error('Nominal pembayaran harus lebih dari 0');
      return;
    }
    if (amount > payBill.remaining_amount) {
      toast.error(
        `Nominal bayar tidak boleh melebihi sisa tagihan (${formatCurrency(payBill.remaining_amount)})`
      );
      return;
    }

    try {
      const { data } = await api.post('/ap-payments', {
        bill_id: payBill.id,
        ...formData,
        amount,
      });
      toast.success(
        `Payment Voucher ${data.voucher_number} berhasil diterbitkan (Status Tagihan: ${data.bill_status})!`
      );
      setPayBill(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal memproses pembayaran tagihan');
    }
  };

  const summary = useMemo(() => {
    const totalRemaining = openBills.reduce((sum, b) => sum + Number(b.remaining_amount || 0), 0);
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      openCount: openBills.length,
      totalRemaining,
      totalPaid,
    };
  }, [openBills, payments]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.voucher_number.toLowerCase().includes(q) ||
        p.bill_number.toLowerCase().includes(q) ||
        p.po_number.toLowerCase().includes(q) ||
        p.supplier_name.toLowerCase().includes(q)
    );
  }, [payments, search]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Keuangan &rsaquo; Kasir Pembayaran
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Kasir Pembayaran Tagihan (AP)</h2>
        <p className="text-sm text-slate-500">
          Proses pelunasan tagihan supplier, catat bukti transfer, dan terbitkan Payment Voucher.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tagihan Siap Dibayar</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.openCount}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Sisa Hutang AP</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">
            {formatCurrency(summary.totalRemaining)}
          </p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Sudah Dibayarkan</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {formatCurrency(summary.totalPaid)}
          </p>
        </div>
      </div>

      {/* Outstanding Bills Ready to Pay */}
      {openBills.length > 0 && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-card">
          <h3 className="text-sm font-bold text-emerald-900">
            Daftar Tagihan Outstanding (Menunggu Pembayaran Kasir)
          </h3>
          <p className="mb-3 text-xs text-emerald-700">
            Klik &quot;Proses Bayar&quot; untuk melakukan pembayaran penuh atau cicilan ke rekening
            supplier.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {openBills.map((bill) => (
              <div
                key={bill.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-700">
                      {bill.bill_number}
                    </span>
                    <span className="text-[11px] text-slate-400">({bill.po_number})</span>
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-900">
                    {bill.supplier_name}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    Rek: {bill.supplier_bank || 'Belum diisi'} &bull; Sisa:{' '}
                    <strong className="text-rose-600">
                      {formatCurrency(bill.remaining_amount)}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openPayModal(bill)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  Proses Bayar
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="rounded-xl border border-surface-border bg-surface p-4 shadow-card">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nomor voucher PV, nomor tagihan AP, nomor PO, atau supplier..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      {/* Payment Vouchers Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">No. Voucher</th>
                <th className="px-5 py-3.5 font-medium">Ref. Tagihan / PO</th>
                <th className="px-5 py-3.5 font-medium">Supplier</th>
                <th className="px-5 py-3.5 font-medium">Tanggal Bayar</th>
                <th className="px-5 py-3.5 font-medium">Metode &amp; Ref</th>
                <th className="px-5 py-3.5 text-right font-medium">Nominal Dibayar</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredPayments.map((pay) => (
                <tr key={pay.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-emerald-700">
                    {pay.voucher_number}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-600">
                    <div>{pay.bill_number}</div>
                    <div className="text-[11px] text-slate-400">{pay.po_number}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                    {pay.supplier_name}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {formatDate(pay.payment_date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    <div className="font-medium text-slate-800">{pay.payment_method}</div>
                    <div className="text-[11px] text-slate-400">{pay.reference_no || '-'}</div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-emerald-700">
                    {formatCurrency(pay.amount)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedVoucher(pay)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Voucher
                    </button>
                  </td>
                </tr>
              ))}
              {filteredPayments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada transaksi pembayaran tagihan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Process Payment Modal */}
      {payBill && (
        <DraggableModal
          title="Kasir Pembayaran AP"
          subtitle={`${payBill.bill_number} • ${payBill.po_number}`}
          variant="emerald"
          maxWidth="max-w-md"
          onClose={() => setPayBill(null)}
        >
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <p>
                Supplier: <strong className="text-slate-900">{payBill.supplier_name}</strong>
              </p>
              <p className="mt-0.5">Rekening Tujuan: {payBill.supplier_bank || '-'}</p>
              <p className="mt-1">
                Sisa Tagihan:{' '}
                <strong className="text-rose-600">
                  {formatCurrency(payBill.remaining_amount)}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Tanggal Bayar
                </label>
                <IndonesianDateInput
                  required
                  value={formData.payment_date}
                  onChange={(val) => setFormData({ ...formData, payment_date: val })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nominal Bayar (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  max={payBill.remaining_amount}
                  required
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Metode</label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="Transfer Bank">Transfer Bank</option>
                  <option value="Tunai">Tunai</option>
                  <option value="Giro / Cek">Giro / Cek</option>
                  <option value="QRIS">QRIS</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  No. Ref / Bukti Transfer
                </label>
                <input
                  type="text"
                  value={formData.reference_no}
                  onChange={(e) => setFormData({ ...formData, reference_no: e.target.value })}
                  placeholder="TRF-20261212-01"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kasir / PIC Pembayaran
              </label>
              <input
                type="text"
                required
                value={formData.paid_by}
                onChange={(e) => setFormData({ ...formData, paid_by: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPayBill(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Terbitkan Payment Voucher
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Payment Voucher Modal */}
      {selectedVoucher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Payment Voucher</h3>
                <p className="font-mono text-xs font-bold text-emerald-700">
                  {selectedVoucher.voucher_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Ref. Tagihan / PO</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedVoucher.bill_number} / {selectedVoucher.po_number}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dibayarkan Kepada</span>
                <span className="font-semibold text-slate-900">
                  {selectedVoucher.supplier_name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal Bayar</span>
                <span className="text-slate-800">{formatDate(selectedVoucher.payment_date)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode / Ref</span>
                <span className="text-slate-800">
                  {selectedVoucher.payment_method} ({selectedVoucher.reference_no || '-'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kasir / PIC</span>
                <span className="text-slate-800">{selectedVoucher.paid_by}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-slate-200 pt-3 text-base font-bold">
                <span>Nominal Dibayarkan</span>
                <span className="text-emerald-700">{formatCurrency(selectedVoucher.amount)}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak Voucher
              </button>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
