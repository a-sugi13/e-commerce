import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { ShieldCheck, Save, CheckCheck, X, Building2, Search } from 'lucide-react';
import api from '../../services/api';
import { userService } from '../../services/userService';
import { organizationService } from '../../services/organizationService';
import { useAuth } from '../../context/AuthContext';

export default function UserOrgAccessPage() {
  const { currentUser, refreshAllowedOrgs } = useAuth();
  const [users, setUsers] = useState([]);
  const [orgs, setOrgs] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [checkedOrgIds, setCheckedOrgIds] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([userService.getAll(), organizationService.getAll()])
      .then(([uData, oData]) => {
        setUsers(uData);
        setOrgs(oData);
        if (uData.length > 0) {
          setSelectedUserId(String(uData[0].id));
        }
      })
      .catch(() => toast.error('Gagal memuat data pengguna & organisasi'));
  }, []);

  useEffect(() => {
    if (!selectedUserId) {
      setCheckedOrgIds([]);
      return;
    }
    api
      .get(`/users/${selectedUserId}/org-access`)
      .then(({ data }) => setCheckedOrgIds(Array.isArray(data) ? data.map(Number) : []))
      .catch(() => setCheckedOrgIds([]));
  }, [selectedUserId]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(q) ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const cabangGroups = useMemo(() => {
    const cabangs = orgs.filter((o) => o.org_type === 'CABANG');
    return cabangs.map((cab) => ({
      ...cab,
      children: orgs.filter((o) => Number(o.parent_id) === Number(cab.id)),
    }));
  }, [orgs]);

  const toggleOrg = (orgId, children = []) => {
    const idNum = Number(orgId);
    const childIds = children.map((c) => Number(c.id));
    setCheckedOrgIds((prev) => {
      const exists = prev.includes(idNum);
      if (exists) {
        return prev.filter((id) => id !== idNum && !childIds.includes(id));
      }
      return Array.from(new Set([...prev, idNum, ...childIds]));
    });
  };

  const handleSelectAll = () => {
    const allIds = cabangGroups.flatMap((c) => [
      Number(c.id),
      ...c.children.map((ch) => Number(ch.id)),
    ]);
    setCheckedOrgIds(Array.from(new Set(allIds)));
  };

  const handleClearAll = () => {
    setCheckedOrgIds([]);
  };

  const handleSave = async () => {
    if (!selectedUserId) {
      toast.error('Pilih pengguna terlebih dahulu');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/users/${selectedUserId}/org-access`, { org_ids: checkedOrgIds });
      if (currentUser && String(currentUser.id) === String(selectedUserId)) {
        await refreshAllowedOrgs();
      }
      toast.success('Detail akses cabang berhasil disimpan!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan detail akses cabang');
    } finally {
      setSaving(false);
    }
  };

  const selectedUser = users.find((u) => String(u.id) === String(selectedUserId));

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Administrator &rsaquo; Detail Akses Cabang
          </p>
          <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            Detail Akses Cabang (Multi-Lokasi)
          </h2>
          <p className="text-sm text-slate-500">
            Tentukan cabang apotek mana saja yang boleh diakses oleh setiap pengguna. Combo box
            pindah lokasi di dashboard akan otomatis menyesuaikan daftar ini.
          </p>
        </div>

        <button
          type="button"
          disabled={saving || !selectedUserId}
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan Detail Akses'}
        </button>
      </div>

      {/* User Selector Bar (OWL Style) */}
      <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 shadow-card">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="w-full sm:w-56">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cari Pengguna
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Username / nama..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="w-full sm:w-80">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Pengguna :
              </label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">-- Pilih Data Pengguna --</option>
                {filteredUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username || u.email.split('@')[0]} - ({u.name}) [{u.role}]
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Pilih Semua
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Hapus Semua
            </button>
          </div>
        </div>

        {selectedUser && (
          <p className="mt-3 text-xs text-slate-600">
            Mengatur akses untuk{' '}
            <strong className="text-slate-900">{selectedUser.name}</strong> ({selectedUser.role}) —{' '}
            <span className="font-semibold text-blue-700">{checkedOrgIds.length}</span> unit/cabang
            dicentang.
          </p>
        )}
      </div>

      {/* Multi-Column Checklist Grid (OWL Detail Akses Style) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cabangGroups.map((cabang) => {
            const isCabChecked = checkedOrgIds.includes(Number(cabang.id));
            return (
              <div
                key={cabang.id}
                className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4"
              >
                <label className="flex cursor-pointer items-start gap-2.5 text-xs font-bold text-slate-900">
                  <input
                    type="checkbox"
                    checked={isCabChecked}
                    onChange={() => toggleOrg(cabang.id, cabang.children)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span>
                      {cabang.code} - {cabang.name}
                    </span>
                  </span>
                </label>

                {cabang.children.length > 0 && (
                  <div className="mt-2.5 space-y-2 border-l-2 border-slate-200 pl-4 ml-2">
                    {cabang.children.map((child) => (
                      <label
                        key={child.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 hover:text-slate-900"
                      >
                        <input
                          type="checkbox"
                          checked={checkedOrgIds.includes(Number(child.id))}
                          onChange={() => toggleOrg(child.id)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                          {child.code} - {child.name}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {cabangGroups.length === 0 && (
            <div className="col-span-full py-8 text-center text-sm text-slate-500">
              Belum ada data Cabang di Setup Organisasi.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
