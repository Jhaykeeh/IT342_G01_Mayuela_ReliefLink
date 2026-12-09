import { useEffect, useState } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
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

const STATUS_TABS = [
  { value: 'PENDING_VERIFICATION', label: 'Pending Verification' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
];

const formatDate = (value) => (value ? new Date(value).toLocaleString() : '—');

const statusMeta = (status) => STATUS_META[status] || { label: status, tone: 'neutral' };

const safeUrl = (value) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const isImageUrl = (value) => /\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(value || '');

export default function AdminRequests() {
  const [activeStatus, setActiveStatus] = useState('PENDING_VERIFICATION');
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState(null);
  const [remarks, setRemarks] = useState('');
  const [actionFeedback, setActionFeedback] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { page, size: 12, sort: 'createdAt,desc' };
    if (activeStatus) params.status = activeStatus;
    api.get('/api/admin/requests', { params })
      .then((res) => {
        if (!active) return;
        setRequests(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load aid requests');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [activeStatus, refreshKey, page]);

  useEffect(() => {
    if (!selected) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelected(null);
        setRemarks('');
        setActionFeedback(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selected]);

  const openRequest = (request) => {
    setSelected(request);
    setRemarks('');
    setActionFeedback(null);
  };

  const closeDrawer = () => {
    setSelected(null);
    setRemarks('');
    setActionFeedback(null);
  };

  const runAction = async (action, url, payload) => {
    setBusyAction(action);
    setActionFeedback(null);
    try {
      const { data } = await api.patch(url, payload);
      setSelected(data);
      setRemarks('');
      setActionFeedback({
        variant: 'success',
        text: `Request ${data.referenceNumber} is now ${statusMeta(data.status).label}.`,
      });
      setRefreshKey((value) => value + 1);
    } catch (err) {
      const data = err.response?.data;
      const fieldError = data?.errors ? Object.values(data.errors)[0] : null;
      setActionFeedback({ variant: 'error', text: fieldError || data?.message || 'Unable to update this request' });
    } finally {
      setBusyAction('');
    }
  };

  const approveRequest = () => runAction('APPROVED', `/api/admin/requests/${selected.id}/verify`, {
    status: 'APPROVED',
    remarks: remarks.trim() || null,
  });

  const rejectRequest = () => {
    if (!remarks.trim()) {
      setActionFeedback({ variant: 'error', text: 'A rejection reason is required.' });
      return;
    }
    runAction('REJECTED', `/api/admin/requests/${selected.id}/verify`, {
      status: 'REJECTED',
      remarks: remarks.trim(),
    });
  };

  const changeStatus = (status) => runAction(status, `/api/admin/requests/${selected.id}/status`, {
    status,
    remarks: remarks.trim() || null,
  });

  const renderHistory = (history) => {
    if (!history.length) return <p className="muted small">No status history yet.</p>;
    return (
      <ol className="timeline">
        {history.map((entry) => (
          <li className="timeline__item" key={entry.id}>
            <span className="timeline__dot" aria-hidden="true" />
            <div className="timeline__content">
              <p className="timeline__transition">
                {statusMeta(entry.previousStatus).label}
                {' → '}
                {statusMeta(entry.newStatus).label}
              </p>
              {entry.remarks && <p className="timeline__remarks">{entry.remarks}</p>}
              <p className="muted small">
                {entry.updatedByName} · {formatDate(entry.updatedAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    );
  };

  const renderActions = () => {
    const canVerify = selected.status === 'PENDING_VERIFICATION';
    const canUpdate = selected.status === 'APPROVED' || selected.status === 'IN_PROGRESS';
    if (!canVerify && !canUpdate) {
      return <p className="muted small">No further actions are available for this request.</p>;
    }
    const busy = Boolean(busyAction);
    return (
      <div className="action-panel">
        <h3>Admin action</h3>
        <div className="field">
          <label className="field__label" htmlFor="adminRemarks">
            Remarks {canVerify ? '(required to reject)' : '(optional)'}
          </label>
          <textarea
            id="adminRemarks"
            className="input input--textarea"
            placeholder={canVerify ? 'Explain the verification decision.' : 'Add an optional update note.'}
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
          />
        </div>
        <div className="form-actions">
          {canVerify && (
            <>
              <Button onClick={approveRequest} loading={busyAction === 'APPROVED'} disabled={busy}>
                Approve
              </Button>
              <Button
                variant="danger"
                onClick={rejectRequest}
                loading={busyAction === 'REJECTED'}
                disabled={busy}
              >
                Reject
              </Button>
            </>
          )}
          {canUpdate && selected.status === 'APPROVED' && (
            <Button
              variant="secondary"
              onClick={() => changeStatus('IN_PROGRESS')}
              loading={busyAction === 'IN_PROGRESS'}
              disabled={busy}
            >
              Mark In Progress
            </Button>
          )}
          {canUpdate && (
            <Button
              onClick={() => changeStatus('COMPLETED')}
              loading={busyAction === 'COMPLETED'}
              disabled={busy}
            >
              Mark Completed
            </Button>
          )}
        </div>
      </div>
    );
  };

  const attachment = selected ? safeUrl(selected.attachmentUrl) : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Request verification &amp; management</h1>
          <p className="muted">Review submitted aid requests, verify them, and track their progress.</p>
        </div>
      </div>

      <div className="filter-tabs" role="tablist" aria-label="Filter requests by status">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={activeStatus === tab.value}
            className={`filter-tab ${activeStatus === tab.value ? 'filter-tab--active' : ''}`.trim()}
            onClick={() => { setActiveStatus(tab.value); setPage(0); closeDrawer(); }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <Alert variant="error" title="Requests unavailable">{error}</Alert>}
      {loading ? (
        <Card title="Loading"><p className="muted">Loading aid requests...</p></Card>
      ) : !error && requests.length === 0 ? (
        <Card title="No requests in this status"><p className="muted">There are no requests to display here yet.</p></Card>
      ) : (
        <div className="request-queue">
          {requests.map((request) => {
            const status = statusMeta(request.status);
            return (
              <button
                key={request.id}
                type="button"
                className="request-queue-item"
                onClick={() => openRequest(request)}
              >
                <span className="request-queue-item__main">
                  <span className="request-queue-item__title">{request.title}</span>
                  <span className="muted small">
                    {request.referenceNumber} A� {request.requester.fullName} A� {request.location}
                  </span>
                </span>
                <span className="request-queue-item__meta">
                  <Badge tone={URGENCY_TONE[request.urgencyLevel] || 'neutral'}>{request.urgencyLevel}</Badge>
                  <Badge tone={status.tone}>{status.label}</Badge>
                  <span className="muted small">{formatDate(request.createdAt)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!loading && !error && requests.length > 0 && totalPages > 1 && (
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

      {selected && (
        <div
          className="drawer-overlay"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}
        >
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={`Request ${selected.referenceNumber}`}>
            <header className="drawer__header">
              <div>
                <p className="muted small">{selected.referenceNumber}</p>
                <h2>{selected.title}</h2>
              </div>
              <Button variant="ghost" className="btn--sm" onClick={closeDrawer}>Close</Button>
            </header>

            <div className="drawer__body">
              <div className="request-detail__badges">
                <Badge tone={statusMeta(selected.status).tone}>{statusMeta(selected.status).label}</Badge>
                <Badge tone={URGENCY_TONE[selected.urgencyLevel] || 'neutral'}>{selected.urgencyLevel}</Badge>
              </div>

              <dl className="detail-list">
                <div className="detail-row"><dt>Requester</dt><dd>{selected.requester.fullName}</dd></div>
                <div className="detail-row"><dt>Email</dt><dd>{selected.requester.email}</dd></div>
                <div className="detail-row"><dt>Contact number</dt><dd>{selected.requester.contactNumber || 'Not provided'}</dd></div>
                <div className="detail-row">
                  <dt>Affected location</dt>
                  <dd>
                    {selected.location}
                    {selected.latitude != null && selected.longitude != null
                      ? ` (${selected.latitude}, ${selected.longitude})`
                      : ''}
                  </dd>
                </div>
                <div className="detail-row"><dt>Submitted</dt><dd>{formatDate(selected.createdAt)}</dd></div>
                <div className="detail-row">
                  <dt>Verified by</dt>
                  <dd>{selected.verifiedBy ? selected.verifiedBy.fullName : 'Not yet verified'}</dd>
                </div>
              </dl>

              <section className="request-detail__section">
                <h3>Situation description</h3>
                <p className="request-detail__description">{selected.description}</p>
              </section>

              {selected.rejectionRemarks && (
                <Alert variant="error" title="Rejection remarks">{selected.rejectionRemarks}</Alert>
              )}

              <section className="request-detail__section">
                <h3>Requested resources</h3>
                <ul className="resource-items">
                  {selected.resources.map((resource) => (
                    <li key={resource.id}>
                      <strong>{resource.resourceName}</strong>
                      <span>{resource.quantityNeeded} {resource.unit}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="request-detail__section">
                <h3>Supporting attachment</h3>
                {!attachment ? (
                  <p className="muted small">No attachment provided.</p>
                ) : isImageUrl(attachment) ? (
                  <a href={attachment} target="_blank" rel="noopener noreferrer">
                    <img className="attachment-preview" src={attachment} alt="Supporting attachment" />
                  </a>
                ) : (
                  <a href={attachment} target="_blank" rel="noopener noreferrer">Open supporting attachment</a>
                )}
              </section>

              <section className="request-detail__section">
                <h3>Status history</h3>
                {renderHistory(selected.statusHistory)}
              </section>

              {actionFeedback && <Alert variant={actionFeedback.variant}>{actionFeedback.text}</Alert>}
              {renderActions()}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
