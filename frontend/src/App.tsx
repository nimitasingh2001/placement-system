import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth/context';
import AppLayout from './components/AppLayout';
import Placeholder from './components/Placeholder';
import RequireRole from './components/RequireRole';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ApplicationsPage from './pages/student/ApplicationsPage';
import JobsPage from './pages/student/JobsPage';
import ProfilePage from './pages/student/ProfilePage';
import OverviewPage from './pages/admin/OverviewPage';
import ManagePage from './pages/admin/ManagePage';

// "/" sends each person to their own home screen
function RoleHome() {
  const { session } = useAuth();
  if (!session) return <Navigate to="/login" replace />;
  return <Navigate to={session.role === 'Admin' ? '/admin' : '/jobs'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<RoleHome />} />

      <Route element={<RequireRole role="Student" />}>
        <Route element={<AppLayout />}>
          <Route path="jobs" element={<JobsPage />} />
          <Route path="applications" element={<ApplicationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route element={<RequireRole role="Admin" />}>
        <Route element={<AppLayout />}>
          <Route path="admin" element={<OverviewPage />} />
          <Route path="admin/manage" element={<ManagePage />} />
        </Route>
      </Route>

      <Route path="*" element={<Placeholder title="We couldn't find that page" />} />
    </Routes>
  );
}