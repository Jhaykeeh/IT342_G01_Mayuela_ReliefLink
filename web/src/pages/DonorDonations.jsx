import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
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

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'RECORDED', label: 'Recorded' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'PAID', label: 'Paid' },
];

const PAGE_SIZE = 8;

const formatDate = (value) => (value ? new Date(value).toLocaleString() : 'Not available');
const formatAmount = (value) => new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
}).format(Number(value || 0));

export default function DonorDonations() {
  const [searchParams] = useSearchParams();
  const requestedType = (searchParams.get('type') || searchParams.get('donationType') || '').toUpperCase();
  const [donationType, setDonationType] = useState(
    ['MONETARY', 'IN_KIND'].includes(requestedType) ? requestedType : '',
  );
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { page, size: PAGE_SIZE };
    if (status) params.status = status;
    if (donationType) params.donationType = donationType;

    api.get('/api/donations/my', { params })
      .then((res) => { if (active) setData(res.data); })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load your donation history');
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [status, donationType, page]);

  const donations = data?.content || [];
  const totalPages = data?.totalPages || 0;
  const currentPage = data?.number || 0;
  const totalElements = data?.totalElements || 0;

  const chooseStatus = (value) => {
    setStatus(value);
    setPage(0);
  };

  const chooseType = (event) => {
    setDonationType(event.target.value);
    setPage(0);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My donations</h1>
          <p className="muted">Review your in-kind pledges and monetary contributions for verified aid requests.</p>
        </div>
        <Link className="btn btn--secondary btn--sm" to="/requests">Browse aid requests</Link>
      </div>

      <div className="monitoring-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="Filter donations by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={`filter-tab ${status === tab.value ? 'filter-tab--active' : ''}`.trim()}
              onClick={() => chooseStatus(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="monitoring-filter" htmlFor="donationTypeFilter">
          <span>Donation type</span>
          <select id="donationTypeFilter" className="input" value={donationType} onChange={chooseType}>
            <option value="">All types</option>
            <option value="IN_KIND">In-kind</option>
            <option value="MONETARY">Monetary</option>
          </select>
        </label>
      </div>

      {error && <Alert variant="error" title="Donations unavailable">{error}</Alert>}

      {loading ? (
        <Card title="Loading"><p className="muted">Loading your donation history...</p></Card>
      ) : !error && donations.length === 0 ? (
        <Card title="No donations found" className="placeholder-card">
          <p>You have no donations matching these filters yet.</p>
          {status || donationType ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => { setStatus(''); setDonationType(''); setPage(0); }}
            >
              Clear filters
            </button>
          ) : (
            <Link className="btn btn--primary" to="/requests">Find a request to support</Link>
          )}
        </Card>
      ) : (
        <>
          <p className="muted small monitoring-count">
            Showing {donations.length} of {totalElements} donation{totalElements === 1 ? '' : 's'}
          </p>

          <div className="request-list">
            {donations.map((donation) => {
              const statusMeta = STATUS_META[donation.status] || { label: donation.status, tone: 'neutral' };
              const typeMeta = TYPE_META[donation.donationType] || { label: donation.donationType, tone: 'neutral' };
              return (
                <Card
                  key={donation.id}
                  title={<Link to={`/requests/${donation.requestId}`}>{donation.requestTitle}</Link>}
                  subtitle={`Reference: ${donation.requestReferenceNumber} | ${donation.requestLocation}`}
                  actions={(
                    <span className="request-card__meta">
                      <Badge tone={typeMeta.tone}>{typeMeta.label}</Badge>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </span>
                  )}
                  className="donation-card"
                >
                  <div className="donation-card__details">
                    {donation.donationType === 'MONETARY' ? (
                      <div className="donation-card__amount">
                        <span className="muted small">Monetary contribution</span>
                        <strong>{formatAmount(donation.amount)}</strong>
                      </div>
                    ) : (
                      <div>
                        <p className="muted small donation-card__label">Pledged items</p>
                        <ul className="pledge-items">
                          {donation.items.map((item) => (
                            <li key={item.id}>
                              <span>{item.itemName}</span>
                              <strong>{item.quantity} {item.unit}</strong>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {donation.deliveryNotes && (
                      <div>
                        <p className="muted small donation-card__label">Delivery notes</p>
                        <p>{donation.deliveryNotes}</p>
                      </div>
                    )}
                  </div>

                  <div className="donation-card__footer">
                    <span className="muted small">Recorded {formatDate(donation.createdAt)}</span>
                    <Link to={`/requests/${donation.requestId}`}>Open linked request</Link>
                  </div>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="pagination" aria-label="Donation history pages">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setPage((value) => Math.max(0, value - 1))}
                disabled={currentPage === 0 || loading}
              >
                Previous
              </button>
              <span className="muted small">Page {currentPage + 1} of {totalPages}</span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setPage((value) => Math.min(totalPages - 1, value + 1))}
                disabled={currentPage >= totalPages - 1 || loading}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
