import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { GuestOnly, RequireAuth } from './components/layout/RequireAuth';
import { useAuth } from './context/AuthContext';
import { AdminAppointmentsPage } from './pages/admin/AdminAppointmentsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDoctorsPage } from './pages/admin/AdminDoctorsPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { AdminRecordsPage } from './pages/admin/AdminRecordsPage';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { NotFound } from './pages/errors/NotFound';
import { ServerError } from './pages/errors/ServerError';
import { DoctorHomePage } from './pages/doctor/DoctorHomePage';
import { AppointmentsPage } from './pages/patient/AppointmentsPage';
import { DashboardPage } from './pages/patient/DashboardPage';
import { LoginPage } from './pages/patient/LoginPage';
import { MedicalHistoryPage } from './pages/patient/MedicalHistoryPage';
import { NotificationsPage } from './pages/patient/NotificationsPage';
import { ProfilePage } from './pages/patient/ProfilePage';
import { RegisterPage } from './pages/patient/RegisterPage';
import { TestResultsPage } from './pages/patient/TestResultsPage';
import { homePath } from './utils/labels';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={homePath(user.role)} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/500" element={<ServerError />} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="/dashboard" element={<RequireAuth roles={['patient']}><DashboardPage /></RequireAuth>} />
        <Route path="/appointments" element={<RequireAuth roles={['patient']}><AppointmentsPage /></RequireAuth>} />
        <Route path="/medical-history" element={<RequireAuth roles={['patient']}><MedicalHistoryPage /></RequireAuth>} />
        <Route path="/test-results" element={<RequireAuth roles={['patient']}><TestResultsPage /></RequireAuth>} />
        <Route path="/doctor" element={<RequireAuth roles={['doctor']}><DoctorHomePage /></RequireAuth>} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/admin" element={<RequireAuth roles={['admin']}><AdminDashboardPage /></RequireAuth>} />
        <Route path="/admin/users" element={<RequireAuth roles={['admin']}><AdminUsersPage /></RequireAuth>} />
        <Route path="/admin/doctors" element={<RequireAuth roles={['admin']}><AdminDoctorsPage /></RequireAuth>} />
        <Route path="/admin/appointments" element={<RequireAuth roles={['admin']}><AdminAppointmentsPage /></RequireAuth>} />
        <Route path="/admin/records" element={<RequireAuth roles={['admin']}><AdminRecordsPage /></RequireAuth>} />
        <Route path="/admin/results" element={<RequireAuth roles={['admin']}><AdminResultsPage /></RequireAuth>} />
        <Route path="/admin/notifications" element={<RequireAuth roles={['admin']}><AdminNotificationsPage /></RequireAuth>} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
