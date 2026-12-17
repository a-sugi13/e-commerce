import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoginPage from '../pages/auth/LoginPage';
import MemberRegisterPage from '../pages/member/MemberRegisterPage';
import MemberLoginPage from '../pages/member/MemberLoginPage';
import MemberShopPage from '../pages/member/MemberShopPage';
import MemberOrdersPage from '../pages/orders/MemberOrdersPage';
import DashboardLayout from '../layouts/DashboardLayout';
import DashboardPage from '../pages/dashboard/DashboardPage';
import PosPage from '../pages/pos/PosPage';
import ProductListPage from '../pages/products/ProductListPage';
import TransactionListPage from '../pages/transactions/TransactionListPage';
import CustomerListPage from '../pages/customers/CustomerListPage';
import SalesReportPage from '../pages/reports/SalesReportPage';
import PhysicalInventoryReportPage from '../pages/reports/PhysicalInventoryReportPage';
import PurchaseHistoryPage from '../pages/reports/PurchaseHistoryPage';
import PurchaseChartPage from '../pages/reports/PurchaseChartPage';
import MasterDataReportPage from '../pages/reports/MasterDataReportPage';
import UserListPage from '../pages/users/UserListPage';
import SettingsPage from '../pages/settings/SettingsPage';
import NumberFormatPage from '../pages/admin/NumberFormatPage';
import RolePermissionPage from '../pages/admin/RolePermissionPage';
import ResetDatabasePage from '../pages/admin/ResetDatabasePage';
import OrganizationSetupPage from '../pages/admin/OrganizationSetupPage';
import UserOrgAccessPage from '../pages/admin/UserOrgAccessPage';
import EmployeeListPage from '../pages/sdm/EmployeeListPage';
import SdmMasterPage from '../pages/sdm/SdmMasterPage';
import PettyCashPage from '../pages/finance/PettyCashPage';
import ApBillPage from '../pages/finance/ApBillPage';
import ApCashierPage from '../pages/finance/ApCashierPage';
import DailyCashierClosingPage from '../pages/finance/DailyCashierClosingPage';
import PoReturnPage from '../pages/procurement/PoReturnPage';
import StockMutationPage from '../pages/procurement/StockMutationPage';
import UnitListPage from '../pages/procurement/UnitListPage';
import ItemGroupListPage from '../pages/procurement/ItemGroupListPage';
import ItemSubgroupListPage from '../pages/procurement/ItemSubgroupListPage';
import UnitConversionListPage from '../pages/procurement/UnitConversionListPage';
import SupplierListPage from '../pages/procurement/SupplierListPage';
import StockMinMaxPage from '../pages/procurement/StockMinMaxPage';
import PurchaseRequestPage from '../pages/procurement/PurchaseRequestPage';
import WarehouseListPage from '../pages/procurement/WarehouseListPage';
import PurchaseOrderPage from '../pages/procurement/PurchaseOrderPage';
import GoodsReceiptPage from '../pages/procurement/GoodsReceiptPage';
import ProductPricePage from '../pages/procurement/ProductPricePage';
import WarehouseStockPage from '../pages/procurement/WarehouseStockPage';
import WarehouseClosingPage from '../pages/procurement/WarehouseClosingPage';
import StockOpnamePage from '../pages/procurement/StockOpnamePage';
import StockAdjustmentPage from '../pages/procurement/StockAdjustmentPage';

