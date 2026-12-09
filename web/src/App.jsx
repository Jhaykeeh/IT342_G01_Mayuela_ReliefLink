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
import BrowseAidRequests from './pages/BrowseAidRequests';
import RequestDetails from './pages/RequestDetails';
import AidRequestMapPage from './pages/AidRequestMapPage';
import DonorDonations from './pages/DonorDonations';
import AdminMonitoring from './pages/AdminMonitoring';
import NotFound from './pages/NotFound';
import { RequesterDashboard, DonorDashboard } from './pages/Dashboard';

const guardedRoles = (roles) => (
  <ProtectedRoute allowedRoles={roles}>
    <Layout />
  </ProtectedRoute>
);

const guarded = (role) => guardedRoles([role]);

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

      <Route path="/requests" element={guardedRoles(['REQUESTER', 'DONOR', 'ADMIN'])}>
        <Route index element={<BrowseAidRequests />} />
        <Route path="new" element={<ProtectedRoute allowedRoles={['REQUESTER']}><SubmitAidRequest /></ProtectedRoute>} />
        <Route path="my" element={<ProtectedRoute allowedRoles={['REQUESTER']}><MyRequests /></ProtectedRoute>} />
        <Route path=":id" element={<RequestDetails />} />
      </Route>

      <Route path="/map" element={guardedRoles(['REQUESTER', 'DONOR', 'ADMIN'])}>
        <Route index element={<AidRequestMapPage />} />
      </Route>

      <Route path="/donor" element={guarded('DONOR')}>
        <Route path="dashboard" element={<DonorDashboard />} />
        <Route path="donations" element={<DonorDonations />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>

      <Route path="/admin" element={guarded('ADMIN')}>
        <Route path="dashboard" element={<AdminMonitoring />} />
        <Route path="requests" element={<AdminRequests />} />
        <Route path="verify" element={<Navigate to="/admin/requests" replace />} />
        <Route path="donations" element={<AdminMonitoring />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<ComingSoon />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
