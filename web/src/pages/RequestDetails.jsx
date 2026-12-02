import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import InKindDonationModal from '../components/InKindDonationModal';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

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

const DONATION_STATUS_META = {
  RECORDED: { label: 'Recorded', tone: 'recorded' },
  CONFIRMED: { label: 'Confirmed', tone: 'confirmed' },
  CANCELLED: { label: 'Cancelled', tone: 'cancelled' },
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

const isImage = (value) => /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(value || '');

export default function RequestDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showInKindModal, setShowInKindModal] = useState(false);
  const [recordedPledge, setRecordedPledge] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setRequest(null);
    api.get(`/api/requests/${id}`)
      .then((res) => { if (active) setRequest(res.data); })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load this aid request');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, refreshKey]);

  if (loading) {
    return <Card title="Request details"><p className="muted">Loading request details...</p></Card>;
  }

  if (error) {
    return (
      <div>
        <p className="small"><Link to="/requests">← Back to browse requests</Link></p>
        <Alert variant="error" title="Request unavailable">{error}</Alert>
      </div>
    );
  }

  const status = STATUS_META[request.status] || { label: request.status, tone: 'neutral' };
  const attachment = safeUrl(request.attachmentUrl);
  const progress = request.donationProgress || {
    totalResourceItems: request.resources.length,
    totalQuantityNeeded: 0,
    totalQuantityFulfilled: 0,
    progressPercentage: 0,
    summary: 'No donations have been recorded for this request yet.',
  };
  const percentage = Math.min(100, Math.max(0, progress.progressPercentage || 0));
  const canReceiveDonations = ['APPROVED', 'IN_PROGRESS'].includes(request.status);
  const pledgeStatus = recordedPledge
    ? DONATION_STATUS_META[recordedPledge.status] || { label: recordedPledge.status, tone: 'neutral' }
    : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="small"><Link to="/requests">← Back to browse requests</Link></p>
          <h1>{request.title}</h1>
          <p className="muted">
            Reference: {request.referenceNumber} · Submitted {formatDate(request.createdAt)}
          </p>
        </div>
        <div className="request-detail__badges">
          <Badge tone={status.tone}>{status.label}</Badge>
          <Badge tone={URGENCY_TONE[request.urgencyLevel] || 'neutral'}>{request.urgencyLevel}</Badge>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-grid__main">
          <Card title="Request details" className="section-title">
            <dl className="detail-list">
              <div className="detail-row"><dt>Location</dt><dd>{request.location}</dd></div>
              <div className="detail-row"><dt>Requester</dt><dd>{request.requesterName}</dd></div>
              <div className="detail-row">
                <dt>Coordinates</dt>
                <dd>
                  {request.latitude != null && request.longitude != null
                    ? `${request.latitude}, ${request.longitude}`
                    : 'Not provided'}
                </dd>
              </div>
              <div className="detail-row"><dt>Description</dt><dd className="request-detail__description">{request.description}</dd></div>
            </dl>
            {attachment && (
              <div className="request-detail__section">
                <h3>Supporting attachment</h3>
                {isImage(attachment) ? (
                  <img className="attachment-preview" src={attachment} alt={`Attachment for ${request.title}`} />
                ) : (
                  <a href={attachment} target="_blank" rel="noopener noreferrer">Open supporting attachment</a>
                )}
              </div>
            )}
          </Card>

          <Card title="Requested resources" className="section-title">
            <ul className="resource-items">
              {request.resources.map((resource) => (
                <li key={resource.id}>
                  <strong>{resource.resourceName}</strong>
                  <span>{resource.quantityNeeded} {resource.unit}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div id="donate">
            <Card title="Support this request" subtitle="Choose the kind of donation you would like to make.">
              {user?.role === 'DONOR' ? (
                <>
                  {recordedPledge && (
                    <Alert
                      variant={recordedPledge.status === 'CANCELLED' ? 'warning' : 'success'}
                      title={`In-kind pledge: ${pledgeStatus.label}`}
                    >
                      <p>
                        {recordedPledge.status === 'RECORDED'
                          ? 'Your pledge is recorded and awaiting administrator confirmation.'
                          : recordedPledge.status === 'CONFIRMED'
                            ? 'An administrator confirmed this in-kind pledge.'
                            : 'This in-kind pledge was cancelled by an administrator.'}
                      </p>
                      <ul className="pledge-items">
                        {(recordedPledge.items || []).map((item) => (
                          <li key={item.id}>
                            <span>{item.itemName}</span>
                            <strong>{item.quantity} {item.unit}</strong>
                          </li>
                        ))}
                      </ul>
                      {recordedPledge.deliveryNotes && (
                        <p className="small">Delivery notes: {recordedPledge.deliveryNotes}</p>
                      )}
                    </Alert>
                  )}

                  {canReceiveDonations ? (
                    <div className="donation-options">
                      <Link
                        className="donation-option"
                        to={`/donor/donations?requestId=${request.id}&type=financial`}
                      >
                        <strong>Financial donation</strong>
                        <span>Contribute funds toward the requested relief supplies.</span>
                      </Link>
                      <button
                        type="button"
                        className="donation-option donation-option--button"
                        onClick={() => setShowInKindModal(true)}
                      >
                        <strong>Offer in-kind donation</strong>
                        <span>Pledge physical goods from the requested resource list or add custom items.</span>
                      </button>
                    </div>
                  ) : (
                    <Alert variant="info" title="Donations are closed">
                      Only approved or in-progress requests can receive donations.
                    </Alert>
                  )}
                </>
              ) : (
                <Alert variant="info" title="Donor access required">
                  Sign in with a donor account to contribute to this request.
                </Alert>
              )}
            </Card>
          </div>
        </div>

        <aside className="detail-grid__side">
          <Card title="Donation progress">
            <div className="progress-summary">
              <div
                className="progress-bar"
                role="progressbar"
                aria-label="Donation progress"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={Math.round(percentage)}
              >
                <span style={{ width: `${percentage}%` }} />
              </div>
              <p className="progress-summary__percent">{Math.round(percentage)}% fulfilled</p>
              <p className="small muted">{progress.summary}</p>
              <dl className="detail-list">
                <div className="detail-row"><dt>Resource items</dt><dd>{progress.totalResourceItems}</dd></div>
                <div className="detail-row"><dt>Quantity needed</dt><dd>{progress.totalQuantityNeeded}</dd></div>
                <div className="detail-row"><dt>Quantity fulfilled</dt><dd>{progress.totalQuantityFulfilled}</dd></div>
              </dl>
            </div>
          </Card>
        </aside>
      </div>

      <InKindDonationModal
        open={showInKindModal}
        request={request}
        onClose={() => setShowInKindModal(false)}
        onRecorded={(donation) => {
          setRecordedPledge(donation);
          setRefreshKey((key) => key + 1);
        }}
      />
    </div>
  );
}