function RequireAuth({ children }) {
  const { currentUser } = useAuth();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function AppRoutes() {
  const { currentUser } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={currentUser ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route path="/member/register" element={<MemberRegisterPage />} />
        <Route path="/member/login" element={<MemberLoginPage />} />
        <Route path="/member/shop" element={<MemberShopPage />} />
        <Route
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/member-orders" element={<MemberOrdersPage />} />
          <Route path="/products" element={<ProductListPage />} />

          {/* Pengadaan - Setup */}
          <Route path="/procurement/setup/item-groups" element={<ItemGroupListPage />} />
          <Route path="/procurement/setup/item-subgroups" element={<ItemSubgroupListPage />} />
          <Route path="/procurement/setup/master-items" element={<ProductListPage />} />
          <Route path="/procurement/setup/product-prices" element={<ProductPricePage />} />
          <Route path="/procurement/setup/units" element={<UnitListPage />} />
          <Route path="/procurement/setup/unit-conversions" element={<UnitConversionListPage />} />
          <Route path="/procurement/setup/min-max-stock" element={<StockMinMaxPage />} />
          <Route path="/procurement/setup/warehouses" element={<WarehouseListPage />} />
          <Route path="/procurement/setup/suppliers" element={<SupplierListPage />} />

          {/* Pengadaan - Transaksi */}
          <Route
            path="/procurement/transactions/purchase-request"
            element={<PurchaseRequestPage />}
          />
          <Route path="/procurement/transactions/purchase-order" element={<PurchaseOrderPage />} />
          <Route path="/procurement/transactions/return-po" element={<PoReturnPage />} />

          {/* Pengadaan - Gudang */}
          <Route path="/procurement/warehouse/stocks" element={<WarehouseStockPage />} />
          <Route path="/procurement/warehouse/closing" element={<WarehouseClosingPage />} />
          <Route path="/procurement/warehouse/stock-opname" element={<StockOpnamePage />} />
          <Route path="/procurement/warehouse/stock-adjustment" element={<StockAdjustmentPage />} />
          <Route path="/procurement/warehouse/goods-receipt" element={<GoodsReceiptPage />} />
          <Route
            path="/procurement/warehouse/mutation-in"
            element={<StockMutationPage type="MASUK" />}
          />
          <Route
            path="/procurement/warehouse/mutation-out"
            element={<StockMutationPage type="KELUAR" />}
          />

          <Route path="/transactions" element={<TransactionListPage />} />
          <Route path="/customers" element={<CustomerListPage />} />
          <Route path="/reports" element={<SalesReportPage />} />
          <Route path="/reports/physical-inventory" element={<PhysicalInventoryReportPage />} />
          <Route path="/reports/purchase-chart" element={<PurchaseChartPage />} />
          <Route path="/reports/purchase-history" element={<PurchaseHistoryPage />} />
          <Route
            path="/reports/master/products"
            element={<MasterDataReportPage type="products" />}
          />
          <Route
            path="/reports/master/suppliers"
            element={<MasterDataReportPage type="suppliers" />}
          />
          <Route
            path="/reports/master/customers"
            element={<MasterDataReportPage type="customers" />}
          />
          <Route path="/users" element={<UserListPage />} />
          <Route path="/admin/role-permissions" element={<RolePermissionPage />} />
          <Route path="/admin/reset-database" element={<ResetDatabasePage />} />
          <Route path="/admin/organizations" element={<OrganizationSetupPage />} />
          <Route path="/admin/user-org-access" element={<UserOrgAccessPage />} />
          <Route path="/sdm/employees" element={<EmployeeListPage />} />
          <Route path="/sdm/setup/genders" element={<SdmMasterPage category="gender" />} />
          <Route
            path="/sdm/setup/marital-statuses"
            element={<SdmMasterPage category="marital_status" />}
          />
          <Route path="/sdm/setup/educations" element={<SdmMasterPage category="education" />} />
          <Route path="/sdm/setup/positions" element={<SdmMasterPage category="position" />} />
          <Route
            path="/sdm/setup/employment-types"
            element={<SdmMasterPage category="employment_type" />}
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin/number-formats" element={<NumberFormatPage />} />
          <Route path="/finance/petty-cash" element={<PettyCashPage />} />
          <Route path="/finance/ap-bills" element={<ApBillPage />} />
          <Route path="/finance/ap-cashier" element={<ApCashierPage />} />
          <Route path="/finance/daily-closing" element={<DailyCashierClosingPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
