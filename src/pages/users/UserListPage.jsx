import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  UserCog,
  UserPlus,
  Users,
  ShieldCheck,
  Pencil,
  KeyRound,
  Trash2,
  Lock,
  UserCheck,
  X,
} from 'lucide-react';
import { userService } from '../../services/userService';
import { organizationService } from '../../services/organizationService';
import DraggableModal from '../../components/ui/DraggableModal';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';
import { ROLE_LIST, getRoleMeta } from '../../config/rbac';

const ROLES = ROLE_LIST.map((r) => r.key);
const STATUSES = ['Aktif', 'Nonaktif'];

const SOLID_ROLE_STYLES = {
  Admin: 'bg-slate-900 text-white',
  Owner: 'bg-amber-500 text-slate-950',
  Apoteker: 'bg-emerald-600 text-white',
  Purchasing: 'bg-blue-600 text-white',
  Gudang: 'bg-cyan-500 text-slate-950',
  Finance: 'bg-rose-600 text-white',
  Kasir: 'bg-indigo-600 text-white',
};

const EMPTY_FORM = {
  username: '',
  name: '',
  email: '',
  password: '',
  role: 'Kasir',
  org_id: '',
  status: 'Aktif',
};

export default function UserListPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [isRbacModalOpen, setIsRbacModalOpen] = useState(false);
  const [selectedRbacRole, setSelectedRbacRole] = useState('Admin');

  const canSeeAllBranches =
    currentUser?.role === 'Admin' || currentUser?.role === 'Owner';

  useEffect(() => {
    Promise.all([userService.getAll(), organizationService.getAll()])
      .then(([userData, orgData]) => {
        setOrganizations(orgData);
        if (!canSeeAllBranches && currentUser?.org_id) {
          setUsers(userData.filter((u) => Number(u.org_id) === Number(currentUser.org_id)));
        } else {
          setUsers(userData);
        }
      })
      .catch(() => toast.error('Gagal memuat data pengguna dari MySQL'));
  }, [canSeeAllBranches, currentUser?.org_id]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(q) ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const pagination = usePagination(filteredUsers, 10);

  const openAddModal = () => {
    setEditingUser(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setFormData({
      username: user.username || String(user.email || '').split('@')[0],
      name: user.name,
      email: user.email,
      password: '',
      role: getRoleMeta(user.role).key,
      org_id: user.org_id ? String(user.org_id) : '',
      status: user.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim()) {
      toast.error('Nama lengkap dan email wajib diisi');
      return;
    }
    if (!editingUser && formData.password.length < 6) {
      toast.error('Kata sandi minimal 6 karakter');
      return;
    }

    const payload = {
      username: formData.username.trim() || formData.email.trim().split('@')[0],
      name: formData.name.trim(),
      email: formData.email.trim(),
      role: formData.role,
      org_id: formData.org_id ? Number(formData.org_id) : null,
      status: formData.status,
      ...(formData.password.trim() ? { password: formData.password.trim() } : {}),
    };

    try {
      if (editingUser) {
        const updated = await userService.update(editingUser.id, payload);
        setUsers((prev) => prev.map((u) => (u.id === editingUser.id ? updated : u)));
        toast.success(`Pengguna "${updated.name}" berhasil diperbarui`);
      } else {
        const created = await userService.create(payload);
        setUsers((prev) => [...prev, created]);
        toast.success(`Pengguna "${created.name}" berhasil ditambahkan`);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingUser(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data pengguna');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (newPassword.trim().length < 6) {
      toast.error('Kata sandi baru minimal 6 karakter');
      return;
    }
    try {
      await userService.update(resetTarget.id, {
        username: resetTarget.username,
        name: resetTarget.name,
        email: resetTarget.email,
        role: resetTarget.role,
        status: resetTarget.status,
        password: newPassword.trim(),
      });
      toast.success(`Kata sandi untuk "${resetTarget.name}" berhasil direset`);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal mereset kata sandi');
    }
  };

  const handleToggleStatus = async (user) => {
    const nextStatus = user.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
    try {
      const updated = await userService.update(user.id, {
        username: user.username,
        name: user.name,
        email: user.email,
        role: user.role,
        status: nextStatus,
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? updated : u)));
      toast.success(`Status "${user.name}" diubah menjadi ${nextStatus}`);
    } catch {
      toast.error('Gagal mengubah status pengguna');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await userService.remove(deleteTarget.id);
      setUsers((prev) => prev.filter((u) => u.id !== deleteTarget.id));
      toast.success(`Pengguna "${deleteTarget.name}" berhasil dihapus`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus pengguna');
    }
  };

  const openRoleAuthModal = (roleKey = 'Admin') => {
    navigate(`/admin/role-permissions?role=${encodeURIComponent(getRoleMeta(roleKey).key)}`);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Administrator &rsaquo; Manajemen Pengguna
          </p>
          <h2 className="mt-1 flex items-center gap-2.5 text-2xl font-bold text-slate-900">
            <UserCog className="h-6 w-6 text-slate-600" />
            Manajemen Pengguna &amp; Peran
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Kelola akun pengguna, hak akses role sistem, edit data, dan reset kata sandi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openRoleAuthModal('Admin')}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-400 bg-amber-50/60 px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-amber-100"
          >
            <ShieldCheck className="h-4 w-4 text-amber-500" />
            Otorisasi Hak Akses Role
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            <UserPlus className="h-4 w-4" />
            Tambah Pengguna Baru
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        {/* Card Header */}
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4">
          <Users className="h-4 w-4 text-blue-600" />
          <h3 className="text-sm font-bold text-slate-800">
            Daftar Pengguna Sistem ({users.length} Akun)
          </h3>
        </div>

        {/* Table Controls */}
        <div className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span>Tampilkan</span>
            <select
              value={pagination.pageSize}
              onChange={(e) => pagination.setPageSize(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 outline-none focus:border-blue-500"
            >
              {[10, 25, 50].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <span>data per halaman</span>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <span>Cari data:</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Username, nama, email..."
              className="w-56 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto px-6 pb-2">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="w-12 border-r border-slate-200/70 px-3 py-3 text-center">NO</th>
                <th className="border-r border-slate-200/70 px-4 py-3">USERNAME</th>
                <th className="border-r border-slate-200/70 px-4 py-3">NAMA LENGKAP</th>
                <th className="border-r border-slate-200/70 px-4 py-3">PERAN (ROLE)</th>
                <th className="border-r border-slate-200/70 px-4 py-3">EMAIL</th>
                <th className="border-r border-slate-200/70 px-4 py-3">LOGIN TERAKHIR</th>
                <th className="border-r border-slate-200/70 px-4 py-3 text-center">STATUS</th>
                <th className="px-4 py-3 text-center">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {pagination.paginatedItems.map((user, idx) => {
                const rowNo = (pagination.page - 1) * pagination.pageSize + idx + 1;
                const isSelf = currentUser && Number(currentUser.id) === Number(user.id);
                const roleMeta = getRoleMeta(user.role);
                const solidBadge =
                  SOLID_ROLE_STYLES[roleMeta.key] || 'bg-slate-700 text-white';
                const displayUsername =
                  user.username || String(user.email || '').split('@')[0];

                return (
                  <tr key={user.id} className="hover:bg-slate-50/60">
                    <td className="border-r border-slate-100 px-3 py-3.5 text-center font-medium text-slate-600">
                      {rowNo}
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5">
                      <div className="font-bold text-slate-900">{displayUsername}</div>
                      {isSelf && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                          <UserCheck className="h-3 w-3" />
                          Akun Anda
                        </span>
                      )}
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{user.name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {roleMeta.key === 'Admin' || roleMeta.key === 'Owner'
                          ? 'Semua Cabang (Pusat)'
                          : user.org_name
                            ? `${user.org_code} — ${user.org_name}`
                            : 'Belum ditugaskan ke cabang'}
                      </div>
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-md px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide',
                            solidBadge
                          )}
                        >
                          {roleMeta.shortLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => openRoleAuthModal(roleMeta.key)}
                          title={`Lihat otorisasi hak akses ${roleMeta.label}`}
                          className="rounded-md border border-slate-200 p-1 text-blue-600 transition hover:border-blue-300 hover:bg-blue-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5 text-slate-700">
                      {user.email}
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5 text-xs text-slate-600">
                      {user.last_login
                        ? `${formatDate(user.last_login, 'dd-MM-yyyy HH:mm')} WIB`
                        : '-'}
                    </td>
                    <td className="border-r border-slate-100 px-4 py-3.5 text-center">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold text-white',
                          user.status === 'Aktif' ? 'bg-emerald-600' : 'bg-rose-600'
                        )}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          title="Edit Pengguna"
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-400 text-amber-600 transition hover:bg-amber-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>

                        {/* Reset Password */}
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(user);
                            setNewPassword('');
                          }}
                          title="Reset Kata Sandi"
                          className="flex h-8 w-8 items-center justify-center rounded-md border border-cyan-400 text-cyan-600 transition hover:bg-cyan-50"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>

                        {/* Toggle Aktif/Nonaktif */}
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleStatus(user)}
                          title={
                            isSelf
                              ? 'Tidak dapat menonaktifkan akun sendiri'
                              : user.status === 'Aktif'
                                ? 'Nonaktifkan Akun'
                                : 'Aktifkan Akun'
                          }
                          className={cn(
                            'flex h-8 w-10 items-center justify-center rounded-md border transition',
                            isSelf
                              ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-50'
                              : 'border-slate-300 hover:bg-slate-50'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-4 w-7 items-center rounded-full p-0.5 transition',
                              user.status === 'Aktif'
                                ? 'justify-end bg-emerald-600'
                                : 'justify-start bg-slate-300'
                            )}
                          >
                            <span className="h-3 w-3 rounded-full bg-white shadow-sm" />
                          </span>
                        </button>

                        {/* Delete / Lock */}
                        {isSelf || roleMeta.key === 'Admin' ? (
                          <button
                            type="button"
                            disabled
                            title="Akun terlindungi"
                            className="flex h-8 w-8 cursor-not-allowed items-center justify-center rounded-md border border-slate-200 text-slate-400"
                          >
                            <Lock className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            title="Hapus Pengguna"
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-rose-400 text-rose-600 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                    Tidak ada pengguna yang cocok dengan pencarian.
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

      {/* Add / Edit User Modal */}
      {isModalOpen && (
        <DraggableModal
          title={editingUser ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
          subtitle="Kelola data akun dan peran (RBAC) pengguna sistem."
          variant="sky"
          maxWidth="max-w-lg"
          onClose={() => setIsModalOpen(false)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Username</label>
                <input
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="cth: apoteker1"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="cth: apt. Sari Rahma, S.Farm"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="nama@apotek.id"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />
            </div>

            {!editingUser && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi (Min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Peran (Role)
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {ROLES.map((role) => (
                    <option key={role} value={role}>
                      {getRoleMeta(role).label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Lokasi Tugas (Cabang / Unit Apotek)
              </label>
              <select
                value={formData.org_id}
                onChange={(e) => setFormData({ ...formData, org_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
              >
                <option value="">-- Semua Cabang (Khusus Admin / Owner) --</option>
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.code} - {org.name} ({org.org_type})
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                User selain Admin &amp; Owner hanya dapat mengakses data di lokasi tugasnya.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                <span>Otorisasi RBAC: {getRoleMeta(formData.role).label}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {getRoleMeta(formData.role).description}
              </p>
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {editingUser ? 'Simpan Perubahan' : 'Tambah Pengguna'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <KeyRound className="h-4 w-4 text-cyan-600" />
                Reset Kata Sandi
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <p className="text-xs text-slate-600">
                Masukkan kata sandi baru untuk akun{' '}
                <span className="font-bold text-slate-900">{resetTarget.name}</span> (
                {resetTarget.username || resetTarget.email}).
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Kata Sandi Baru (Min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-cyan-500"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                >
                  Simpan Kata Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Otorisasi Hak Akses Role Modal */}
      {isRbacModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <ShieldCheck className="h-5 w-5 text-amber-500" />
                  Otorisasi Hak Akses Role (RBAC)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Daftar hak akses menu dan modul untuk setiap jabatan di sistem apotek.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRbacModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {ROLE_LIST.map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setSelectedRbacRole(r.key)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition',
                    selectedRbacRole === r.key
                      ? SOLID_ROLE_STYLES[r.key]
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {r.shortLabel}
                </button>
              ))}
            </div>

            {(() => {
              const meta = getRoleMeta(selectedRbacRole);
              return (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <h4 className="text-sm font-bold text-slate-900">{meta.label}</h4>
                  <p className="mt-1 text-xs text-slate-600">{meta.description}</p>
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Rute / Modul Diizinkan:
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {meta.allowedPaths.includes('*') ? (
                        <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                          Akses Penuh Seluruh Modul (*)
                        </span>
                      ) : (
                        meta.allowedPaths.map((p) => (
                          <span
                            key={p}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700"
                          >
                            {p}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setIsRbacModalOpen(false)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Pengguna?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus akun{' '}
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
