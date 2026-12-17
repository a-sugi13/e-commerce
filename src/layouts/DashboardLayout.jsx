import { useState } from 'react';
import { Outlet, NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  Users,
  BarChart3,
  ShieldCheck,
  Settings,
  Menu,
  X,
  Store,
  Calendar,
  Truck,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../utils/cn';
import { formatDate } from '../utils/formatDate';

const topNavItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'Kasir (POS)', icon: ShoppingCart },
  { to: '/products', label: 'Produk', icon: Package },
];

const bottomNavItems = [
  { to: '/transactions', label: 'Transaksi', icon: Receipt },
  { to: '/customers', label: 'Pelanggan', icon: Users },
  { to: '/reports', label: 'Laporan', icon: BarChart3 },
  { to: '/users', label: 'Pengguna', icon: ShieldCheck },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
];

const procurementTree = [
  {
    key: 'setup',
    label: 'Setup',
    children: [
      { to: '/procurement/setup/item-groups', label: 'Kelompok Barang' },
      { to: '/procurement/setup/item-subgroups', label: 'Sub Kelompok Barang' },
      { to: '/procurement/setup/master-items', label: 'Master Barang' },
      { to: '/procurement/setup/units', label: 'Satuan Barang' },
      { to: '/procurement/setup/unit-conversions', label: 'Konversi Satuan' },
      { to: '/procurement/setup/suppliers', label: 'Supplier' },
    ],
  },
  {
    key: 'transaksi',
    label: 'Transaksi',
    children: [
      { to: '/procurement/transactions/purchase-request', label: 'Purchase Request' },
      { to: '/procurement/transactions/purchase-order', label: 'Purchase Order' },
      { to: '/procurement/transactions/return-po', label: 'Return PO' },
    ],
  },
  {
    key: 'gudang',
    label: 'Gudang',
    children: [
      { to: '/procurement/warehouse/goods-receipt', label: 'Penerimaan Barang' },
      {
        key: 'mutasi',
        label: 'Mutasi',
        children: [
          { to: '/procurement/warehouse/mutation-in', label: 'Mutasi Masuk' },
          { to: '/procurement/warehouse/mutation-out', label: 'Mutasi Keluar' },
        ],
      },
    ],
  },
];

export default function DashboardLayout() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenus, setOpenMenus] = useState({
    pengadaan: location.pathname.startsWith('/procurement'),
    setup: true,
    transaksi: true,
    gudang: true,
    mutasi: true,
  });

  const toggleMenu = (key) => {
    setOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderNavLink = ({ to, label, icon: Icon }) => (
    <NavLink
      key={to}
      to={to}
      end={to === '/'}
      onClick={() => setMobileOpen(false)}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
          isActive
            ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
            : 'text-slate-300 hover:bg-white/10 hover:text-white'
        )
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </NavLink>
  );

  const sidebarContent = (
    <>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 text-white shadow-lg shadow-brand-600/30">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight text-white">SIS Penjualan</span>
            <span className="block text-[11px] text-indigo-300/80">Modern Retail POS</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-indigo-300/60">
          Menu Utama
        </p>

        {topNavItems.map(renderNavLink)}

        {/* Menu Pengadaan (Multi-level Accordion) */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => toggleMenu('pengadaan')}
            className={cn(
              'flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
              location.pathname.startsWith('/procurement')
                ? 'bg-white/10 text-white'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            )}
          >
            <span className="flex items-center gap-3">
              <Truck className="h-4 w-4 shrink-0 text-indigo-300" />
              <span>Pengadaan</span>
            </span>
            {openMenus.pengadaan ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronRight className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {openMenus.pengadaan && (
            <div className="mt-1 space-y-1 border-l border-white/10 pl-3 ml-5">
              {procurementTree.map((group) => (
                <div key={group.key}>
                  <button
                    type="button"
                    onClick={() => toggleMenu(group.key)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-indigo-200 transition hover:bg-white/5 hover:text-white"
                  >
                    <span>{group.label}</span>
                    {openMenus[group.key] ? (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </button>

                  {openMenus[group.key] && (
                    <div className="mt-0.5 space-y-0.5 pl-2">
                      {group.children.map((item) =>
                        item.children ? (
                          <div key={item.key}>
                            <button
                              type="button"
                              onClick={() => toggleMenu(item.key)}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                            >
                              <span>{item.label}</span>
                              {openMenus[item.key] ? (
                                <ChevronDown className="h-3 w-3 text-slate-400" />
                              ) : (
                                <ChevronRight className="h-3 w-3 text-slate-400" />
                              )}
                            </button>

                            {openMenus[item.key] && (
                              <div className="mt-0.5 space-y-0.5 border-l border-white/10 pl-2.5 ml-2.5">
                                {item.children.map((sub) => (
                                  <NavLink
                                    key={sub.to}
                                    to={sub.to}
                                    onClick={() => setMobileOpen(false)}
                                    className={({ isActive }) =>
                                      cn(
                                        'block rounded-lg px-2.5 py-1.5 text-xs transition',
                                        isActive
                                          ? 'bg-brand-600 font-semibold text-white shadow-sm'
                                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                      )
                                    }
                                  >
                                    {sub.label}
                                  </NavLink>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <NavLink
                            key={item.to}
                            to={item.to}
                            onClick={() => setMobileOpen(false)}
                            className={({ isActive }) =>
                              cn(
                                'block rounded-lg px-2.5 py-1.5 text-xs transition',
                                isActive
                                  ? 'bg-brand-600 font-semibold text-white shadow-sm'
                                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
                              )
                            }
                          >
                            {item.label}
                          </NavLink>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">{bottomNavItems.map(renderNavLink)}</div>
      </nav>

      <div className="shrink-0 border-t border-white/10 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/20 text-xs font-bold text-indigo-200 ring-1 ring-brand-400/40">
            AD
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">Admin Toko</p>
            <p className="truncate text-[11px] text-indigo-300/75">admin@sispenjualan.id</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-slate-300 shadow-xl lg:flex">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-slate-300 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-indigo-100/80 bg-white/80 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm font-semibold text-slate-800">
              Sistem Informasi Penjualan Modern
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 sm:flex">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(new Date(), 'EEEE, dd MMM yyyy')}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Toko Buka
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
