import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Package,
  AlertTriangle,
  Boxes,
  Wallet,
  X,
} from 'lucide-react';
import { productService } from '../../services/productService';
import { unitService } from '../../services/unitService';
import { itemGroupService, itemSubgroupService } from '../../services/itemGroupService';
import { formatCurrency } from '../../utils/formatCurrency';
import { cn } from '../../utils/cn';

const EMPTY_FORM = {
  name: '',
  sku: '',
  group_id: '',
  subgroup_id: '',
  price: '',
  stock: '',
  unit_id: '',
  image: '',
  image_base64: '',
};

function generateAutoSku(groupId, subgroupId, groups, subgroups, products) {
  const group = groups.find((g) => String(g.id) === String(groupId));
  const subgroup = subgroups.find((s) => String(s.id) === String(subgroupId));
  if (!group || !subgroup) return '';

  const prefix = subgroup.code.startsWith(`${group.code}-`)
    ? subgroup.code
    : `${group.code}-${subgroup.code}`;

  const matchingSeqs = products
    .filter(
      (p) =>
        p.sku?.toUpperCase().startsWith(`${prefix}-`) ||
        (String(p.group_id) === String(groupId) && String(p.subgroup_id) === String(subgroupId))
    )
    .map((p) => {
      const m = p.sku?.match(/(\d+)$/);
      return m ? Number(m[1]) : 0;
    });

  const nextNum = (matchingSeqs.length > 0 ? Math.max(...matchingSeqs) : 0) + 1;
  return `${prefix}-${String(nextNum).padStart(3, '0')}`;
}

