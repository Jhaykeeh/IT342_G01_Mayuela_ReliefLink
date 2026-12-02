import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ComingSoon from './pages/ComingSoon';
import Profile from './pages/Profile';
import SubmitAidRequest from './pages/SubmitAidRequest';
import MyRequests from './pages/MyRequests';
import AdminRequests from './pages/AdminRequests';
import { RequesterDashboard, DonorDashboard, AdminDashboard } from './pages/Dashboard';

const guarded = (role) => (
  <ProtectedRoute allowedRoles={[role]}>
    <Layout />
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/requester" element={guarded('REQUESTER')}>
        <Route path="dashboard" element={<RequesterDashboard />} />
        <Route path="requests" element={<Navigate to="/requests/my" replace />} />
        <Route path="submit" element={<Navigate to="/requests/new" replace />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>

      <Route path="/requests" element={guarded('REQUESTER')}>
        <Route path="new" element={<SubmitAidRequest />} />
        <Route path="my" element={<MyRequests />} />
      </Route>

      <Route path="/donor" element={guarded('DONOR')}>
        <Route path="dashboard" element={<DonorDashboard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>

      <Route path="/admin" element={guarded('ADMIN')}>
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="requests" element={<AdminRequests />} />
        <Route path="verify" element={<Navigate to="/admin/requests" replace />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
