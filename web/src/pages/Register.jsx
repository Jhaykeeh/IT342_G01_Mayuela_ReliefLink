import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import AuthLayout from '../components/AuthLayout';
import Button from '../components/Button';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import PasswordStrength from '../components/PasswordStrength';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'DONOR', title: 'Donor', description: 'I want to help with donations.' },
  { value: 'REQUESTER', title: 'Requester', description: 'I need aid for my community.' },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: '', email: '', contactNumber: '', password: '', confirmPassword: '', role: 'DONOR',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setErrors((current) => ({ ...current, [e.target.name]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required';
    else if (form.fullName.trim().length > 100) e.fullName = 'Full name must be at most 100 characters';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Invalid email format';
    if (form.password.length < 8 || form.password.length > 72) e.password = 'Password must be 8-72 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    if (form.contactNumber && !/^[0-9+\-\s]{7,20}$/.test(form.contactNumber)) {
      e.contactNumber = 'Invalid contact number';
    }
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length) return;

    setLoading(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
        contactNumber: form.contactNumber,
      });
      navigate('/login', { state: { message: 'Registration successful. Please log in.' } });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setServerError(data?.message || 'Unable to reach the server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Join ReliefLink in a few steps."
      footer={<p className="auth-footer">Already registered? <Link to="/login">Sign in</Link></p>}
    >
      {serverError && <Alert variant="error">{serverError}</Alert>}
      <form onSubmit={handleSubmit} noValidate>
        <Input label="Full name" name="fullName" autoComplete="name" value={form.fullName} onChange={handleChange} error={errors.fullName} />
        <Input label="Email" type="email" name="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange} error={errors.email} />
        <Input label="Contact number (optional)" name="contactNumber" autoComplete="tel" value={form.contactNumber} onChange={handleChange} error={errors.contactNumber} />
        <PasswordInput label="Password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} />
        <PasswordStrength value={form.password} />
        <PasswordInput label="Confirm password" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
        <fieldset className="role-picker-field">
          <legend className="field__label">Register as</legend>
          <div className="role-picker">
            {ROLES.map((role) => (
              <label key={role.value} className={`role-option ${form.role === role.value ? 'role-option--active' : ''}`.trim()}>
                <input type="radio" name="role" value={role.value} checked={form.role === role.value} onChange={handleChange} />
                <span className="role-option__title">{role.title}</span>
                <span className="role-option__desc">{role.description}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Button type="submit" loading={loading} className="btn--block">
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
