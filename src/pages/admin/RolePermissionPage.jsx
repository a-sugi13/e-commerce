import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  CheckCheck,
  X,
  Folder,
  ChevronDown,
  ChevronUp,
  Info,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  UserSquare2,
  Gauge,
} from 'lucide-react';
import {
  MENU_GROUPS,
  ALL_MENU_PATHS,
  ROLE_LIST,
  getRoleMeta,
  getEffectiveAllowedPaths,
  normalizeRole,
} from '../../config/rbac';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

export default function RolePermissionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { rolePermissions, saveRolePermissions } = useAuth();

  const initialRole = normalizeRole(searchParams.get('role') || 'Apoteker');
  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [openGroups, setOpenGroups] = useState(() => ({ utama: true }));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const paramRole = searchParams.get('role');
    if (paramRole) {
      setSelectedRole(normalizeRole(paramRole));
    }
  }, [searchParams]);

  const roleMeta = getRoleMeta(selectedRole);
  const isAdmin = selectedRole === 'Admin';
  const allowedPaths = isAdmin ? ALL_MENU_PATHS : getEffectiveAllowedPaths(selectedRole);

  const handleSelectRole = (roleKey) => {
    setSelectedRole(roleKey);
    setSearchParams({ role: roleKey });
  };

  const toggleGroup = (groupKey) => {
    setOpenGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const persistPaths = async (nextPaths, message) => {
    if (isAdmin) {
      toast('Peran Admin secara permanen memiliki akses penuh.');
      return;
    }
    setSaving(true);
    try {
      await saveRolePermissions(selectedRole, nextPaths);
      toast.success(message || `Hak akses ${roleMeta.label} diperbarui`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan hak akses');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePath = (path) => {
    if (isAdmin) return;
    const exists = allowedPaths.includes(path);
    const nextPaths = exists
      ? allowedPaths.filter((p) => p !== path)
      : [...allowedPaths, path];
    persistPaths(nextPaths);
  };

  const handleCheckAll = () => {
    if (isAdmin) return;
    persistPaths([...ALL_MENU_PATHS], `Semua menu diizinkan untuk ${roleMeta.label}`);
  };

  const handleUncheckAll = () => {
    if (isAdmin) return;
    persistPaths(['/'], `Hak akses ${roleMeta.label} direset (hanya Dashboard)`);
  };

  // Pastikan komponen re-render ketika rolePermissions berubah
  void rolePermissions;

  return (
    <div className="space-y-4">
      {/* Back link */}
      <div>
        <button
          type="button"
          onClick={() => navigate('/users')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-blue-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Manajemen Pengguna &amp; Peran
        </button>
      </div>

      {/* Two-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Panel: Pilih Peran & Info */}
        <div className="space-y-4 lg:col-span-4 xl:col-span-3">
          {/* Card Pilih Peran */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Pilih Peran (Role)</h3>
              </div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                {ROLE_LIST.length} Peran
              </span>
            </div>

            <div className="space-y-1.5 p-3">
              {ROLE_LIST.map((r) => {
                const isSelected = selectedRole === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => handleSelectRole(r.key)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition',
                      isSelected
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'text-slate-700 hover:bg-slate-50'
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserSquare2
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isSelected ? 'text-blue-100' : 'text-blue-600'
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{r.label}</p>
                        <p
                          className={cn(
                            'text-[10px]',
                            isSelected ? 'text-blue-100' : 'text-slate-400'
                          )}
                        >
                          ID: {r.key.toLowerCase()}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                        isSelected ? 'bg-white text-blue-700' : r.solidBadge
                      )}
                    >
                      {r.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Informasi Otorisasi */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Info className="h-4 w-4 text-cyan-500" />
              <span>Informasi Otorisasi:</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Halaman ini digunakan Administrator untuk mengatur dan membatasi menu-menu navigasi
              mana saja yang dapat dilihat dan diakses oleh setiap role pengguna.
            </p>
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-[11px] leading-relaxed text-amber-900">
              <div className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  Peran <strong>ADMIN</strong> secara permanen memiliki hak akses penuh ke seluruh
                  menu sistem.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Accordion Menu Permissions */}
        <div className="lg:col-span-8 xl:col-span-9">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            {/* Header */}
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                  Administrator &rsaquo; Otorisasi Hak Akses Role
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                  Otorisasi Hak Akses:{' '}
                  <span className="text-blue-600">{roleMeta.label}</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{roleMeta.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isAdmin || saving}
                  onClick={handleCheckAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500 px-3 py-1.5 text-xs font-semibold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Centang Semua
                </button>
                <button
                  type="button"
                  disabled={isAdmin || saving}
                  onClick={handleUncheckAll}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <X className="h-3.5 w-3.5" />
                  Hapus Centang
                </button>
              </div>
            </div>

            {/* Accordion Groups */}
            <div className="mt-5 space-y-3">
              {MENU_GROUPS.map((group) => {
                const isOpen = Boolean(openGroups[group.key]);
                const activeCount = group.items.filter((it) =>
                  allowedPaths.includes(it.path)
                ).length;

                return (
                  <div
                    key={group.key}
                    className="overflow-hidden rounded-xl border border-slate-200/90 bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      className="flex w-full items-center justify-between bg-slate-50/70 px-4 py-3.5 text-left transition hover:bg-slate-100/70"
                    >
                      <div className="flex items-center gap-2.5">
                        <Folder className="h-4 w-4 fill-amber-400 text-amber-500" />
                        <span className="text-sm font-bold text-slate-800">{group.label}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                          {activeCount} / {group.items.length} Aktif
                        </span>
                        {isOpen ? (
                          <ChevronUp className="h-4 w-4 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-slate-500" />
                        )}
                      </div>
                    </button>

                    {isOpen && (
                      <div className="overflow-x-auto border-t border-slate-200/80">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-100 bg-white text-[11px] font-bold uppercase tracking-wider text-slate-400">
                              <th className="w-20 px-4 py-2.5">AKSES</th>
                              <th className="px-4 py-2.5">NAMA MENU</th>
                              <th className="px-4 py-2.5">DESKRIPSI MENU / FITUR</th>
                              <th className="w-32 px-4 py-2.5 text-right">STATUS</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {group.items.map((item) => {
                              const isAllowed = allowedPaths.includes(item.path);
                              return (
                                <tr key={item.path} className="hover:bg-slate-50/60">
                                  <td className="px-4 py-3.5">
                                    <button
                                      type="button"
                                      disabled={isAdmin || saving}
                                      onClick={() => handleTogglePath(item.path)}
                                      aria-label={`Toggle akses ${item.label}`}
                                      className={cn(
                                        'flex h-5 w-9 items-center rounded-full p-0.5 transition',
                                        isAllowed
                                          ? 'justify-end bg-blue-600'
                                          : 'justify-start bg-slate-300',
                                        (isAdmin || saving) && 'cursor-not-allowed opacity-70'
                                      )}
                                    >
                                      <span className="h-4 w-4 rounded-full bg-white shadow-sm" />
                                    </button>
                                  </td>
                                  <td className="px-4 py-3.5">
                                    <div className="flex items-start gap-2">
                                      <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                                      <div>
                                        <div className="font-bold text-slate-900">{item.label}</div>
                                        <div className="font-mono text-[10px] text-slate-400">
                                          Key: {item.key}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3.5 text-slate-600">{item.description}</td>
                                  <td className="px-4 py-3.5 text-right">
                                    {isAllowed ? (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                        <CheckCircle2 className="h-3 w-3" />
                                        Diizinkan
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-500/20">
                                        <XCircle className="h-3 w-3" />
                                        Ditolak
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
