import { useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Users,
  Plus,
  Search,
  Pencil,
  UserCheck,
  Award,
  Briefcase,
  Phone,
  Mail,
  Upload,
  Trash2,
  User,
  FileText,
  MapPin,
  Download,
} from 'lucide-react';
import api from '../../services/api';
import { organizationService } from '../../services/organizationService';
import DraggableModal from '../../components/ui/DraggableModal';
import IndonesianDateInput from '../../components/ui/IndonesianDateInput';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const POSITIONS = [
  'Apoteker Penanggung Jawab (APJ)',
  'Apoteker Pendamping',
  'Tenaga Teknis Kefarmasian (TTK)',
  'Kasir / Frontliner',
  'Staf Gudang',
  'Staf Pembelian (Purchasing)',
  'Staf Keuangan (Finance)',
  'Kepala Cabang',
];

const DOCUMENT_TYPES = [
  { key: 'ktp', label: 'KTP Asli' },
  { key: 'kk', label: 'Fotokopi Kartu Keluarga (KK)' },
  { key: 'ijazah', label: 'Fotokopi Ijazah Terakhir' },
  { key: 'str_sipa', label: 'STR / SIPA (Khusus APJ / TTK)' },
  { key: 'cv', label: 'Curriculum Vitae (CV) / Resume' },
  { key: 'npwp', label: 'NPWP Asli' },
  { key: 'bpjs_kes', label: 'BPJS Kesehatan' },
  { key: 'bpjs_tk', label: 'BPJS Ketenagakerjaan' },
  { key: 'buku_tabungan', label: 'Buku Tabungan' },
];

