import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Card from '../components/Card';
import api from '../api/api';

const AidRequestMap = lazy(() => import('../components/AidRequestMap'));

export default function AidRequestMapPage() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/requests/verified', { params: { page: 0, size: 100, sort: 'createdAt,desc' } })
      .then((res) => { if (active) setRequests(res.data.content || []); })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load verified aid requests');
      });
    return () => { active = false; };
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Aid request map</h1>
          <p className="muted">Explore verified requests by urgency and location.</p>
        </div>
        <Link className="btn btn--secondary btn--sm" to="/requests">Switch to list view</Link>
      </div>

      {error && <Alert variant="error" title="Map data unavailable">{error}</Alert>}
      {!error && !requests && <Card title="Loading map data"><p className="muted">Loading verified aid requests...</p></Card>}
      {!error && requests && (
        <Suspense fallback={<div className="map-shell map-shell--loading">Loading map...</div>}>
          <AidRequestMap requests={requests} />
        </Suspense>
      )}
    </div>
  );
}
