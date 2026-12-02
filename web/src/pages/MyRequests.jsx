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

const DONATION_STATUS_META = {
  RECORDED: { label: 'Recorded', tone: 'recorded' },
  CONFIRMED: { label: 'Confirmed', tone: 'confirmed' },
  CANCELLED: { label: 'Cancelled', tone: 'cancelled' },
  PAID: { label: 'Paid', tone: 'paid' },
};

const DONATION_TYPE_META = {
  IN_KIND: { label: 'In-kind', tone: 'in-kind' },
  MONETARY: { label: 'Monetary', tone: 'monetary' },
};

const URGENCY_TONE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const formatDate = (value) => (value ? new Date(value).toLocaleString() : 'Not available');
const formatAmount = (value) => new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
}).format(Number(value || 0));

const safeUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

function DonationBreakdown({ donations }) {
  if (!donations?.length) {
    return <p className="muted small">No donations have been recorded for this request yet.</p>;
  }

  return (
    <ul className="donation-breakdown">
      {donations.map((donation) => {
        const status = DONATION_STATUS_META[donation.status] || { label: donation.status, tone: 'neutral' };
        const type = DONATION_TYPE_META[donation.donationType] || { label: donation.donationType, tone: 'neutral' };
        return (
          <li className="donation-breakdown__item" key={donation.id}>
            <div className="donation-breakdown__head">
              <strong>{donation.donorName}</strong>
              <span className="request-card__meta">
                <Badge tone={type.tone}>{type.label}</Badge>
                <Badge tone={status.tone}>{status.label}</Badge>
              </span>
            </div>

            {donation.donationType === 'MONETARY' ? (
              <p className="donation-breakdown__amount">{formatAmount(donation.amount)}</p>
            ) : (
              <ul className="pledge-items">
                {donation.items.map((item) => (
                  <li key={item.id}>
                    <span>{item.itemName}</span>
                    <strong>{item.quantity} {item.unit}</strong>
                  </li>
                ))}
              </ul>
            )}

            {donation.deliveryNotes && <p className="muted small">{donation.deliveryNotes}</p>}
            <p className="muted small">Recorded {formatDate(donation.createdAt)}</p>
          </li>
        );
      })}
    </ul>
  );
}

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
          <p className="muted">Track your request status and the donations recorded against each request.</p>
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
            const summary = request.donationSummary;
            const percentage = Math.min(100, Math.max(0, Number(summary?.confirmedPercentage || 0)));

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
                  <Link className="small" to={`/requests/${request.id}`}>View request</Link>
                </div>

                <p className="request-card__description">{request.description}</p>

                {request.rejectionRemarks && (
                  <Alert variant="error" title="Rejection remarks">{request.rejectionRemarks}</Alert>
                )}

                {summary && (
                  <div className="request-card__resources">
                    <h3>Aggregated donation progress</h3>
                    <div className="progress-summary">
                      <div className="progress-summary__head">
                        <p className="progress-summary__percent">{Math.round(percentage)}% confirmed</p>
                        <span className="muted small">
                          {summary.confirmedQuantity} of {summary.totalQuantityNeeded} needed items confirmed
                        </span>
                      </div>
                      <div
                        className="progress-bar"
                        role="progressbar"
                        aria-valuenow={Math.round(percentage)}
                        aria-valuemin="0"
                        aria-valuemax="100"
                        aria-label="Confirmed in-kind donation progress"
                      >
                        <span style={{ width: `${percentage}%` }} />
                      </div>
                      <p className="muted small">{summary.summary}</p>
                      <div className="progress-summary__meta">
                        <span><strong>{summary.recordedDonationCount}</strong> recorded</span>
                        <span><strong>{summary.confirmedDonationCount}</strong> confirmed</span>
                        {Number(summary.confirmedMonetaryAmount) > 0 && (
                          <span><strong>{formatAmount(summary.confirmedMonetaryAmount)}</strong> confirmed monetary</span>
                        )}
                        {Number(summary.recordedMonetaryAmount) > 0 && (
                          <span><strong>{formatAmount(summary.recordedMonetaryAmount)}</strong> recorded monetary</span>
                        )}
                      </div>
                    </div>
                  </div>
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

                <div className="request-card__resources">
                  <h3>Donation breakdown</h3>
                  <DonationBreakdown donations={request.donations} />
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
