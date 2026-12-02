import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import api from '../api/api';

const STATUS_META = {
  PENDING_VERIFICATION: { label: 'Pending Verification', tone: 'pending' },
  APPROVED: { label: 'Approved', tone: 'approved' },
  REJECTED: { label: 'Rejected', tone: 'rejected' },
  IN_PROGRESS: { label: 'In Progress', tone: 'in-progress' },
  COMPLETED: { label: 'Completed', tone: 'completed' },
};

const URGENCY_TONE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

const safeUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

export default function MyRequests() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/requests/my')
      .then((res) => { if (active) setRequests(res.data); })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load your aid requests');
      });
    return () => { active = false; };
  }, []);

  if (error) return <Alert variant="error" title="Requests unavailable">{error}</Alert>;
  if (!requests) return <Card title="My requests"><p className="muted">Loading your aid requests...</p></Card>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My requests</h1>
          <p className="muted">Track the status of the aid requests you have submitted.</p>
        </div>
        <Link className="btn btn--primary btn--sm" to="/requests/new">Submit new request</Link>
      </div>

      {requests.length === 0 ? (
        <Card title="No requests yet" className="placeholder-card">
          <p>You have not submitted any aid requests. Start by telling us what relief supplies are needed.</p>
          <Link className="btn btn--primary" to="/requests/new">Submit your first request</Link>
        </Card>
      ) : (
        <div className="request-list">
          {requests.map((request) => {
            const status = STATUS_META[request.status] || { label: request.status, tone: 'neutral' };
            const attachment = safeUrl(request.attachmentUrl);
            return (
              <Card
                key={request.id}
                title={request.title}
                subtitle={`Reference: ${request.referenceNumber}`}
                actions={<Badge tone={status.tone}>{status.label}</Badge>}
                className="request-card"
              >
                <div className="request-card__meta">
                  <Badge tone={URGENCY_TONE[request.urgencyLevel] || 'neutral'}>{request.urgencyLevel}</Badge>
                  <span className="muted small">{request.location}</span>
                  <span className="muted small">Submitted {formatDate(request.createdAt)}</span>
                </div>

                <p className="request-card__description">{request.description}</p>

                {request.rejectionRemarks && (
                  <Alert variant="error" title="Rejection remarks">{request.rejectionRemarks}</Alert>
                )}

                <div className="request-card__resources">
                  <h3>Requested resources</h3>
                  <ul className="resource-items">
                    {request.resources.map((resource) => (
                      <li key={resource.id}>
                        <strong>{resource.resourceName}</strong>
                        <span>{resource.quantityNeeded} {resource.unit}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {attachment && (
                  <p className="small">
                    <a href={attachment} target="_blank" rel="noopener noreferrer">View supporting image</a>
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
