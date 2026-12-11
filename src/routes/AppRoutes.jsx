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

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/pos" element={<PosPage />} />
          <Route path="/products" element={<ProductListPage />} />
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
