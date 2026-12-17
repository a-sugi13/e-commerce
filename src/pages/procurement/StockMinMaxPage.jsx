import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  SlidersHorizontal,
  Package,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  X,
} from 'lucide-react';
import { productService } from '../../services/productService';
import Pagination from '../../components/ui/Pagination';
import { usePagination } from '../../hooks/usePagination';
import { cn } from '../../utils/cn';

function getStockStatus(stock, minStock, maxStock) {
  if (stock < minStock) {
    return {
      key: 'Perlu Restock',
      label: 'Perlu Restock',
      style: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    };
  }
  if (stock > maxStock) {
    return {
      key: 'Overstock',
      label: 'Overstock',
      style: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    };
  }
  return {
    key: 'Normal',
    label: 'Normal',
    style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  };
}

export default function StockMinMaxPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [editingProduct, setEditingProduct] = useState(null);
  const [minStock, setMinStock] = useState('');
  const [maxStock, setMaxStock] = useState('');

  useEffect(() => {
    productService
      .getAll()
      .then(setProducts)
      .catch(() => toast.error('Gagal memuat data stok produk dari MySQL'));
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const st = getStockStatus(p.stock, p.min_stock, p.max_stock).key;
      const matchStatus = statusFilter === 'Semua' || st === statusFilter;
      const q = search.trim().toLowerCase();
      const matchSearch = !q || p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [products, search, statusFilter]);

  const pagination = usePagination(filteredProducts, 15);

  const summary = useMemo(() => {
    let restock = 0;
    let normal = 0;
    let overstock = 0;
    for (const p of products) {
      const st = getStockStatus(p.stock, p.min_stock, p.max_stock).key;
      if (st === 'Perlu Restock') restock++;
      else if (st === 'Overstock') overstock++;
      else normal++;
    }
    return { total: products.length, restock, normal, overstock };
  }, [products]);

  const openEditModal = (product) => {
    setEditingProduct(product);
    setMinStock(String(product.min_stock ?? 10));
    setMaxStock(String(product.max_stock ?? 100));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const minVal = Number(minStock);
    const maxVal = Number(maxStock);

    if (Number.isNaN(minVal) || Number.isNaN(maxVal) || minVal < 0) {
      toast.error('Nilai batas stok tidak valid');
      return;
    }
    if (maxVal < minVal) {
      toast.error('Maximum stok tidak boleh lebih kecil dari Minimum stok');
      return;
    }

    try {
      const updated = await productService.updateStockLimits(editingProduct.id, {
        min_stock: minVal,
        max_stock: maxVal,
      });
      setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? updated : p)));
      toast.success(`Batas Min/Max stok "${updated.name}" diperbarui di MySQL`);
      setEditingProduct(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan batas Min/Max stok');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
          Pengadaan &rsaquo; Setup
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900">Minimum &amp; Maximum Stok</h2>
        <p className="text-sm text-slate-500">
          Atur batas stok minimum (peringatan restock) dan maksimum gudang untuk setiap produk.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Produk</span>
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.total}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Perlu Restock</span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-rose-600">{summary.restock}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Stok Normal</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-emerald-600">{summary.normal}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Overstock</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.overstock}</p>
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
            placeholder="Cari kode produk atau nama barang..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {['Semua', 'Perlu Restock', 'Normal', 'Overstock'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                statusFilter === st
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Kode Produk</th>
                <th className="px-5 py-3.5 font-medium">Nama Produk</th>
                <th className="px-5 py-3.5 text-center font-medium">Stok Saat Ini</th>
                <th className="px-5 py-3.5 text-center font-medium">Min Stok</th>
                <th className="px-5 py-3.5 text-center font-medium">Max Stok</th>
                <th className="px-5 py-3.5 text-center font-medium">Rekomendasi Order</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {pagination.paginatedItems.map((product) => {
                const badge = getStockStatus(product.stock, product.min_stock, product.max_stock);
                const reorderQty =
                  product.stock < product.min_stock
                    ? Math.max(product.max_stock - product.stock, 0)
                    : 0;

                return (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                      {product.sku}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900">
                      {product.name}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-bold text-slate-900">
                      {product.stock} {product.unit_code || 'PCS'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-medium text-rose-600">
                      {product.min_stock} {product.unit_code || 'PCS'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-medium text-emerald-700">
                      {product.max_stock} {product.unit_code || 'PCS'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center text-xs font-semibold text-slate-700">
                      {reorderQty > 0 ? `+${reorderQty} ${product.unit_code || 'PCS'}` : '-'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
                          badge.style
                        )}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Atur Min/Max
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada produk yang cocok dengan filter.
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

      {/* Edit Min/Max Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Atur Minimum &amp; Maximum Stok
                </h3>
                <p className="text-xs text-slate-500">
                  {editingProduct.sku} &mdash; {editingProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                Stok saat ini:{' '}
                <strong className="text-slate-900">
                  {editingProduct.stock} {editingProduct.unit_code || 'PCS'}
                </strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Minimum Stok ({editingProduct.unit_code || 'PCS'})
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Maximum Stok ({editingProduct.unit_code || 'PCS'})
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={maxStock}
                    onChange={(e) => setMaxStock(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Simpan Batas Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
