import { Link } from 'react-router-dom';
import Card from '../components/Card';
import { dashboardPath, useAuth } from '../context/AuthContext';

export default function NotFound() {
  const { user } = useAuth();
  const target = user?.role ? dashboardPath(user.role) : '/login';
  const label = user?.role ? 'Back to dashboard' : 'Go to sign in';

  return (
    <div className="auth-layout">
      <Card className="placeholder-card">
        <div className="placeholder-card__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v5l3 2" />
          </svg>
        </div>
        <h2>Page not found</h2>
        <p>The page you requested does not exist or may have been moved.</p>
        <Link className="btn btn--primary" to={target}>{label}</Link>
      </Card>
    </div>
  );
}
