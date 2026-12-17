import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { User, Phone, Mail, MapPin, Lock, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../../services/api';

export default function MemberRegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    provinsi_id: '',
    kabupaten_id: '',
    kecamatan_id: '',
    desa_id: '',
    address_detail: '',
    password: '',
    confirmPassword: '',
  });
  const [provinsiList, setProvinsiList] = useState([]);
  const [kabupatenList, setKabupatenList] = useState([]);
  const [kecamatanList, setKecamatanList] = useState([]);
  const [desaList, setDesaList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(null);

  useEffect(() => {
    api
      .get('/wilayah/provinsi')
      .then(({ data }) => setProvinsiList(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const handleProvinsiChange = (provId) => {
    setFormData((prev) => ({
      ...prev,
      provinsi_id: provId,
      kabupaten_id: '',
      kecamatan_id: '',
      desa_id: '',
    }));
    setKabupatenList([]);
    setKecamatanList([]);
    setDesaList([]);
    if (provId) {
      api
        .get('/wilayah/kabupaten', { params: { provinsi_id: provId } })
        .then(({ data }) => setKabupatenList(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  };

  const handleKabupatenChange = (kabId) => {
    setFormData((prev) => ({
      ...prev,
      kabupaten_id: kabId,
      kecamatan_id: '',
      desa_id: '',
    }));
    setKecamatanList([]);
    setDesaList([]);
    if (kabId) {
      api
        .get('/wilayah/kecamatan', { params: { kabupaten_id: kabId } })
        .then(({ data }) => setKecamatanList(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  };

  const handleKecamatanChange = (kecId) => {
    setFormData((prev) => ({
      ...prev,
      kecamatan_id: kecId,
      desa_id: '',
    }));
    setDesaList([]);
    if (kecId) {
      api
        .get('/wilayah/desa', { params: { kecamatan_id: kecId } })
        .then(({ data }) => setDesaList(Array.isArray(data) ? data : []))
        .catch(() => {});
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      toast.error('Nama lengkap dan No. HP / WhatsApp wajib diisi');
      return;
    }
    if (formData.password.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }

    const prov = provinsiList.find((p) => String(p.id) === String(formData.provinsi_id));
    const kab = kabupatenList.find((k) => String(k.id) === String(formData.kabupaten_id));
    const kec = kecamatanList.find((k) => String(k.id) === String(formData.kecamatan_id));
    const desa = desaList.find((d) => String(d.id) === String(formData.desa_id));

    const addressParts = [
      formData.address_detail.trim(),
      desa ? `${desa.tipe || 'Desa/Kel.'} ${desa.nama}${desa.kode_pos ? ` (${desa.kode_pos})` : ''}` : '',
      kec ? `Kec. ${kec.nama}` : '',
      kab ? `${kab.tipe || ''} ${kab.nama}`.trim() : '',
      prov ? `Prov. ${prov.nama}` : '',
    ].filter(Boolean);

    setLoading(true);
    try {
      const { data } = await api.post('/member/register', {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim() || null,
        address: addressParts.join(', ') || null,
        password: formData.password,
      });
      setRegistered(data);
      toast.success('Pendaftaran berhasil! Menunggu verifikasi Admin.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Pendaftaran gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 via-white to-slate-100 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-indigo-900 via-teal-800 to-emerald-700 px-6 py-6 text-center text-white">
          <img
            src="/logo-farmasi.jpg"
            alt="Logo Farmasi"
            className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-lg ring-2 ring-white/30"
          />
          <h1 className="mt-3 text-lg font-bold">Pendaftaran Member Apotek</h1>
          <p className="mt-0.5 text-xs text-emerald-100">
            Daftar via HP untuk kemudahan order obat &amp; kebutuhan kesehatan
          </p>
        </div>

        {registered ? (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Pendaftaran Berhasil!</h2>
            <p className="mt-1 text-xs text-slate-500">
              Kode Member Anda:{' '}
              <span className="font-mono font-bold text-emerald-700">
                {registered.member_code}
              </span>
            </p>
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900">
              Akun Anda saat ini berstatus <strong>Menunggu Verifikasi Admin</strong>. Setelah
              disetujui oleh Admin Apotek, Anda dapat langsung login dan melakukan pemesanan barang.
            </div>
            <Link
              to="/member/login"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Ke Halaman Login Member
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 p-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap *
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="cth: Budi Santoso"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. HP / WhatsApp (Untuk Login) *
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="cth: 081234567890"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email (Opsional)
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@contoh.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Alamat Wilayah Bertingkat */}
            <div className="space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                Alamat Pengiriman
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Provinsi
                  </label>
                  <select
                    value={formData.provinsi_id}
                    onChange={(e) => handleProvinsiChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500"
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
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Kabupaten / Kota
                  </label>
                  <select
                    value={formData.kabupaten_id}
                    disabled={!formData.provinsi_id}
                    onChange={(e) => handleKabupatenChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 disabled:bg-slate-100"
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
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Kecamatan
                  </label>
                  <select
                    value={formData.kecamatan_id}
                    disabled={!formData.kabupaten_id}
                    onChange={(e) => handleKecamatanChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 disabled:bg-slate-100"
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
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Desa / Kelurahan
                  </label>
                  <select
                    value={formData.desa_id}
                    disabled={!formData.kecamatan_id}
                    onChange={(e) => setFormData({ ...formData, desa_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs outline-none focus:border-emerald-500 disabled:bg-slate-100"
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
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Detail Alamat (Jalan / Perumahan / Blok / RT-RW)
                </label>
                <textarea
                  rows={2}
                  value={formData.address_detail}
                  onChange={(e) => setFormData({ ...formData, address_detail: e.target.value })}
                  placeholder="cth: Perumahan DPhaniisan 2 Blok C No.2 RT 01/02"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Min. 6"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Ulangi Password *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={formData.confirmPassword}
                    onChange={(e) =>
                      setFormData({ ...formData, confirmPassword: e.target.value })
                    }
                    placeholder="Ulangi"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? 'Mendaftarkan...' : 'Daftar Jadi Member'}
            </button>

            <p className="pt-1 text-center text-xs text-slate-500">
              Sudah punya akun member?{' '}
              <Link to="/member/login" className="font-semibold text-emerald-700 hover:underline">
                Login di sini
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
