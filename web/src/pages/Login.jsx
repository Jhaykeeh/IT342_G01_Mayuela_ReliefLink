import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import Button from '../components/Button';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import { useAuth, dashboardPath } from '../context/AuthContext';

export default function Login() {
  const { login, token, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token && user) return <Navigate to={dashboardPath(user.role)} replace />;

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setErrors((current) => ({ ...current, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = {};
    if (!form.email.trim()) fieldErrors.email = 'Email is required';
    if (!form.password) fieldErrors.password = 'Password is required';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setError('');
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      navigate(dashboardPath(u.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reach the server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to ReliefLink."
      footer={<p className="auth-footer">New to ReliefLink? <Link to="/register">Create an account</Link></p>}
    >
      {location.state?.message && <Alert variant="success">{location.state.message}</Alert>}
      {error && <Alert variant="error">{error}</Alert>}
      <form onSubmit={handleSubmit} noValidate>
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />
        <div className="auth-links"><Link to="/forgot-password">Forgot password?</Link></div>
        <Button type="submit" loading={loading} className="btn--block">
          {loading ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