const STATUS_STYLES = {
  Aktif: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Cuti: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Resign: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

const EMPTY_FORM = {
  nik: '',
  name: '',
  position: POSITIONS[0],
  department: 'Farmasi',
  org_id: '',
  str_sipa_no: '',
  phone: '',
  email: '',
  join_date: new Date().toISOString().slice(0, 10),
  employment_type: 'Tetap',
  status: 'Aktif',
  photo_base64: '',
  ktp_no: '',
  birth_place: '',
  birth_date: '',
  gender: 'Laki-laki',
  marital_status: 'Belum Menikah',
  education: 'S1 Farmasi / Apoteker',
  provinsi_id: '',
  kabupaten_id: '',
  kecamatan_id: '',
  desa_id: '',
  address: '',
  bank_name: 'BCA',
  bank_account: '',
  bank_holder: '',
  documents: {},
};

export default function EmployeeListPage() {
  const photoInputRef = useRef(null);
  const [employees, setEmployees] = useState([]);
  const [branches, setBranches] = useState([]);
  const [sdmMasters, setSdmMasters] = useState([]);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('biodata');
  const [editingRow, setEditingRow] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Wilayah Indonesia cascading lists
  const [provinsiList, setProvinsiList] = useState([]);
  const [kabupatenList, setKabupatenList] = useState([]);
  const [kecamatanList, setKecamatanList] = useState([]);
  const [desaList, setDesaList] = useState([]);

  const loadData = () => {
    Promise.all([
      api.get('/employees'),
      organizationService.getAll(),
      api.get('/wilayah/provinsi'),
      api.get('/sdm-masters'),
    ])
      .then(([empRes, orgData, provRes, masterRes]) => {
        setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
        setBranches(orgData.filter((o) => o.org_type === 'CABANG'));
        setProvinsiList(Array.isArray(provRes.data) ? provRes.data : []);
        setSdmMasters(Array.isArray(masterRes.data) ? masterRes.data : []);
      })
      .catch(() => toast.error('Gagal memuat data karyawan dari MySQL'));
  };

  const getMasterOptions = (cat, fallback = []) => {
    const active = sdmMasters.filter((m) => m.category === cat && m.status === 'Aktif');
    return active.length > 0 ? active.map((m) => m.name) : fallback;
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadKabupaten = (provId) => {
    if (!provId) return setKabupatenList([]);
    api
      .get('/wilayah/kabupaten', { params: { provinsi_id: provId } })
      .then(({ data }) => setKabupatenList(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  const loadKecamatan = (kabId) => {
    if (!kabId) return setKecamatanList([]);
    api
      .get('/wilayah/kecamatan', { params: { kabupaten_id: kabId } })
      .then(({ data }) => setKecamatanList(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  const loadDesa = (kecId) => {
    if (!kecId) return setDesaList([]);
    api
      .get('/wilayah/desa', { params: { kecamatan_id: kecId } })
      .then(({ data }) => setDesaList(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      const matchBranch = !branchFilter || String(e.org_id) === String(branchFilter);
      const matchSearch =
        !q ||
        (e.nik || '').toLowerCase().includes(q) ||
        (e.name || '').toLowerCase().includes(q) ||
        (e.position || '').toLowerCase().includes(q) ||
        (e.ktp_no || '').toLowerCase().includes(q) ||
        (e.str_sipa_no || '').toLowerCase().includes(q);
      return matchBranch && matchSearch;
    });
  }, [employees, search, branchFilter]);

  const pagination = usePagination(filtered, 15);

  const summary = useMemo(() => {
    const active = employees.filter((e) => e.status === 'Aktif').length;
    const pharma = employees.filter(
      (e) =>
        (e.position || '').toLowerCase().includes('apoteker') ||
        (e.position || '').toLowerCase().includes('kefarmasian')
    ).length;
    const permanent = employees.filter((e) => e.employment_type === 'Tetap').length;
    return { total: employees.length, active, pharma, permanent };
  }, [employees]);

  const openAdd = () => {
    setEditingRow(null);
    setModalTab('biodata');
    setKabupatenList([]);
    setKecamatanList([]);
    setDesaList([]);
    setFormData({
      ...EMPTY_FORM,
      org_id: branches[0] ? String(branches[0].id) : '',
      join_date: new Date().toISOString().slice(0, 10),
    });
    setIsModalOpen(true);
  };

  const openEdit = (row) => {
    setEditingRow(row);
    setModalTab('biodata');
    let parsedDocs = {};
    try {
      parsedDocs = row.documents_json ? JSON.parse(row.documents_json) : {};
    } catch {
      parsedDocs = {};
    }
    setFormData({
      nik: row.nik || '',
      name: row.name || '',
      position: row.position || POSITIONS[0],
      department: row.department || 'Farmasi',
      org_id: row.org_id ? String(row.org_id) : '',
      str_sipa_no: row.str_sipa_no || '',
      phone: row.phone || '',
      email: row.email || '',
      join_date: row.join_date ? String(row.join_date).slice(0, 10) : '',
      employment_type: row.employment_type || 'Tetap',
      status: row.status || 'Aktif',
      photo_base64: row.photo_base64 || '',
      ktp_no: row.ktp_no || '',
      birth_place: row.birth_place || '',
      birth_date: row.birth_date ? String(row.birth_date).slice(0, 10) : '',
      gender: row.gender || 'Laki-laki',
      marital_status: row.marital_status || 'Belum Menikah',
      education: row.education || '',
      provinsi_id: row.provinsi_id ? String(row.provinsi_id) : '',
      kabupaten_id: row.kabupaten_id ? String(row.kabupaten_id) : '',
      kecamatan_id: row.kecamatan_id ? String(row.kecamatan_id) : '',
      desa_id: row.desa_id ? String(row.desa_id) : '',
      address: row.address || '',
      bank_name: row.bank_name || 'BCA',
      bank_account: row.bank_account || '',
      bank_holder: row.bank_holder || '',
      documents: parsedDocs,
    });
    if (row.provinsi_id) loadKabupaten(row.provinsi_id);
    if (row.kabupaten_id) loadKecamatan(row.kabupaten_id);
    if (row.kecamatan_id) loadDesa(row.kecamatan_id);
    setIsModalOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({ ...prev, photo_base64: String(reader.result || '') }));
    };
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (docKey, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Ukuran dokumen maksimal 3MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({
        ...prev,
        documents: {
          ...prev.documents,
          [docKey]: {
            name: file.name,
            type: file.type,
            dataUrl: String(reader.result || ''),
          },
        },
      }));
      toast.success(`Dokumen "${file.name}" siap disimpan`);
    };
    reader.readAsDataURL(file);
  };

  const removeDoc = (docKey) => {
    setFormData((prev) => {
      const next = { ...prev.documents };
      delete next[docKey];
      return { ...prev, documents: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.position.trim()) {
      toast.error('Nama lengkap dan jabatan wajib diisi');
      return;
    }
    const payload = {
      ...formData,
      documents_json: formData.documents,
    };
    try {
      if (editingRow) {
        await api.put(`/employees/${editingRow.id}`, payload);
        toast.success(`Data karyawan "${formData.name}" berhasil diperbarui`);
      } else {
        await api.post('/employees', payload);
        toast.success(`Karyawan "${formData.name}" berhasil ditambahkan`);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan data karyawan');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            SDM &rsaquo; Transaksi
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Data Karyawan Apotek</h2>
          <p className="text-sm text-slate-500">
            Kelola biodata karyawan, foto, alamat wilayah Indonesia, nomor STR/SIPA, dan arsip
            dokumen kepegawaian.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Karyawan
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Karyawan</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Karyawan Aktif</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <UserCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.active}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Tenaga Kefarmasian</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-sky-600">{summary.pharma}</p>
        </div>
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Karyawan Tetap</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.permanent}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari NIK, No. KTP, nama karyawan, jabatan, atau No. STR/SIPA..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-brand-500 focus:bg-white"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-brand-500"
        >
          <option value="">Semua Cabang</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3.5 text-center font-medium">Foto</th>
                <th className="px-4 py-3.5 font-medium">NIK</th>
                <th className="px-4 py-3.5 font-medium">Nama &amp; KTP</th>
                <th className="px-4 py-3.5 font-medium">Jabatan &amp; STR/SIPA</th>
                <th className="px-4 py-3.5 font-medium">Lokasi Tugas</th>
                <th className="px-4 py-3.5 font-medium">Kontak</th>
                <th className="px-4 py-3.5 text-center font-medium">Tgl Masuk</th>
                <th className="px-4 py-3.5 text-center font-medium">Status</th>
                <th className="px-4 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-center">
                    {emp.photo_base64 ? (
                      <img
                        src={emp.photo_base64}
                        alt={emp.name}
                        className="mx-auto h-10 w-10 rounded-full border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                        <User className="h-5 w-5" />
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-bold text-brand-700">
                    {emp.nik}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{emp.name}</div>
                    <div className="text-xs text-slate-400">
                      {emp.ktp_no ? `KTP: ${emp.ktp_no}` : emp.employment_type}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-semibold text-slate-800">{emp.position}</div>
                    {emp.str_sipa_no && (
                      <div className="mt-0.5 font-mono text-[11px] text-emerald-700">
                        STR/SIPA: {emp.str_sipa_no}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-700">
                    {emp.org_name || 'Pusat'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {emp.phone && (
                      <div className="flex items-center gap-1">
                        <Phone className="h-3 w-3 text-slate-400" />
                        {emp.phone}
                      </div>
                    )}
                    {emp.email && (
                      <div className="mt-0.5 flex items-center gap-1 text-slate-400">
                        <Mail className="h-3 w-3" />
                        {emp.email}
                      </div>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center text-xs text-slate-500">
                    {emp.join_date ? formatDate(emp.join_date) : '-'}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-center">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
                        STATUS_STYLES[emp.status] || 'bg-slate-100 text-slate-600'
                      )}
                    >
                      {emp.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(emp)}
                      title="Edit Karyawan"
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-sm text-slate-500">
                    Belum ada data karyawan apotek. Klik &quot;Tambah Karyawan&quot; untuk mulai
                    mencatat.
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

      {/* Wide OWL-Style Add / Edit Modal */}
      {isModalOpen && (
        <DraggableModal
          title={editingRow ? `Edit Data Karyawan (${editingRow.nik})` : 'Tambah Karyawan Apotek Baru'}
          subtitle="Lengkapi biodata, foto, alamat wilayah Indonesia, dan upload dokumen kepegawaian."
          variant="sky"
          maxWidth="max-w-5xl"
          onClose={() => setIsModalOpen(false)}
        >
          {/* Tabs */}
          <div className="mb-4 flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5">
            {[
              { key: 'biodata', label: 'Biodata & Kepegawaian', icon: User },
              { key: 'alamat', label: 'Alamat Wilayah Indonesia', icon: MapPin },
              {
                key: 'dokumen',
                label: `Upload Dokumen (${Object.keys(formData.documents || {}).length})`,
                icon: FileText,
              },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setModalTab(t.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition',
                    modalTab === t.key
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* TAB 1: BIODATA & KEPEGAWAIAN + PHOTO PANEL */}
            {modalTab === 'biodata' && (
              <div className="grid gap-5 lg:grid-cols-12">
                {/* Left Photo Panel */}
                <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/80 p-4 lg:col-span-3">
                  <div className="flex h-44 w-36 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white">
                    {formData.photo_base64 ? (
                      <img
                        src={formData.photo_base64}
                        alt="Foto Karyawan"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="text-center text-slate-400">
                        <User className="mx-auto h-12 w-12" />
                        <span className="mt-1 block text-[10px]">Belum ada foto</span>
                      </div>
                    )}
                  </div>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <div className="mt-3 flex w-full flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-500"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Foto
                    </button>
                    {formData.photo_base64 && (
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, photo_base64: '' })}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus Foto
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Multi-Column Fields */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-9">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      NIK (Kosong = Auto)
                    </label>
                    <input
                      type="text"
                      value={formData.nik}
                      onChange={(e) => setFormData({ ...formData, nik: e.target.value })}
                      placeholder="EMP-2026-0001"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs uppercase outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Nama Lengkap *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="cth: apt. Sari Rahma, S.Farm"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      No. KTP
                    </label>
                    <input
                      type="text"
                      value={formData.ktp_no}
                      onChange={(e) => setFormData({ ...formData, ktp_no: e.target.value })}
                      placeholder="3171xxxxxxxxxxxx"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tempat Lahir
                    </label>
                    <input
                      type="text"
                      value={formData.birth_place}
                      onChange={(e) => setFormData({ ...formData, birth_place: e.target.value })}
                      placeholder="Jakarta"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tanggal Lahir
                    </label>
                    <IndonesianDateInput
                      value={formData.birth_date}
                      onChange={(val) => setFormData({ ...formData, birth_date: val })}
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Jenis Kelamin
                    </label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      {getMasterOptions('gender', ['Laki-laki', 'Perempuan']).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Status Perkawinan
                    </label>
                    <select
                      value={formData.marital_status}
                      onChange={(e) =>
                        setFormData({ ...formData, marital_status: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      {getMasterOptions('marital_status', ['Belum Menikah', 'Menikah']).map(
                        (opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Pendidikan Terakhir
                    </label>
                    <select
                      value={formData.education}
                      onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      <option value="">-- Pilih Pendidikan --</option>
                      {getMasterOptions('education', ['SMA / SMK', 'D3 Farmasi', 'S1 Farmasi / Apoteker']).map(
                        (opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Jabatan *
                    </label>
                    <select
                      value={formData.position}
                      onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      {getMasterOptions('position', POSITIONS).map((pos) => (
                        <option key={pos} value={pos}>
                          {pos}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Lokasi Tugas (Cabang)
                    </label>
                    <select
                      value={formData.org_id}
                      onChange={(e) => setFormData({ ...formData, org_id: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      <option value="">-- Pusat --</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      No. STR / SIPA
                    </label>
                    <input
                      type="text"
                      value={formData.str_sipa_no}
                      onChange={(e) => setFormData({ ...formData, str_sipa_no: e.target.value })}
                      placeholder="Khusus APJ / TTK"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tanggal Masuk
                    </label>
                    <IndonesianDateInput
                      value={formData.join_date}
                      onChange={(val) => setFormData({ ...formData, join_date: val })}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Tipe Karyawan
                    </label>
                    <select
                      value={formData.employment_type}
                      onChange={(e) =>
                        setFormData({ ...formData, employment_type: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      {getMasterOptions('employment_type', ['Tetap', 'Kontrak', 'Magang']).map(
                        (opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Cuti">Cuti</option>
                      <option value="Resign">Resign</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      No. HP / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="karyawan@apotek.id"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Rekening Gaji (Bank &amp; No. Rek)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={formData.bank_name}
                        onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                        placeholder="BCA"
                        className="w-20 rounded-lg border border-slate-200 px-2 py-2 text-xs outline-none focus:border-blue-500"
                      />
                      <input
                        type="text"
                        value={formData.bank_account}
                        onChange={(e) =>
                          setFormData({ ...formData, bank_account: e.target.value })
                        }
                        placeholder="No. Rekening"
                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 font-mono text-xs outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ALAMAT WILAYAH INDONESIA */}
            {modalTab === 'alamat' && (
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Provinsi
                    </label>
                    <select
                      value={formData.provinsi_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({
                          ...formData,
                          provinsi_id: val,
                          kabupaten_id: '',
                          kecamatan_id: '',
                          desa_id: '',
                        });
                        setKecamatanList([]);
                        setDesaList([]);
                        loadKabupaten(val);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                    >
                      <option value="">-- Pilih Provinsi --</option>
                      {provinsiList.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Kabupaten / Kota
                    </label>
                    <select
                      value={formData.kabupaten_id}
                      disabled={!formData.provinsi_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({
                          ...formData,
                          kabupaten_id: val,
                          kecamatan_id: '',
                          desa_id: '',
                        });
                        setDesaList([]);
                        loadKecamatan(val);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    >
                      <option value="">-- Pilih Kab/Kota --</option>
                      {kabupatenList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.tipe ? `${k.tipe} ` : ''}
                          {k.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Kecamatan
                    </label>
                    <select
                      value={formData.kecamatan_id}
                      disabled={!formData.kabupaten_id}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, kecamatan_id: val, desa_id: '' });
                        loadDesa(val);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    >
                      <option value="">-- Pilih Kecamatan --</option>
                      {kecamatanList.map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.nama}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Desa / Kelurahan
                    </label>
                    <select
                      value={formData.desa_id}
                      disabled={!formData.kecamatan_id}
                      onChange={(e) => setFormData({ ...formData, desa_id: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500 disabled:bg-slate-100"
                    >
                      <option value="">-- Pilih Desa/Kel --</option>
                      {desaList.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Detail Alamat Lengkap (Jalan / Perumahan / Blok / RT-RW)
                  </label>
                  <textarea
                    rows={3}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="cth: Jl. Melati No. 12 RT 003 / RW 005..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            )}

            {/* TAB 3: UPLOAD DOKUMEN */}
            {modalTab === 'dokumen' && (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] font-semibold text-slate-500">
                  Format Dokumen yang Didukung: JPEG, PNG, PDF (Maks. 3MB per file)
                </div>
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {DOCUMENT_TYPES.map((doc) => {
                      const uploaded = formData.documents?.[doc.key];
                      return (
                        <tr key={doc.key} className="hover:bg-slate-50/70">
                          <td className="w-64 px-4 py-2.5 font-semibold text-slate-700">
                            {doc.label}
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.pdf"
                              onChange={(e) => handleDocUpload(doc.key, e)}
                              className="text-xs text-slate-600 file:mr-2 file:rounded-md file:border-0 file:bg-blue-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                            />
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {uploaded ? (
                              <div className="inline-flex items-center gap-2">
                                <a
                                  href={uploaded.dataUrl}
                                  download={uploaded.name}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                                >
                                  <Download className="h-3 w-3" />
                                  {uploaded.name}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => removeDoc(doc.key)}
                                  className="text-rose-500 hover:text-rose-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">Belum diunggah</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {editingRow ? 'Simpan Perubahan' : 'Simpan Karyawan'}
              </button>
            </div>
          </form>
        </DraggableModal>
      )}
    </div>
  );
}
