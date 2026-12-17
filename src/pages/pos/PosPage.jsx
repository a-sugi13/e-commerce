import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  CreditCard,
  Banknote,
  QrCode,
  Building2,
  CheckCircle2,
  Printer,
  X,
} from 'lucide-react';
import { productService } from '../../services/productService';
import { transactionService } from '../../services/transactionService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const CATEGORIES = ['Semua', 'Elektronik', 'Fashion', 'Makanan & Minuman', 'Aksesoris'];

const PAYMENT_METHODS = [
  { id: 'QRIS', label: 'QRIS', icon: QrCode },
  { id: 'Tunai', label: 'Tunai', icon: Banknote },
  { id: 'Transfer Bank', label: 'Transfer', icon: Building2 },
  { id: 'Kartu Debit', label: 'Debit', icon: CreditCard },
];

const TAX_RATE = 0.11;

export default function PosPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [cart, setCart] = useState([]);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [cashReceived, setCashReceived] = useState('');
  const [invoiceSeq, setInvoiceSeq] = useState(892);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    productService
      .getAll()
      .then(setProducts)
      .catch(() => toast.error('Gagal memuat katalog produk dari MySQL'));
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ['Semua', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = selectedCategory === 'Semua' || product.category === selectedCategory;
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) {
          toast.error(`Stok ${product.name} tidak mencukupi`);
          return prev;
        }
        return prev.map((item) => (item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== productId) return item;
          const nextQty = item.qty + delta;
          if (nextQty > item.stock) {
            toast.error(`Maksimal stok tersedia: ${item.stock}`);
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountPercent(0);
    setCashReceived('');
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const discountAmount = Math.round((subtotal * Math.min(Math.max(discountPercent, 0), 100)) / 100);
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = Math.round(taxableAmount * TAX_RATE);
  const grandTotal = taxableAmount + taxAmount;
  const numericCash = Number(cashReceived) || 0;
  const changeAmount = paymentMethod === 'Tunai' ? Math.max(numericCash - grandTotal, 0) : 0;

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Keranjang masih kosong');
      return;
    }
    if (paymentMethod === 'Tunai' && numericCash < grandTotal) {
      toast.error('Nominal uang tunai kurang dari total pembayaran');
      return;
    }

    const now = new Date();
    const invoiceId = `INV-${now.getFullYear()}-${String(invoiceSeq).padStart(4, '0')}`;

    try {
      await transactionService.create({
        invoice_number: invoiceId,
        customer_name: 'Pelanggan Umum',
        subtotal,
        discount_percent: discountPercent,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total: grandTotal,
        payment_method: paymentMethod,
        items: cart.map((item) => ({
          product_id: item.id,
          name: item.name,
          qty: item.qty,
          price: item.price,
        })),
      });

      setInvoiceSeq((prev) => prev + 1);
      setReceipt({
        id: invoiceId,
        date: now.toISOString(),
        items: cart,
        subtotal,
        discountPercent,
        discountAmount,
        taxAmount,
        grandTotal,
        paymentMethod,
        cashReceived: paymentMethod === 'Tunai' ? numericCash : grandTotal,
        changeAmount,
      });

      const refreshedProducts = await productService.getAll();
      setProducts(refreshedProducts);

      toast.success(`Transaksi ${invoiceId} tersimpan ke MySQL & stok diperbarui!`);
      clearCart();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal menyimpan transaksi ke MySQL');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Product Catalog */}
      <div className="space-y-4 lg:col-span-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Menu Utama &rsaquo; Penjualan
          </p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Penjualan</h2>
          <p className="text-sm text-slate-500">Pilih produk untuk ditambahkan ke keranjang.</p>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col gap-3 rounded-xl border border-surface-border bg-surface p-4 shadow-card">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama produk atau kode SKU..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-xs font-medium transition',
                  selectedCategory === category
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                )}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredProducts.map((product) => {
            const inCart = cart.find((item) => item.id === product.id);
            return (
              <button
                key={product.id}
                type="button"
                onClick={() => addToCart(product)}
                className="group flex flex-col justify-between overflow-hidden rounded-xl border border-surface-border bg-surface text-left shadow-card transition hover:border-brand-300 hover:shadow-md"
              >
                <div>
                  <div className="relative h-36 w-full overflow-hidden bg-slate-100">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-sky-50 text-brand-500">
                        <ShoppingCart className="h-8 w-8 opacity-40" />
                        {product.drug_class && (
                          <span className="mt-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                            {product.drug_class}
                          </span>
                        )}
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-sm">
                      {product.sku}
                    </span>
                    <span className="absolute right-2.5 top-2.5 rounded-md bg-slate-900/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                      Stok: {product.stock} {product.unit_code || 'PCS'}
                    </span>
                  </div>
                  <div className="p-4 pb-0">
                    <h3 className="font-semibold text-slate-900 group-hover:text-brand-600">
                      {product.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">{product.category}</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <span className="text-base font-bold text-brand-600">
                    {formatCurrency(product.price)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                    <Plus className="h-3.5 w-3.5" />
                    {inCart ? `${inCart.qty} di keranjang` : 'Tambah'}
                  </span>
                </div>
              </button>
            );
          })}

          {filteredProducts.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-surface p-10 text-center text-sm text-slate-500">
              Produk tidak ditemukan. Coba kata kunci atau kategori lain.
            </div>
          )}
        </div>
      </div>

      {/* Right: Cart & Checkout */}
      <div className="lg:col-span-4">
        <div className="sticky top-6 flex flex-col rounded-xl border border-surface-border bg-surface shadow-card">
          <div className="flex items-center justify-between border-b border-surface-border px-5 py-4">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-brand-600" />
              <h3 className="font-semibold text-slate-900">Keranjang Belanja</h3>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-rose-600 hover:text-rose-700"
              >
                Kosongkan
              </button>
            )}
          </div>

          {/* Cart Items */}
          <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto px-5">
            {cart.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Belum ada produk dipilih.
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3.5">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{item.name}</p>
                    <p className="text-xs text-slate-500">
                      {formatCurrency(item.price)} &times; {item.qty}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-semibold text-slate-800">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="ml-1 rounded-md p-1 text-rose-500 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Summary & Payment */}
          <div className="space-y-4 border-t border-surface-border bg-slate-50/70 p-5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor="discount" className="text-slate-600">
                Diskon (%)
              </label>
              <input
                id="discount"
                type="number"
                min="0"
                max="100"
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
                className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right text-sm font-medium text-slate-800 outline-none focus:border-brand-500"
              />
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Diskon ({discountPercent}%)</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>PPN (11%)</span>
                <span>{formatCurrency(taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Total Bayar</span>
                <span className="text-brand-600">{formatCurrency(grandTotal)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Metode Pembayaran
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition',
                      paymentMethod === id
                        ? 'border-brand-600 bg-brand-50 text-brand-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'Tunai' && (
              <div className="space-y-2">
                <label htmlFor="cash" className="block text-xs font-medium text-slate-600">
                  Uang Diterima (Rp)
                </label>
                <input
                  id="cash"
                  type="number"
                  min="0"
                  placeholder="Masukkan nominal tunai..."
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-brand-500"
                />
                {numericCash >= grandTotal && grandTotal > 0 && (
                  <div className="flex justify-between text-xs font-semibold text-emerald-700">
                    <span>Kembalian</span>
                    <span>{formatCurrency(changeAmount)}</span>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="w-full rounded-lg bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Proses Pembayaran
            </button>
          </div>
        </div>
      </div>

      {/* Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
                <h3 className="text-lg font-bold text-slate-900">Pembayaran Berhasil</h3>
              </div>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-1 border-b border-dashed border-slate-200 pb-4 text-xs text-slate-500">
              <p>
                No. Invoice: <span className="font-semibold text-slate-800">{receipt.id}</span>
              </p>
              <p>Tanggal: {formatDate(receipt.date, 'dd MMM yyyy, HH:mm')}</p>
              <p>Metode: {receipt.paymentMethod}</p>
            </div>

            <div className="my-4 max-h-48 space-y-2 overflow-y-auto text-sm">
              {receipt.items.map((item) => (
                <div key={item.id} className="flex justify-between">
                  <span className="text-slate-700">
                    {item.name} &times; {item.qty}
                  </span>
                  <span className="font-medium text-slate-900">
                    {formatCurrency(item.price * item.qty)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-t border-dashed border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatCurrency(receipt.subtotal)}</span>
              </div>
              {receipt.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Diskon ({receipt.discountPercent}%)</span>
                  <span>-{formatCurrency(receipt.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500">
                <span>PPN (11%)</span>
                <span>{formatCurrency(receipt.taxAmount)}</span>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{formatCurrency(receipt.grandTotal)}</span>
              </div>
              {receipt.paymentMethod === 'Tunai' && (
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Kembalian</span>
                  <span>{formatCurrency(receipt.changeAmount)}</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Cetak Struk
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="flex-1 rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Transaksi Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
