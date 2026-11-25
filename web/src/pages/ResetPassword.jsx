import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import Button from '../components/Button';
import PasswordInput from '../components/PasswordInput';
import PasswordStrength from '../components/PasswordStrength';
import api from '../api/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setErrors((current) => ({ ...current, [e.target.name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = {};
    if (form.newPassword.length < 8 || form.newPassword.length > 72) {
      fieldErrors.newPassword = 'Password must be 8-72 characters';
    }
    if (form.newPassword !== form.confirmPassword) fieldErrors.confirmPassword = 'Passwords do not match';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setFeedback('');
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { token, newPassword: form.newPassword });
      navigate('/login', {
        replace: true,
        state: { message: 'Password reset successful. Please sign in with your new password.' },
      });
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Unable to reach the server');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthLayout title="Reset password" subtitle="This link needs a reset token." footer={<p className="auth-footer"><Link to="/forgot-password">Request a new reset link</Link></p>}>
        <Alert variant="warning" title="Missing reset token">
          Open the link from your password reset email, or request a new one.
        </Alert>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Use at least 8 characters."
      footer={<p className="auth-footer"><Link to="/login">Back to sign in</Link></p>}
    >
      {feedback && <Alert variant="error" title="Could not reset password">{feedback} <Link to="/forgot-password">Request a new link</Link></Alert>}
      <form onSubmit={handleSubmit} noValidate>
        <PasswordInput
          label="New password"
          name="newPassword"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={handleChange}
          error={errors.newPassword}
        />
        <PasswordStrength value={form.newPassword} />
        <PasswordInput
          label="Confirm new password"
          name="confirmPassword"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />
        <Button type="submit" loading={loading} className="btn--block">
          {loading ? 'Saving...' : 'Reset password'}
        </Button>
      </form>
    </AuthLayout>
  );
}
