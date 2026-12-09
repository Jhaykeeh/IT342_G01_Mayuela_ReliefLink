import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import api from '../api/api';

const STATUS_META = {
  RECORDED: { label: 'Recorded', tone: 'recorded' },
  CONFIRMED: { label: 'Confirmed', tone: 'confirmed' },
  CANCELLED: { label: 'Cancelled', tone: 'cancelled' },
  PAID: { label: 'Paid', tone: 'paid' },
};

const TYPE_META = {
  IN_KIND: { label: 'In-kind', tone: 'in-kind' },
  MONETARY: { label: 'Monetary', tone: 'monetary' },
};

const URGENCY_TONE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'RECORDED', label: 'Recorded / Pending Review' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const formatDate = (value) => (value ? new Date(value).toLocaleString() : 'Not available');
const formatAmount = (value) => new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
}).format(Number(value || 0));

const statusMeta = (status) => STATUS_META[status] || { label: status, tone: 'neutral' };
const typeMeta = (type) => TYPE_META[type] || { label: type, tone: 'neutral' };

export default function AdminMonitoring() {
  const [summary, setSummary] = useState(null);
  const [queue, setQueue] = useState([]);
  const [donations, setDonations] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [donationsLoading, setDonationsLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');
  const [donationsError, setDonationsError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [activeStatus, setActiveStatus] = useState('');
  const [donationType, setDonationType] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setSummaryLoading(true);
    setSummaryError('');
    Promise.all([
      api.get('/api/admin/monitoring/summary'),
      api.get('/api/admin/requests', { params: { status: 'PENDING_VERIFICATION', page: 0, size: 12, sort: 'createdAt,desc' } }),
    ])
      .then(([summaryResponse, queueResponse]) => {
        if (!active) return;
        setSummary(summaryResponse.data);
        setQueue(queueResponse.data.content || []);
      })
      .catch((err) => {
        if (active) setSummaryError(err.response?.data?.message || 'Unable to load monitoring summary');
      })
      .finally(() => { if (active) setSummaryLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  useEffect(() => {
    let active = true;
    setDonationsLoading(true);
    setDonationsError('');
    const params = { page, size: 12, sort: 'createdAt,desc' };
    if (activeStatus) params.status = activeStatus;
    if (donationType) params.donationType = donationType;

    api.get('/api/admin/donations', { params })
      .then((res) => {
        if (!active) return;
        setDonations(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
      })
      .catch((err) => {
        if (active) setDonationsError(err.response?.data?.message || 'Unable to load donation records');
      })
      .finally(() => { if (active) setDonationsLoading(false); });
    return () => { active = false; };
  }, [activeStatus, donationType, refreshKey, page]);

  const chooseStatus = (value) => {
    setActiveStatus(value);
    setPage(0);
    setFeedback(null);
  };

  const chooseType = (event) => {
    setDonationType(event.target.value);
    setPage(0);
    setFeedback(null);
  };

  const updateDonation = async (donation, status) => {
    if (status === 'CANCELLED') {
      const confirmed = window.confirm(
        `Cancel donation #${donation.id}? This action cannot be undone from the UI.`
      );
      if (!confirmed) return;
    }

    setBusyId(donation.id);
    setFeedback(null);
    try {
      const { data } = await api.patch(`/api/admin/donations/${donation.id}/confirm`, { status });
      setFeedback({
        variant: 'success',
        text: `Donation #${data.id} is now ${statusMeta(data.status).label}.`,
      });
      setRefreshKey((value) => value + 1);
    } catch (err) {
      setFeedback({
        variant: 'error',
        text: err.response?.data?.message || 'Unable to update this donation',
      });
    } finally {
      setBusyId(null);
    }
  };

  const renderDonationDetails = (donation) => {
    if (donation.donationType === 'MONETARY') {
      return <strong>{formatAmount(donation.amount)}</strong>;
    }
    const items = donation.items
      .map((item) => `${item.itemName} (${item.quantity} ${item.unit})`)
      .join(', ');
    return <span>{items}</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin monitoring dashboard</h1>
          <p className="muted">Review verification work, monitor donations, and confirm recorded pledges.</p>
        </div>
        <Link className="btn btn--primary btn--sm" to="/admin/requests">Open verification queue</Link>
      </div>

      {summaryError && <Alert variant="error" title="Monitoring summary unavailable">{summaryError}</Alert>}

      <section className="stats stats--monitoring section-title" aria-label="Monitoring summary">
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.totalAidRequests ?? 0}</span>
          <span className="stat-card__label">Total aid requests</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.pendingAidRequests ?? 0}</span>
          <span className="stat-card__label">Pending verification</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.verifiedAidRequests ?? 0}</span>
          <span className="stat-card__label">Verified requests</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.fulfilledRequests ?? 0}</span>
          <span className="stat-card__label">Fulfilled requests</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value stat-card__value--amount">
            {summaryLoading && !summary ? '-' : formatAmount(summary?.totalConfirmedMonetaryAmount)}
          </span>
          <span className="stat-card__label">Confirmed monetary</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.confirmedMonetaryDonations ?? 0}</span>
          <span className="stat-card__label">Monetary donations</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.recordedInKindPledges ?? 0}</span>
          <span className="stat-card__label">Recorded in-kind</span>
        </div>
        <div className="stat-card">
          <span className="stat-card__value">{summaryLoading && !summary ? '-' : summary?.confirmedInKindPledges ?? 0}</span>
          <span className="stat-card__label">Confirmed in-kind</span>
        </div>
      </section>

      <Card
        title="Aid request verification queue"
        subtitle="Requests waiting for an administrator decision."
        actions={<Link className="btn btn--secondary btn--sm" to="/admin/requests">View all</Link>}
        className="section-title"
      >
        {summaryLoading && queue.length === 0 ? (
          <p className="muted">Loading verification queue...</p>
        ) : queue.length === 0 ? (
          <p className="muted">No aid requests are waiting for verification.</p>
        ) : (
          <div className="request-queue">
            {queue.map((request) => (
              <Link key={request.id} className="request-queue-item" to={`/requests/${request.id}`}>
                <span className="request-queue-item__main">
                  <span className="request-queue-item__title">{request.title}</span>
                  <span className="muted small">
                    {request.referenceNumber} | {request.requester.fullName} | {request.location}
                  </span>
                </span>
                <span className="request-queue-item__meta">
                  <Badge tone={URGENCY_TONE[request.urgencyLevel] || 'neutral'}>{request.urgencyLevel}</Badge>
                  <Badge tone="pending">Pending</Badge>
                  <span className="muted small">{formatDate(request.createdAt)}</span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card
        title="Donation monitoring"
        subtitle="All recorded in-kind and monetary donations across verified aid requests."
        className="section-title"
      >
        <div className="monitoring-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="Filter donations by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value || 'all'}
                type="button"
                role="tab"
                aria-selected={activeStatus === tab.value}
                className={`filter-tab ${activeStatus === tab.value ? 'filter-tab--active' : ''}`.trim()}
                onClick={() => chooseStatus(tab.value)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label className="monitoring-filter" htmlFor="adminDonationType">
            <span>Donation type</span>
            <select id="adminDonationType" className="input" value={donationType} onChange={chooseType}>
              <option value="">All types</option>
              <option value="IN_KIND">In-kind</option>
              <option value="MONETARY">Monetary</option>
            </select>
          </label>
        </div>

        {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}
        {donationsError && <Alert variant="error" title="Donations unavailable">{donationsError}</Alert>}

        {donationsLoading ? (
          <p className="muted">Loading donation records...</p>
        ) : !donationsError && donations.length === 0 ? (
          <p className="muted">No donation records match these filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Donation</th>
                  <th scope="col">Donor</th>
                  <th scope="col">Aid request</th>
                  <th scope="col">Type</th>
                  <th scope="col">Details</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((donation) => {
                  const status = statusMeta(donation.status);
                  const type = typeMeta(donation.donationType);
                  const busy = busyId === donation.id;
                  return (
                    <tr key={donation.id}>
                      <td>
                        <strong>#{donation.id}</strong>
                        <span className="muted small data-table__stack">{formatDate(donation.createdAt)}</span>
                      </td>
                      <td>
                        <strong>{donation.donorName}</strong>
                        <span className="muted small data-table__stack">{donation.donorEmail}</span>
                      </td>
                      <td>
                        <Link to={`/requests/${donation.requestId}`}>{donation.requestTitle}</Link>
                        <span className="muted small data-table__stack">{donation.requestLocation}</span>
                      </td>
                      <td><Badge tone={type.tone}>{type.label}</Badge></td>
                      <td>
                        {renderDonationDetails(donation)}
                        {donation.deliveryNotes && (
                          <span className="muted small data-table__stack">{donation.deliveryNotes}</span>
                        )}
                      </td>
                      <td><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td>
                        {donation.status === 'RECORDED' ? (
                          <div className="table-actions">
                            <Button
                              className="btn--sm"
                              onClick={() => updateDonation(donation, 'CONFIRMED')}
                              loading={busy}
                              disabled={Boolean(busyId)}
                            >
                              Confirm
                            </Button>
                            <Button
                              variant="danger"
                              className="btn--sm"
                              onClick={() => updateDonation(donation, 'CANCELLED')}
                              disabled={Boolean(busyId)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <span className="muted small">No action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!donationsLoading && !donationsError && donations.length > 0 && totalPages > 1 && (
          <div className="form-actions section-title">
            <Button type="button" variant="secondary" onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
              Previous
            </Button>
            <span className="muted small">Page {page + 1} of {totalPages}</span>
            <Button type="button" variant="secondary" onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}>
              Next
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
