import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import DashboardPage from '../pages/dashboard/DashboardPage';
import PosPage from '../pages/pos/PosPage';
import ProductListPage from '../pages/products/ProductListPage';
import TransactionListPage from '../pages/transactions/TransactionListPage';
import CustomerListPage from '../pages/customers/CustomerListPage';
import SalesReportPage from '../pages/reports/SalesReportPage';
import UserListPage from '../pages/users/UserListPage';
import SettingsPage from '../pages/settings/SettingsPage';
import ProcurementModulePage from '../pages/procurement/ProcurementModulePage';
import UnitListPage from '../pages/procurement/UnitListPage';
import ItemGroupListPage from '../pages/procurement/ItemGroupListPage';
import ItemSubgroupListPage from '../pages/procurement/ItemSubgroupListPage';
import UnitConversionListPage from '../pages/procurement/UnitConversionListPage';

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/products" element={<ProductListPage />} />

          {/* Pengadaan - Setup */}
          <Route path="/procurement/setup/item-groups" element={<ItemGroupListPage />} />
          <Route path="/procurement/setup/item-subgroups" element={<ItemSubgroupListPage />} />
          <Route path="/procurement/setup/master-items" element={<ProductListPage />} />
          <Route path="/procurement/setup/units" element={<UnitListPage />} />
          <Route path="/procurement/setup/unit-conversions" element={<UnitConversionListPage />} />
          <Route
            path="/procurement/setup/suppliers"
            element={
              <ProcurementModulePage
                section="Setup"
                title="Supplier"
                description="Kelola data pemasok / vendor untuk transaksi pembelian."
              />
            }
          />

          {/* Pengadaan - Transaksi */}
          <Route
            path="/procurement/transactions/purchase-request"
            element={
              <ProcurementModulePage
                section="Transaksi"
                title="Purchase Request"
                description="Buat dan kelola permintaan pembelian barang (PR)."
              />
            }
          />
          <Route
            path="/procurement/transactions/purchase-order"
            element={
              <ProcurementModulePage
                section="Transaksi"
                title="Purchase Order"
                description="Buat dan kelola pesanan pembelian resmi ke supplier (PO)."
              />
            }
          />
          <Route
            path="/procurement/transactions/return-po"
            element={
              <ProcurementModulePage
                section="Transaksi"
                title="Return PO"
                description="Kelola pengembalian barang pembelian ke supplier."
              />
            }
          />

          {/* Pengadaan - Gudang */}
          <Route
            path="/procurement/warehouse/goods-receipt"
            element={
              <ProcurementModulePage
                section="Gudang"
                title="Penerimaan Barang"
                description="Catat barang masuk dari supplier berdasarkan Purchase Order."
              />
            }
          />
          <Route
            path="/procurement/warehouse/mutation-in"
            element={
              <ProcurementModulePage
                section="Gudang › Mutasi"
                title="Mutasi Masuk"
                description="Catat perpindahan stok masuk antar gudang atau cabang."
              />
            }
          />
          <Route
            path="/procurement/warehouse/mutation-out"
            element={
              <ProcurementModulePage
                section="Gudang › Mutasi"
                title="Mutasi Keluar"
                description="Catat perpindahan stok keluar antar gudang atau cabang."
              />
            }
          />

          <Route path="/transactions" element={<TransactionListPage />} />
          <Route path="/customers" element={<CustomerListPage />} />
          <Route path="/reports" element={<SalesReportPage />} />
          <Route path="/users" element={<UserListPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
