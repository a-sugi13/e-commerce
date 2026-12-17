import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShoppingBag,
  Search,
  Plus,
  Minus,
  Trash2,
  LogOut,
  Package,
  ClipboardList,
  X,
  CheckCircle2,
} from 'lucide-react';
import api from '../../services/api';
import { productService } from '../../services/productService';
import { formatCurrency } from '../../utils/formatCurrency';
import { formatDate } from '../../utils/formatDate';
import { cn } from '../../utils/cn';

const MEMBER_STORAGE_KEY = 'apotek_member_session';

const ORDER_STATUS_STYLES = {
  'Menunggu Konfirmasi': 'bg-amber-100 text-amber-800',
  Diproses: 'bg-sky-100 text-sky-800',
  Selesai: 'bg-emerald-100 text-emerald-800',
  Dibatalkan: 'bg-rose-100 text-rose-800',
};

export default function MemberShopPage() {
  const navigate = useNavigate();
  const [member] = useState(() => {
    try {
      const saved = localStorage.getItem(MEMBER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [tab, setTab] = useState('catalog');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState('Ambil di Apotek');
  const [paymentMethod, setPaymentMethod] = useState('Tunai / COD');
  const [deliveryAddress, setDeliveryAddress] = useState(member?.address || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!member) {
      navigate('/member/login', { replace: true });
      return;
    }
    productService
      .getAll()
      .then((data) => setProducts(data.filter((p) => Number(p.price) > 0)))
      .catch(() => toast.error('Gagal memuat katalog produk'));
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadOrders = () => {
    if (!member) return;
    api
      .get('/member/orders', { params: { customer_id: member.id } })
      .then(({ data }) => setOrders(Array.isArray(data) ? data : []))
      .catch(() => {});
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 60);
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q) ||
          (p.group_name || '').toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [products, search]);

  const addToCart = (product) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.product_id === product.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          unit_code: product.unit_code || 'PCS',
          price: Number(product.price),
          qty: 1,
        },
      ];
    });
    toast.success(`${product.name} ditambahkan ke keranjang`);
  };

  const updateCartQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.product_id === productId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, c) => sum + c.qty * c.price, 0),
    [cart]
  );
  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.qty, 0), [cart]);

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (deliveryMethod === 'Kirim ke Alamat' && !deliveryAddress.trim()) {
      toast.error('Alamat pengiriman wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/member/orders', {
        customer_id: member.id,
        delivery_method: deliveryMethod,
        payment_method: paymentMethod,
        delivery_address: deliveryMethod === 'Kirim ke Alamat' ? deliveryAddress.trim() : null,
        notes: notes.trim(),
        items: cart,
      });
      toast.success(`Pesanan ${data.order_number} berhasil dikirim ke Apotek!`);
      setCart([]);
      setNotes('');
      setIsCartOpen(false);
      setTab('orders');
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Gagal membuat pesanan');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(MEMBER_STORAGE_KEY);
    navigate('/member/login', { replace: true });
  };

  if (!member) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-24">
      {/* Top Mobile Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-indigo-900 via-teal-800 to-emerald-700 px-4 py-3.5 text-white shadow-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo-farmasi.jpg"
              alt="Logo Farmasi"
              className="h-9 w-9 rounded-xl object-cover ring-2 ring-white/30"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{member.name}</p>
              <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                <CheckCircle2 className="h-3 w-3" />
                {member.member_code || 'Member Aktif'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white backdrop-blur-xs hover:bg-white/25"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Keranjang</span>
              {cartCount > 0 && (
                <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="rounded-xl bg-white/10 p-2 text-white hover:bg-rose-500/40"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 p-4">
        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition',
              tab === 'catalog'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            <Package className="h-4 w-4" />
            Katalog Produk
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('orders');
              loadOrders();
            }}
            className={cn(
              'flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition',
              tab === 'orders'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-50'
            )}
          >
            <ClipboardList className="h-4 w-4" />
            Pesanan Saya ({orders.length})
          </button>
        </div>

        {tab === 'catalog' ? (
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama obat, vitamin, atau perlengkapan bayi..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm shadow-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="relative h-32 w-full bg-slate-100">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 text-emerald-500/60">
                          <Package className="h-10 w-10" />
                        </div>
                      )}
                      <span className="absolute right-2 top-2 rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 shadow-xs backdrop-blur-xs">
                        {p.unit_code || 'PCS'}
                      </span>
                    </div>

                    <div className="p-3 pb-0">
                      <p className="truncate text-[10px] font-semibold text-slate-400">
                        {p.group_name || 'Produk'}
                      </p>
                      <h3 className="mt-0.5 line-clamp-2 text-xs font-bold text-slate-900">
                        {p.name}
                      </h3>
                      <p className="mt-1.5 text-sm font-extrabold text-emerald-700">
                        {formatCurrency(p.price)}
                      </p>
                    </div>
                  </div>

                  <div className="p-3 pt-2.5">
                    <button
                      type="button"
                      onClick={() => addToCart(p)}
                      className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-50 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand-700">
                      {ord.order_number}
                    </span>
                    <p className="text-[11px] text-slate-400">
                      {formatDate(ord.created_at, 'dd MMM yyyy HH:mm')} &bull; {ord.delivery_method}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      ORDER_STATUS_STYLES[ord.status] || 'bg-slate-100 text-slate-700'
                    )}
                  >
                    {ord.status}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex justify-between">
                      <span>
                        {it.product_name} ({it.qty} {it.unit_code})
                      </span>
                      <span className="font-semibold text-slate-800">
                        {formatCurrency(it.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex justify-between border-t border-slate-100 pt-2 text-xs font-bold text-slate-900">
                  <span>Total Pesanan</span>
                  <span className="text-emerald-700">{formatCurrency(ord.total_amount)}</span>
                </div>
              </div>
            ))}

            {orders.length === 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
                Belum ada riwayat pesanan. Yuk mulai pilih produk di tab Katalog!
              </div>
            )}
          </div>
        )}
      </main>

      {/* Floating Checkout Bar (Mobile Friendly) */}
      {cartCount > 0 && !isCartOpen && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">{cartCount} item di keranjang</p>
              <p className="text-base font-extrabold text-emerald-700">
                {formatCurrency(cartTotal)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:bg-emerald-700"
            >
              <ShoppingBag className="h-4 w-4" />
              Checkout Sekarang
            </button>
          </div>
        </div>
      )}

      {/* Cart Checkout Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Keranjang Belanja ({cartCount})</h3>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">Keranjang masih kosong.</p>
            ) : (
              <form onSubmit={handleCheckout} className="mt-4 space-y-4">
                <div className="space-y-2.5">
                  {cart.map((c) => (
                    <div
                      key={c.product_id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-slate-900">{c.product_name}</p>
                        <p className="text-emerald-700">{formatCurrency(c.price)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.product_id, -1)}
                          className="rounded-md border border-slate-200 bg-white p-1"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-bold">{c.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.product_id, 1)}
                          className="rounded-md border border-slate-200 bg-white p-1"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.product_id, -c.qty)}
                          className="ml-1 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Metode Pengambilan
                  </label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-emerald-500"
                  >
                    <option value="Ambil di Apotek">Ambil di Apotek</option>
                    <option value="Kirim ke Alamat">Kirim ke Alamat</option>
                  </select>
                </div>

                {deliveryMethod === 'Kirim ke Alamat' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Alamat Pengiriman
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:border-emerald-500"
                  >
                    <option value="Tunai / COD">Tunai di Kasir / COD</option>
                    <option value="Transfer Bank">Transfer Bank (BCA / Mandiri)</option>
                    <option value="QRIS">QRIS Apotek</option>
                  </select>
                  {paymentMethod === 'Transfer Bank' && (
                    <div className="mt-2 rounded-xl border border-sky-200 bg-sky-50 p-2.5 text-[11px] text-sky-900">
                      Transfer ke <strong>BCA 123-456-7890</strong> a.n.{' '}
                      <strong>PT. Nisa Farma Group</strong>. Konfirmasi bukti transfer ke WA Apotek
                      setelah checkout.
                    </div>
                  )}
                  {paymentMethod === 'QRIS' && (
                    <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-[11px] text-emerald-900">
                      Pembayaran via <strong>QRIS Apotek Nisa Farma</strong>. Kode QRIS akan
                      dikirimkan oleh kasir melalui WhatsApp setelah pesanan dikonfirmasi.
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Catatan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="cth: Tolong siapkan sebelum jam 5 sore"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold">
                  <span>Total Pembayaran</span>
                  <span className="text-emerald-700">{formatCurrency(cartTotal)}</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md hover:bg-emerald-700 disabled:opacity-60"
                >
                  {submitting ? 'Mengirim Pesanan...' : 'Kirim Pesanan ke Apotek'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