export default function ProductListPage() {
  const [products, setProducts] = useState([]);
  const [units, setUnits] = useState([]);
  const [groups, setGroups] = useState([]);
  const [subgroups, setSubgroups] = useState([]);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState('Semua');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    Promise.all([
      productService.getAll(),
      unitService.getAll(),
      itemGroupService.getAll(),
      itemSubgroupService.getAll(),
    ])
      .then(([prodData, unitData, groupData, subData]) => {
        setProducts(prodData);
        setUnits(unitData);
        setGroups(groupData);
        setSubgroups(subData);
      })
      .catch(() => toast.error('Gagal memuat master produk dari MySQL'));
  }, []);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchGroup = groupFilter === 'Semua' || String(p.group_id) === String(groupFilter);
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.group_name || '').toLowerCase().includes(q) ||
        (p.subgroup_name || '').toLowerCase().includes(q);
      return matchGroup && matchSearch;
    });
  }, [products, search, groupFilter]);

  const availableSubgroups = useMemo(
    () => subgroups.filter((s) => String(s.group_id) === String(formData.group_id)),
    [subgroups, formData.group_id]
  );

  const summary = useMemo(() => {
    const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStock = products.filter((p) => p.stock < 20).length;
    const totalValue = products.reduce((sum, p) => sum + p.price * p.stock, 0);
    return {
      totalProducts: products.length,
      totalStock,
      lowStock,
      totalValue,
    };
  }, [products]);

  const openAddModal = () => {
    setEditingProduct(null);
    const defaultUnit = units.find((u) => u.code === 'PCS') || units[0];
    const defaultGroup = groups[0];
    const defaultSub = defaultGroup
      ? subgroups.find((s) => String(s.group_id) === String(defaultGroup.id))
      : null;

    const autoSku =
      defaultGroup && defaultSub
        ? generateAutoSku(defaultGroup.id, defaultSub.id, groups, subgroups, products)
        : '';

    setFormData({
      ...EMPTY_FORM,
      group_id: defaultGroup ? String(defaultGroup.id) : '',
      subgroup_id: defaultSub ? String(defaultSub.id) : '',
      sku: autoSku,
      unit_id: defaultUnit ? String(defaultUnit.id) : '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      sku: product.sku,
      group_id: product.group_id ? String(product.group_id) : '',
      subgroup_id: product.subgroup_id ? String(product.subgroup_id) : '',
      price: String(product.price),
      stock: String(product.stock),
      unit_id: product.unit_id ? String(product.unit_id) : '',
      image: product.image || '',
      image_base64: '',
    });
    setIsModalOpen(true);
  };

  const handleGroupChange = (nextGroupId) => {
    const firstSub = subgroups.find((s) => String(s.group_id) === String(nextGroupId));
    const nextSubId = firstSub ? String(firstSub.id) : '';
    const nextSku =
      !editingProduct && nextGroupId && nextSubId
        ? generateAutoSku(nextGroupId, nextSubId, groups, subgroups, products)
        : formData.sku;

    setFormData((prev) => ({
      ...prev,
      group_id: nextGroupId,
      subgroup_id: nextSubId,
      sku: nextSku,
    }));
  };

  const handleSubgroupChange = (nextSubId) => {
    const nextSku =
      !editingProduct && formData.group_id && nextSubId
        ? generateAutoSku(formData.group_id, nextSubId, groups, subgroups, products)
        : formData.sku;

    setFormData((prev) => ({
      ...prev,
      subgroup_id: nextSubId,
      sku: nextSku,
    }));
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran gambar maksimal 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData((prev) => ({
        ...prev,
        image_base64: String(reader.result || ''),
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const price = Number(formData.price);
    const stock = Number(formData.stock);

    if (!formData.name.trim() || !formData.sku.trim()) {
      toast.error('Nama produk dan kode produk (SKU) wajib diisi');
      return;
    }
    if (!formData.group_id || !formData.subgroup_id) {
      toast.error('Kelompok barang dan sub kelompok barang wajib dipilih');
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      toast.error('Harga harus lebih dari 0');
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      toast.error('Stok tidak boleh negatif');
      return;
    }

    const selectedGroup = groups.find((g) => String(g.id) === String(formData.group_id));

    const payload = {
      name: formData.name.trim(),
      sku: formData.sku.trim().toUpperCase(),
      category: selectedGroup ? selectedGroup.name : 'Umum',
      group_id: Number(formData.group_id),
      subgroup_id: Number(formData.subgroup_id),
      price,
      stock,
      unit_id: formData.unit_id ? Number(formData.unit_id) : null,
      image: formData.image.trim() || null,
      image_base64: formData.image_base64 || null,
    };

    try {
      if (editingProduct) {
        const updated = await productService.update(editingProduct.id, payload);
        setProducts((prev) => prev.map((p) => (p.id === editingProduct.id ? updated : p)));
        toast.success(`Produk "${updated.name}" berhasil diperbarui di MySQL`);
      } else {
        const created = await productService.create(payload);
        setProducts((prev) => [created, ...prev]);
        toast.success(`Produk "${created.name}" (${created.sku}) berhasil disimpan ke MySQL`);
      }

      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingProduct(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan produk ke MySQL');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await productService.remove(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success(`Produk "${deleteTarget.name}" telah dihapus dari MySQL`);
      setDeleteTarget(null);
    } catch {
      toast.error('Gagal menghapus produk dari MySQL');
    }
  };

  const getStockBadge = (stock) => {
    if (stock === 0) {
      return { label: 'Habis', style: 'bg-rose-50 text-rose-700 ring-rose-600/20' };
    }
    if (stock < 20) {
      return { label: 'Menipis', style: 'bg-amber-50 text-amber-700 ring-amber-600/20' };
    }
    return { label: 'Tersedia', style: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Master Produk</h2>
          <p className="text-sm text-slate-500">
            Kelola katalog barang, kelompok &amp; sub kelompok, satuan terkecil, serta stok toko.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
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
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalProducts}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Total Unit Stok</span>
            <div className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Boxes className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">{summary.totalStock}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Stok Menipis (&lt;20)</span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">{summary.lowStock}</p>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Nilai Inventori</span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {formatCurrency(summary.totalValue)}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk, SKU, kelompok, atau sub kelompok..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setGroupFilter('Semua')}
            className={cn(
              'rounded-lg px-3 py-1.5 text-xs font-medium transition',
              groupFilter === 'Semua'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            )}
          >
            Semua
          </button>
          {groups.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setGroupFilter(String(g.id))}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition',
                String(groupFilter) === String(g.id)
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>

      {/* Product Table */}
      <div className="overflow-hidden rounded-xl border border-surface-border bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 font-medium">Kode Produk</th>
                <th className="px-5 py-3.5 font-medium">Nama Produk</th>
                <th className="px-5 py-3.5 font-medium">Kelompok &amp; Sub Kelompok</th>
                <th className="px-5 py-3.5 text-center font-medium">Satuan Terkecil</th>
                <th className="px-5 py-3.5 text-right font-medium">Harga</th>
                <th className="px-5 py-3.5 text-center font-medium">Stok</th>
                <th className="px-5 py-3.5 text-center font-medium">Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filteredProducts.map((product) => {
                const badge = getStockBadge(product.stock);
                return (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-bold text-brand-700">
                      {product.sku}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-900">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 object-cover"
                        />
                        <span>{product.name}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="text-xs font-semibold text-slate-800">
                        {product.group_name || product.category || '-'}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {product.subgroup_name || '-'}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center">
                      <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                        {product.unit_code || 'PCS'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                      {formatCurrency(product.price)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-center font-medium text-slate-700">
                      {product.stock} {product.unit_code || 'PCS'}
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
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-brand-50 hover:text-brand-600"
                          title="Edit Produk"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                          title="Hapus Produk"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                    Tidak ada produk yang cocok dengan pencarian Anda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Kelompok & Sub Kelompok */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kelompok Barang
                  </label>
                  <select
                    required
                    value={formData.group_id}
                    onChange={(e) => handleGroupChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  >
                    <option value="">-- Pilih Kelompok --</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.code} - {g.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Sub Kelompok Barang
                  </label>
                  <select
                    required
                    value={formData.subgroup_id}
                    onChange={(e) => handleSubgroupChange(e.target.value)}
                    disabled={!formData.group_id}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 disabled:bg-slate-100"
                  >
                    <option value="">-- Pilih Sub Kelompok --</option>
                    {availableSubgroups.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Kode Produk Auto-Generate & Nama */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Kode Produk (Auto)
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="ELK-AUD-001"
                    className="w-full rounded-lg border border-slate-200 bg-brand-50/50 px-3 py-2 font-mono text-xs font-bold uppercase text-brand-700 outline-none focus:border-brand-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Mouse Wireless Silent"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Harga Jual (Rp)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="250000"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Stok</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="25"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Satuan Terkecil (Base Unit)
                </label>
                <select
                  required
                  value={formData.unit_id}
                  onChange={(e) => setFormData({ ...formData, unit_id: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value="">-- Pilih Satuan Terkecil --</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} - {u.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-400">
                  Satuan stok terkecil di gudang &amp; kasir. Transaksi Purchase Order akan
                  menggunakan satuan konversi.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Upload Foto Produk (Disimpan Binary ke MySQL)
                </label>
                <div className="flex items-center gap-3">
                  {(formData.image_base64 || formData.image) && (
                    <img
                      src={formData.image_base64 || formData.image}
                      alt="Preview"
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                  />
                </div>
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
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {editingProduct ? 'Simpan Perubahan' : 'Tambah Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Hapus Produk?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Apakah Anda yakin ingin menghapus{' '}
              <span className="font-semibold text-slate-900">{deleteTarget.name}</span>? Tindakan
              ini tidak dapat dibatalkan.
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
