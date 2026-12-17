import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Hash, Pencil } from 'lucide-react';
import api from '../../services/api';
import DraggableModal from '../../components/ui/DraggableModal';

function buildPreview(fmt, sampleBranch = 'JKT') {
  const sep = fmt.separator_char ?? '-';
  const seqSep = fmt.seq_separator ?? sep;
  const headParts = [fmt.prefix || 'DOC'];
  if (fmt.include_branch) headParts.push(sampleBranch);

  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dateFmt =
    fmt.date_format || (fmt.include_year ? (fmt.include_month ? 'YYYY/MM' : 'YYYY') : 'NONE');

  if (dateFmt === 'YYYY') {
    headParts.push(yyyy);
  } else if (dateFmt === 'YYYYMM') {
    headParts.push(`${yyyy}${mm}`);
  } else if (dateFmt === 'YYYY/MM') {
    headParts.push(yyyy, mm);
  }

  const seq = String(1).padStart(Number(fmt.digit_length) || 4, '0');
  return `${headParts.join(sep)}${seqSep}${seq}`;
}

export default function NumberFormatPage() {
  const [formats, setFormats] = useState([]);
  const [editing, setEditing] = useState(null);
  const [sampleCity, setSampleCity] = useState('JKT');
  const [formData, setFormData] = useState({
    prefix: '',
    include_branch: false,
    separator_char: '-',
    seq_separator: '-',
    date_format: 'YYYY',
    digit_length: 4,
    reset_period: 'Tahunan',
  });

  useEffect(() => {
    api
      .get('/number-formats')
      .then((res) => setFormats(res.data))
      .catch(() => toast.error('Gagal memuat format nomor transaksi dari MySQL'));
  }, []);

  const openEdit = (fmt) => {
    setEditing(fmt);
    setFormData({
      prefix: fmt.prefix,
      include_branch: Boolean(fmt.include_branch),
      separator_char: fmt.separator_char ?? '-',
      seq_separator: fmt.seq_separator ?? fmt.separator_char ?? '-',
      date_format:
        fmt.date_format || (fmt.include_year ? (fmt.include_month ? 'YYYY/MM' : 'YYYY') : 'NONE'),
      digit_length: Number(fmt.digit_length),
      reset_period: fmt.reset_period,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.prefix.trim()) {
      toast.error('Prefix wajib diisi');
      return;
    }
    try {
      const { data } = await api.put(`/number-formats/${editing.id}`, formData);
      setFormats((prev) => prev.map((f) => (f.id === editing.id ? data : f)));
      toast.success(`Format nomor ${data.doc_name} berhasil diperbarui!`);
      setEditing(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan format nomor');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Administrator &rsaquo; Pengaturan Sistem
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Setup Format Nomor Transaksi</h2>
        <p className="text-sm text-slate-500">
          Atur prefix, inisial kota cabang (JKT, SBY, LPG), pemisah utama, pemisah nomor urut,
          format periode tanggal, panjang digit, dan reset autonumber.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Jenis Dokumen</th>
                <th className="px-5 py-3.5 text-center font-medium">Prefix</th>
                <th className="px-5 py-3.5 text-center font-medium">Kode Cabang</th>
                <th className="px-5 py-3.5 text-center font-medium">Pemisah</th>
                <th className="px-5 py-3.5 text-center font-medium">Digit</th>
                <th className="px-5 py-3.5 text-center font-medium">Reset</th>
                <th className="px-5 py-3.5 font-medium">Contoh Format (Preview)</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {formats.map((fmt) => (
                <tr key={fmt.id} className="hover:bg-slate-50/70">
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-lg bg-brand-50 p-1.5 text-brand-600">
                        <Hash className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{fmt.doc_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">{fmt.doc_type}</div>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-mono text-xs font-bold text-slate-800">
                    {fmt.prefix}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center">
                    {fmt.include_branch ? (
                      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Aktif (JKT/SBY/LPG)
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center font-mono text-xs text-slate-600">
                    {fmt.separator_char} / {fmt.seq_separator ?? fmt.separator_char}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center text-slate-700">
                    {fmt.digit_length} digit
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-center text-xs font-medium text-slate-600">
                    {fmt.reset_period}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700">
                      {buildPreview(fmt)}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(fmt)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Ubah Format
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <DraggableModal
          title="Ubah Format Nomor"
          subtitle={editing.doc_name}
          variant="indigo"
          maxWidth="max-w-lg"
          onClose={() => setEditing(null)}
        >
          <form onSubmit={handleSave} className="space-y-4">
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-center">
              <div className="flex items-center justify-center gap-2">
                <p className="text-[11px] font-semibold text-indigo-600">Live Preview Nomor</p>
                {formData.include_branch && (
                  <div className="inline-flex gap-1">
                    {['JKT', 'SBY', 'LPG'].map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setSampleCity(city)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                          sampleCity === city
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-indigo-600 hover:bg-indigo-100'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="mt-1.5 font-mono text-lg font-bold tracking-wide text-indigo-900">
                {buildPreview(formData, sampleCity)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Prefix</label>
                <input
                  type="text"
                  required
                  value={formData.prefix}
                  onChange={(e) => setFormData({ ...formData, prefix: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Format Periode Tanggal
                </label>
                <select
                  value={formData.date_format}
                  onChange={(e) => setFormData({ ...formData, date_format: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="YYYYMM">Tahun+Bulan Gabung (202612)</option>
                  <option value="YYYY/MM">Tahun &amp; Bulan Terpisah (2026/12)</option>
                  <option value="YYYY">Tahun Saja (2026)</option>
                  <option value="NONE">Tanpa Tanggal</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pemisah Utama (Prefix / Cabang)
                </label>
                <select
                  value={formData.separator_char}
                  onChange={(e) => setFormData({ ...formData, separator_char: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="/">Garis Miring (/)</option>
                  <option value="-">Strip (-)</option>
                  <option value=".">Titik (.)</option>
                  <option value="">Tanpa Pemisah</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pemisah Nomor Urut
                </label>
                <select
                  value={formData.seq_separator}
                  onChange={(e) => setFormData({ ...formData, seq_separator: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="-">Strip (-)</option>
                  <option value="/">Garis Miring (/)</option>
                  <option value=".">Titik (.)</option>
                  <option value="">Tanpa Pemisah</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Panjang Digit (2-8)
                </label>
                <input
                  type="number"
                  min="2"
                  max="8"
                  value={formData.digit_length}
                  onChange={(e) =>
                    setFormData({ ...formData, digit_length: Number(e.target.value) || 4 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Periode Reset
                </label>
                <select
                  value={formData.reset_period}
                  onChange={(e) => setFormData({ ...formData, reset_period: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                >
                  <option value="Tahunan">Tahunan</option>
                  <option value="Bulanan">Bulanan</option>
                  <option value="Tidak Reset">Tidak Reset</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={formData.include_branch}
                onChange={(e) => setFormData({ ...formData, include_branch: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                Sertakan <strong>Inisial Kota Cabang</strong> otomatis (contoh:{' '}
                <code className="font-mono font-bold text-indigo-700">JKT</code>,{' '}
                <code className="font-mono font-bold text-indigo-700">SBY</code>,{' '}
                <code className="font-mono font-bold text-indigo-700">LPG</code>)
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Simpan Format
              </button>
            </div>
          </form>
        </DraggableModal>
      )}
    </div>
  );
}
