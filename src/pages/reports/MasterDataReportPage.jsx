import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Printer, Search, Package, Building2, Users } from 'lucide-react';
import { productService } from '../../services/productService';
import { supplierService } from '../../services/supplierService';
import { customerService } from '../../services/customerService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';

const CONFIG = {
  products: {
    title: 'Laporan Daftar Produk',
    subtitle: 'Daftar lengkap master produk, kelompok barang, satuan terkecil, harga, dan stok.',
    icon: Package,
    filename: 'laporan-daftar-produk.csv',
  },
  suppliers: {
    title: 'Laporan Daftar Supplier',
    subtitle: 'Daftar lengkap supplier/vendor beserta kontak PIC, rekening bank, NPWP, dan pajak.',
    icon: Building2,
    filename: 'laporan-daftar-supplier.csv',
  },
  customers: {
    title: 'Laporan Daftar Pelanggan',
    subtitle: 'Daftar lengkap pelanggan toko beserta segmen loyalitas dan total transaksi.',
    icon: Users,
    filename: 'laporan-daftar-pelanggan.csv',
  },
};

export default function MasterDataReportPage({ type = 'products' }) {
  const meta = CONFIG[type] || CONFIG.products;
  const Icon = meta.icon;

  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetcher =
      type === 'products'
        ? productService.getAll()
        : type === 'suppliers'
          ? supplierService.getAll()
          : customerService.getAll();

    fetcher.then(setRows).catch(() => toast.error(`Gagal memuat data ${meta.title} dari MySQL`));
  }, [type, meta.title]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  }, [rows, search]);

  const getTableData = () => {
    if (type === 'products') {
      return {
        headers: ['Kode SKU', 'Nama Produk', 'Kelompok', 'Sub Kelompok', 'Satuan', 'Harga', 'Stok'],
        body: filteredRows.map((p) => [
          p.sku,
          p.name,
          p.group_name || p.category || '-',
          p.subgroup_name || '-',
          p.unit_code || 'PCS',
          formatCurrency(p.price),
          `${p.stock} ${p.unit_code || 'PCS'}`,
        ]),
        rawBody: filteredRows.map((p) => [
          p.sku,
          `"${p.name}"`,
          `"${p.group_name || p.category || '-'}"`,
          `"${p.subgroup_name || '-'}"`,
          p.unit_code || 'PCS',
          p.price,
          p.stock,
        ]),
      };
    }

    if (type === 'suppliers') {
      return {
        headers: [
          'Kode',
          'Nama Supplier',
          'PIC',
          'Telepon',
          'Rekening Bank',
          'NPWP',
          'Pajak',
          'Status',
        ],
        body: filteredRows.map((s) => [
          s.code,
          s.name,
          s.contact_person || '-',
          s.phone || '-',
          s.bank_account || '-',
          s.npwp || '-',
          s.tax_percent && Number(s.tax_percent) > 0 ? `PPN ${Number(s.tax_percent)}%` : 'Non-PPN',
          s.status,
        ]),
        rawBody: filteredRows.map((s) => [
          s.code,
          `"${s.name}"`,
          `"${s.contact_person || '-'}"`,
          `"${s.phone || '-'}"`,
          `"${s.bank_account || '-'}"`,
          `"${s.npwp || '-'}"`,
          s.tax_percent && Number(s.tax_percent) > 0 ? `${Number(s.tax_percent)}%` : 'Non-PPN',
          s.status,
        ]),
      };
    }

    return {
      headers: [
        'Kode',
        'Nama Pelanggan',
        'Email',
        'Telepon',
        'Kota',
        'Segmen',
        'Pesanan',
        'Total Belanja',
      ],
      body: filteredRows.map((c) => [
        c.code || c.id,
        c.name,
        c.email,
        c.phone || '-',
        c.city || '-',
        c.segment,
        String(c.totalOrders ?? 0),
        formatCurrency(c.totalSpent ?? 0),
      ]),
      rawBody: filteredRows.map((c) => [
        c.code || c.id,
        `"${c.name}"`,
        c.email,
        `"${c.phone || '-'}"`,
        `"${c.city || '-'}"`,
        c.segment,
        c.totalOrders ?? 0,
        c.totalSpent ?? 0,
      ]),
    };
  };

  const tableData = getTableData();
  const pagination = usePagination(tableData.body, 25);

  const handleExportCsv = () => {
    const csv = [tableData.headers, ...tableData.rawBody].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', meta.filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`${meta.filename} berhasil diunduh!`);
  };

  const handleExportPdf = () => {
    const printWin = window.open('', '_blank', 'width=1024,height=720');
    if (!printWin) {
      window.print();
      return;
    }

    const headerCells = tableData.headers
      .map(
        (h) =>
          `<th style="border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;text-align:left;font-size:11px;">${h}</th>`
      )
      .join('');
    const bodyRows = tableData.body
      .map(
        (row) =>
          `<tr>${row
            .map(
              (cell) =>
                `<td style="border:1px solid #e2e8f0;padding:7px 8px;font-size:11px;">${cell}</td>`
            )
            .join('')}</tr>`
      )
      .join('');

    printWin.document.write(`
      <!doctype html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>${meta.title}</title>
          <style>
            body { font-family: Inter, Arial, sans-serif; color: #0f172a; padding: 24px; }
            h1 { margin: 0 0 4px 0; font-size: 18px; }
            p { margin: 0 0 16px 0; font-size: 12px; color: #475569; }
            table { width: 100%; border-collapse: collapse; }
          </style>
        </head>
        <body>
          <h1>${meta.title}</h1>
          <p>SIS Penjualan Modern &bull; Dicetak pada: ${formatDate(new Date(), 'dd MMM yyyy, HH:mm')} &bull; Total Data: ${filteredRows.length}</p>
          <table>
            <thead><tr>${headerCells}</tr></thead>
            <tbody>${bodyRows}</tbody>
          </table>
          <script>window.onload = function () { window.print(); };</script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Laporan &rsaquo; Laporan Master Data
          </p>
          <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
            <Icon className="h-6 w-6 text-brand-600" />
            {meta.title}
          </h2>
          <p className="text-sm text-slate-500">{meta.subtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Printer className="h-4 w-4" />
            Cetak / PDF
          </button>
        </div>
      </div>

      {/* Search & Count */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Cari data di ${meta.title}...`}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
        <span className="text-xs font-semibold text-slate-500">
          Menampilkan {filteredRows.length} dari {rows.length} data
        </span>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                {tableData.headers.map((h) => (
                  <th key={h} className="whitespace-nowrap px-4 py-3.5 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="whitespace-nowrap px-4 py-3 text-xs text-slate-700 first:font-mono first:font-bold first:text-brand-700"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
              {tableData.body.length === 0 && (
                <tr>
                  <td
                    colSpan={tableData.headers.length}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    Tidak ada data yang sesuai dengan pencarian.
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
    </div>
  );
}
