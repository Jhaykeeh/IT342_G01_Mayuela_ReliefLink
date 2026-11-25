import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import PasswordInput from '../components/PasswordInput';
import PasswordStrength from '../components/PasswordStrength';
import api from '../api/api';
import { dashboardPath, useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ fullName: '', contactNumber: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loadError, setLoadError] = useState('');
  const [errors, setErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [passwordFeedback, setPasswordFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    let active = true;
    api.get('/api/users/me')
      .then((res) => {
        if (!active) return;
        setProfile(res.data);
        setForm({ fullName: res.data.fullName || '', contactNumber: res.data.contactNumber || '' });
      })
      .catch((err) => {
        if (active) setLoadError(err.response?.data?.message || 'Unable to load your profile');
      });
    return () => { active = false; };
  }, []);

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setErrors((current) => ({ ...current, [e.target.name]: undefined }));
  };

  const handlePasswordChange = (e) => {
    setPasswordForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    setPasswordErrors((current) => ({ ...current, [e.target.name]: undefined }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const fieldErrors = {};
    if (!form.fullName.trim()) fieldErrors.fullName = 'Full name is required';
    else if (form.fullName.trim().length > 100) fieldErrors.fullName = 'Full name must be at most 100 characters';
    if (form.contactNumber && !/^[0-9+\-\s]{7,20}$/.test(form.contactNumber)) {
      fieldErrors.contactNumber = 'Invalid contact number';
    }
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setFeedback(null);
    setSaving(true);
    try {
      const { data } = await api.put('/api/users/me', {
        fullName: form.fullName.trim(),
        contactNumber: form.contactNumber,
      });
      setProfile(data);
      setForm({ fullName: data.fullName || '', contactNumber: data.contactNumber || '' });
      updateUser(data);
      setFeedback({ variant: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFeedback({ variant: 'error', text: data?.message || 'Unable to save your profile' });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const fieldErrors = {};
    if (!passwordForm.currentPassword) fieldErrors.currentPassword = 'Current password is required';
    if (passwordForm.newPassword.length < 8 || passwordForm.newPassword.length > 72) {
      fieldErrors.newPassword = 'Password must be 8-72 characters';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      fieldErrors.confirmPassword = 'Passwords do not match';
    }
    setPasswordErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setPasswordFeedback(null);
    setChanging(true);
    try {
      await api.put('/api/users/me/password', passwordForm);
      await logout();
      navigate('/login', {
        replace: true,
        state: { message: 'Password changed. Please sign in again with your new password.' },
      });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setPasswordErrors(data.errors);
      setPasswordFeedback({ variant: 'error', text: data?.message || 'Unable to change your password' });
    } finally {
      setChanging(false);
    }
  };

  if (loadError) {
    return <Alert variant="error" title="Profile unavailable">{loadError}</Alert>;
  }
  if (!profile) {
    return <Card title="Profile"><p className="muted">Loading profile...</p></Card>;
  }

  return (
    <div>
      <div className="profile-heading">
        <Avatar name={profile.fullName} size="lg" />
        <div className="profile-heading__info">
          <h1>{profile.fullName}</h1>
          <p>{profile.email}</p>
          <Badge tone={profile.role}>{profile.role}</Badge>
        </div>
      </div>

      <div className="profile-layout">
        <Card title="Personal details" subtitle="Update the information shown on your account.">
          {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}
          <form onSubmit={handleSave} noValidate>
            <Input
              label="Full name"
              name="fullName"
              autoComplete="name"
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
            />
            <Input label="Email" value={profile.email} disabled aria-describedby="email-note" />
            <small className="field__hint" id="email-note">Your email address cannot be changed here.</small>
            <Input
              label="Contact number (optional)"
              name="contactNumber"
              autoComplete="tel"
              value={form.contactNumber}
              onChange={handleChange}
              error={errors.contactNumber}
            />
            <div className="form-actions">
              <Button type="submit" loading={saving} disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
              <Link className="btn btn--secondary" to={dashboardPath(user?.role || profile.role)}>Back to dashboard</Link>
            </div>
          </form>
        </Card>

        <Card title="Change password" subtitle="Keep your account secure.">
          <Alert variant="info">
            You will be signed out automatically after a successful password change.
          </Alert>
          {passwordFeedback && <Alert variant={passwordFeedback.variant}>{passwordFeedback.text}</Alert>}
          <form onSubmit={handlePasswordSubmit} noValidate>
            <PasswordInput
              label="Current password"
              name="currentPassword"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.currentPassword}
            />
            <PasswordInput
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.newPassword}
            />
            <PasswordStrength value={passwordForm.newPassword} />
            <PasswordInput
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              value={passwordForm.confirmPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.confirmPassword}
            />
            <Button type="submit" variant="secondary" loading={changing} disabled={changing} className="btn--block">
              {changing ? 'Updating...' : 'Change password'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
