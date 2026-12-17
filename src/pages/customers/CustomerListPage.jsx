import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  Crown,
  ShoppingBag,
  TrendingUp,
  Mail,
  Phone,
} from 'lucide-react';
import { customerService } from '../../services/customerService';
import api from '../../services/api';
import {
  openWhatsApp,
  buildMemberVerifiedMessage,
  buildMemberRejectedMessage,
} from '../../utils/whatsapp';
import DraggableModal from '../../components/ui/DraggableModal';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const SEGMENTS = ['VIP', 'Reguler', 'Baru'];

const segmentBadgeStyles = {
  VIP: 'bg-purple-50 text-purple-700 ring-purple-600/20',
  Reguler: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Baru: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  city: '',
  segment: 'Baru',
};

export default function CustomerListPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    customerService
      .getAll()
      .then(setCustomers)
      .catch(() => toast.error('Gagal memuat data pelanggan dari MySQL'));
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchSegment = segmentFilter === 'Semua' || c.segment === segmentFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q);
      return matchSegment && matchSearch;
    });
  }, [customers, search, segmentFilter]);

  const summary = useMemo(() => {
    const vipCount = customers.filter((c) => c.segment === 'VIP').length;
    const totalOrders = customers.reduce((sum, c) => sum + c.totalOrders, 0);
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const avgSpent = customers.length > 0 ? Math.round(totalSpent / customers.length) : 0;
    return {
      total: customers.length,
      vipCount,
      totalOrders,
      avgSpent,
    };
  }, [customers]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (customer) => {
    setEditingCustomer(customer);
    setFormData({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      city: customer.city,
      segment: customer.segment,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Nama dan email pelanggan wajib diisi');
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim() || '-',
      city: formData.city.trim() || '-',
      segment: formData.segment,
    };

    try {
      if (editingCustomer) {
        const updated = await customerService.update(editingCustomer.id, payload);
        setCustomers((prev) => prev.map((c) => (c.id === editingCustomer.id ? updated : c)));
        toast.success(`Data pelanggan "${updated.name}" diperbarui di MySQL`);
      } else {
        const nextCode = `CST-${String(customers.length + 1).padStart(3, '0')}`;
        const created = await customerService.create({ ...payload, code: nextCode });
        setCustomers((prev) => [created, ...prev]);
        toast.success(`Pelanggan "${created.name}" berhasil disimpan ke MySQL`);
      }

      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingCustomer(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan pelanggan ke MySQL');
    }
  };

  const handleVerifyMember = async (customer, nextStatus) => {
    try {
      await api.put(`/customers/${customer.id}/verify`, { status: nextStatus });
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, verification_status: nextStatus } : c))
      );
      if (nextStatus === 'Verified') {
        toast.success(`Member "${customer.name}" terverifikasi! Membuka WhatsApp...`);
        openWhatsApp(customer.phone, buildMemberVerifiedMessage(customer));
      } else {
        toast.success(`Pendaftaran "${customer.name}" ditolak.`);
        openWhatsApp(customer.phone, buildMemberRejectedMessage(customer));
      }
    } catch {
      toast.error('Gagal memperbarui status verifikasi member');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await customerService.remove(deleteTarget.id);
      setCustomers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      toast.success(`Pelanggan "${deleteTarget.name}" telah dihapus dari MySQL`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus pelanggan dari MySQL');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Penjualan &rsaquo; Setup
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Manajemen Pelanggan</h2>
          <p className="text-sm text-slate-500">
            Kelola database pelanggan, segmen loyalitas, dan riwayat belanja.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Pelanggan
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Pelanggan</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Pelanggan VIP</span>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600">
              <Crown className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-purple-700">{summary.vipCount}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Pesanan</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalOrders}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Rata-rata Belanja</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.avgSpent)}
          </p>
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
            placeholder="Cari nama, email, telepon, atau kota..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {['Semua', ...SEGMENTS].map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                segmentFilter === seg
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {seg}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Pelanggan</th>
                <th className="px-5 py-3.5 font-medium">Kontak</th>
                <th className="px-5 py-3.5 font-medium">Kota</th>
                <th className="px-5 py-3.5 text-center font-medium">Status Verifikasi</th>
                <th className="px-5 py-3.5 text-center font-medium">Segmen</th>
                <th className="px-5 py-3.5 text-center font-medium">Pesanan</th>
                <th className="px-5 py-3.5 text-right font-medium">Total Belanja</th>
                <th className="px-5 py-3.5 font-medium">Terakhir Belanja</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="font-semibold text-slate-900">{customer.name}</div>
                    <div className="text-xs text-slate-400">
                      {customer.member_code || customer.code || customer.id}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      {customer.email}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      {customer.phone}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">{customer.city}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    {customer.verification_status === 'Pending' ? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                        Menunggu Verifikasi
                      </span>
                    ) : customer.verification_status === 'Rejected' ? (
                      <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                        Ditolak
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        Terverifikasi
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                        segmentBadgeStyles[customer.segment]
                      )}
                    >
                      {customer.segment}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-medium text-slate-700">
                    {customer.totalOrders}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                    {formatCurrency(customer.totalSpent)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-slate-500">
                    {customer.lastOrder ? formatDate(customer.lastOrder) : 'Belum ada'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {customer.verification_status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleVerifyMember(customer, 'Verified')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            title="Verifikasi Member"
                          >
                            Verifikasi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleVerifyMember(customer, 'Rejected')}
                            className="rounded-lg border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                            title="Tolak Member"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(customer)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                        title="Edit Pelanggan"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(customer)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus Pelanggan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada pelanggan yang sesuai dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <DraggableModal
          title={editingCustomer ? 'Edit Pelanggan' : 'Tambah Pelanggan Baru'}
          subtitle="Tahan & geser header untuk memindahkan jendela"
          variant="rose"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Contoh: Ahmad Fauzi"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="ahmad@email.com"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  No. Telepon
                </label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Kota</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Jakarta"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Segmen</label>
              <select
                value={formData.segment}
                onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
              >
                {SEGMENTS.map((seg) => (
                  <option key={seg} value={seg}>
                    {seg}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {editingCustomer ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Pelanggan?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus data pelanggan{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span>?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
