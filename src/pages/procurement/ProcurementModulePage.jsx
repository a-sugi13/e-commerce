import { ClipboardList } from 'lucide-react';

export default function ProcurementModulePage({ section, title, description }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Pengadaan &rsaquo; {section}
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{description}</p>
      </div>

      <div className="rounded-xl border border-surface-border bg-surface p-10 text-center shadow-card">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <ClipboardList className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">Modul {title} Siap Dibangun</h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          Halaman dan navigasi untuk <strong>{title}</strong> sudah terhubung. Anda dapat mulai
          menambahkan tabel, form transaksi, dan integrasi MySQL di sini.
        </p>
      </div>
    </div>
  );
}
