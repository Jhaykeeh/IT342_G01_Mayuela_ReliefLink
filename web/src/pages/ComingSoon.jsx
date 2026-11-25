import { Link, useLocation } from 'react-router-dom';
import Card from '../components/Card';

const LABELS = {
  '/requester/requests': 'My Requests',
  '/requester/submit': 'Submit Request',
  '/donor/browse': 'Browse Requests',
  '/donor/map': 'Request Map',
  '/donor/donations': 'My Donations',
  '/admin/verify': 'Verify Requests',
  '/admin/donations': 'Donation Records',
  '/admin/users': 'User Management',
};

export default function ComingSoon() {
  const { pathname } = useLocation();
  const label = LABELS[pathname] || 'This feature';

  return (
    <Card className="placeholder-card">
      <div className="placeholder-card__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3 4 6.5v5.2c0 4.6 3.2 8.6 8 10.3 4.8-1.7 8-5.7 8-10.3V6.5L12 3Z" />
          <path d="M9 13.5h6M12 10.5v6" />
        </svg>
      </div>
      <h2>{label} is on the way</h2>
      <p>We are building this part of ReliefLink. For now, explore your dashboard and keep your profile up to date.</p>
      <Link className="btn btn--primary" to={`/${pathname.split('/')[1]}/dashboard`}>Back to dashboard</Link>
    </Card>
  );
}
