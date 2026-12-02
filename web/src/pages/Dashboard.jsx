import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Avatar from '../components/Avatar';
import Badge from '../components/Badge';
import Card from '../components/Card';
import api from '../api/api';

function useDashboard(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get(path)
      .then((res) => { if (active) setData(res.data); })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Failed to load dashboard'); });
    return () => { active = false; };
  }, [path]);

  return { data, error };
}

function ProfileCard({ user }) {
  return (
    <Card
      title="Profile summary"
      actions={<Link className="btn btn--secondary btn--sm" to={`/${user.role.toLowerCase()}/profile`}>Edit profile</Link>}
    >
      <div className="profile-summary">
        <Avatar name={user.fullName} size="md" />
        <span className="profile-summary__info">
          <strong>{user.fullName}</strong>
          <Badge tone={user.role}>{user.role}</Badge>
        </span>
      </div>
      <dl className="detail-list">
        <div className="detail-row"><dt>Email</dt><dd>{user.email}</dd></div>
        <div className="detail-row"><dt>Contact</dt><dd>{user.contactNumber || 'Not provided'}</dd></div>
        <div className="detail-row"><dt>Member since</dt><dd>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</dd></div>
      </dl>
    </Card>
  );
}

function DashboardView({ path, description }) {
  const { data, error } = useDashboard(path);
  if (error) return <Alert variant="error" title="Dashboard unavailable">{error}</Alert>;
  if (!data) return <Card title="Loading"><p className="muted">Loading your dashboard...</p></Card>;

  return (
    <div>
      <div className="page-header greeting">
        <Avatar name={data.user.fullName} size="lg" />
        <div className="greeting__text">
          <h1>Welcome, {data.user.fullName}!</h1>
          <p>{description}</p>
          <p className="small muted">{data.title}</p>
        </div>
        <Badge tone={data.user.role}>{data.user.role}</Badge>
      </div>

      {data.stats && (
        <Card title="Platform statistics" subtitle="Live account counts from ReliefLink" className="section-title">
          <div className="stats">
            <div className="stat-card"><span className="stat-card__value">{data.stats.totalUsers}</span><span className="stat-card__label">Total users</span></div>
            <div className="stat-card"><span className="stat-card__value">{data.stats.requesters}</span><span className="stat-card__label">Requesters</span></div>
            <div className="stat-card"><span className="stat-card__value">{data.stats.donors}</span><span className="stat-card__label">Donors</span></div>
            <div className="stat-card"><span className="stat-card__value">{data.stats.administrators}</span><span className="stat-card__label">Admins</span></div>
          </div>
        </Card>
      )}

      <div className="grid grid--main">
        <ProfileCard user={data.user} />
        <Card title="Quick links">
          <div className="detail-list">
            <Link to="/requests">Browse verified aid requests</Link>
            <Link to="/map">View aid requests on the map</Link>
            {data.user.role === 'REQUESTER' && (
              <>
                <Link to="/requests/new">Submit a new aid request</Link>
                <Link to="/requests/my">Track your submitted requests</Link>
              </>
            )}
            {data.user.role === 'ADMIN' && (
              <Link to="/admin/requests">Verify and manage aid requests</Link>
            )}
            <Link to={`/${data.user.role.toLowerCase()}/profile`}>Manage your profile and password</Link>
            <Link to={`/${data.user.role.toLowerCase()}/dashboard`}>Refresh dashboard overview</Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export const RequesterDashboard = () => (
  <DashboardView path="/api/requester/dashboard" description="Submit and track your disaster aid requests here." />
);

export const DonorDashboard = () => (
  <DashboardView path="/api/donor/dashboard" description="Browse verified requests and make donations here." />
);

export const AdminDashboard = () => (
  <DashboardView path="/api/admin/dashboard" description="Verify requests and monitor platform activity here." />
);
