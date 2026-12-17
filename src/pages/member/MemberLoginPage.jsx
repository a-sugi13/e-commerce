import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Phone, Lock, LogIn, CheckCircle2, LogOut } from 'lucide-react';
import api from '../../services/api';

const MEMBER_STORAGE_KEY = 'apotek_member_session';

export default function MemberLoginPage() {
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MEMBER_STORAGE_KEY);
      if (saved) navigate('/member/shop', { replace: true });
    } catch {
      // ignore
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!phone.trim() || !password) {
      toast.error('No. HP dan password wajib diisi');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/member/login', {
        phone: phone.trim(),
        password,
      });
      localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(data));
      toast.success(`Selamat datang, ${data.name}!`);
      navigate('/member/shop', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login member gagal');
    } finally {
      setLoading(false);
    }
  };

  const member = null;
  const handleLogout = () => {};

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 via-white to-slate-100 p-4">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
        <div className="bg-gradient-to-r from-indigo-900 via-teal-800 to-emerald-700 px-6 py-6 text-center text-white">
          <img
            src="/logo-farmasi.jpg"
            alt="Logo Farmasi"
            className="mx-auto h-14 w-14 rounded-2xl object-cover shadow-lg ring-2 ring-white/30"
          />
          <h1 className="mt-3 text-lg font-bold">Portal Member Apotek</h1>
          <p className="mt-0.5 text-xs text-emerald-100">
            Login menggunakan No. HP yang sudah terverifikasi Admin
          </p>
        </div>

        {member ? (
          <div className="space-y-4 p-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{member.name}</h2>
              <p className="font-mono text-xs font-semibold text-emerald-700">
                {member.member_code} &bull; Terverifikasi
              </p>
              <p className="mt-1 text-xs text-slate-500">{member.phone}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              Akun member Anda sudah <strong>Aktif &amp; Terverifikasi</strong>. Fitur Katalog &amp;
              Order Online (Tahap 2) siap dihubungkan di sini.
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Keluar Akun Member
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                No. HP / WhatsApp
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="cth: 081234567890"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Memverifikasi...' : 'Masuk Sebagai Member'}
            </button>

            <p className="pt-1 text-center text-xs text-slate-500">
              Belum jadi member?{' '}
              <Link
                to="/member/register"
                className="font-semibold text-emerald-700 hover:underline"
              >
                Daftar via HP sekarang
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
