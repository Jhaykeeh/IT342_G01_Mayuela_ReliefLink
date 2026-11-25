import { Link } from 'react-router-dom';
import Brand from './Brand';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <Link to="/login" className="auth-brand__link"><Brand /></Link>
        <div className="auth-brand__copy">
          <h1>Help reaches the right hands, faster.</h1>
          <p>Coordinate requests, donations, and verification in one calm, trusted place.</p>
        </div>
        <p className="auth-brand__foot">ReliefLink — built for communities when it matters most.</p>
      </aside>
      <main className="auth-panel">
        <div className="card auth-card">
          <div className="auth-card__heading">
            <h2>{title}</h2>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {children}
          {footer}
        </div>
      </main>
    </div>
  );
}
