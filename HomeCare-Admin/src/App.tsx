import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './layouts/AdminLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { ProvidersPage } from './pages/providers/ProvidersPage';
import { CustomersPage } from './pages/customers/CustomersPage';
import { ServicesPage } from './pages/services/ServicesPage';
import { BookingsPage } from './pages/bookings/BookingsPage';
import { PaymentsPage } from './pages/payments/PaymentsPage';
import { ComplaintsPage } from './pages/complaints/ComplaintsPage';
import { ReportsPage } from './pages/reports/ReportsPage';

function Protected({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('hc_admin_token');
  return token ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <Protected>
              <AdminLayout />
            </Protected>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="providers" element={<ProvidersPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="complaints" element={<ComplaintsPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
