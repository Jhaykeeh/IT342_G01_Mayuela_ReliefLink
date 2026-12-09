import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';

const AidRequestMap = lazy(() => import('../components/AidRequestMap'));

const URGENCY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const RESOURCE_OPTIONS = ['Food', 'Water', 'Clothing', 'Hygiene Kits', 'First-Aid'];

const STATUS_META = {
  APPROVED: { label: 'Approved', tone: 'approved' },
  IN_PROGRESS: { label: 'In Progress', tone: 'in-progress' },
};

const URGENCY_TONE = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const EMPTY_FILTERS = { location: '', urgency: '', resourceType: '' };

const statusMeta = (status) => STATUS_META[status] || { label: status, tone: 'neutral' };

export default function BrowseAidRequests() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [requests, setRequests] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const view = searchParams.get('view') === 'map' ? 'map' : 'list';

  const setView = (nextView) => {
    const params = new URLSearchParams(searchParams);
    if (nextView === 'map') params.set('view', 'map');
    else params.delete('view');
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { page, size: 12, sort: 'createdAt,desc' };
    if (filters.location.trim()) params.location = filters.location.trim();
    if (filters.urgency) params.urgency = filters.urgency;
    if (filters.resourceType) params.resourceType = filters.resourceType;

    api.get('/api/requests/verified', { params })
      .then((res) => {
        if (!active) return;
        setRequests(res.data.content || []);
        setTotalPages(res.data.totalPages || 0);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Unable to load verified aid requests');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, page]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setPage(0);
    setFilters({ ...form });
  };

  const resetFilters = () => {
    setForm(EMPTY_FILTERS);
    setPage(0);
    setFilters({ ...EMPTY_FILTERS });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Browse aid requests</h1>
          <p className="muted">Search verified requests and see where help is needed most.</p>
        </div>
        <div className="view-toggle" role="group" aria-label="Request view">
          <button
            type="button"
            className={`filter-tab ${view === 'list' ? 'filter-tab--active' : ''}`.trim()}
            onClick={() => setView('list')}
          >
            List
          </button>
          <button
            type="button"
            className={`filter-tab ${view === 'map' ? 'filter-tab--active' : ''}`.trim()}
            onClick={() => setView('map')}
          >
            Map
          </button>
        </div>
      </div>

      <Card
        title="Search and filters"
        subtitle="Only approved and in-progress requests are shown here."
        className="section-title"
      >
        <form onSubmit={handleSubmit} className="filter-form">
          <Input
            label="Location or keyword"
            name="location"
            placeholder="Search location, title, or description"
            value={form.location}
            onChange={handleChange}
          />
          <div className="field">
            <label className="field__label" htmlFor="browseUrgency">Urgency level</label>
            <select
              id="browseUrgency"
              name="urgency"
              className="input"
              value={form.urgency}
              onChange={handleChange}
            >
              <option value="">All urgency levels</option>
              {URGENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field__label" htmlFor="browseResourceType">Resource type</label>
            <select
              id="browseResourceType"
              name="resourceType"
              className="input"
              value={form.resourceType}
              onChange={handleChange}
            >
              <option value="">All resources</option>
              {RESOURCE_OPTIONS.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="filter-form__actions">
            <Button type="submit" loading={loading}>Search</Button>
            <Button type="button" variant="secondary" onClick={resetFilters}>Reset filters</Button>
          </div>
        </form>
      </Card>

      {error && <Alert variant="error" title="Requests unavailable">{error}</Alert>}
      {loading ? (
        <Card title="Loading"><p className="muted">Loading verified aid requests...</p></Card>
      ) : !error && requests.length === 0 ? (
        <Card title="No matching requests" className="placeholder-card">
          <p>No verified requests match your filters right now. Try a different location or reset the filters.</p>
          <Button type="button" variant="secondary" onClick={resetFilters}>Reset filters</Button>
        </Card>
      ) : view === 'map' ? (
        <Suspense fallback={<div className="map-shell map-shell--loading">Loading map...</div>}>
          <AidRequestMap requests={requests} />
        </Suspense>
      ) : (
        <div className="browse-grid">
          {requests.map((request) => {
            const status = statusMeta(request.status);
            return (
              <Card
                key={request.id}
                title={request.title}
                subtitle={`Reference: ${request.referenceNumber}`}
                actions={<Badge tone={status.tone}>{status.label}</Badge>}
                className="browse-card"
              >
                <div className="request-card__meta">
                  <Badge tone={URGENCY_TONE[request.urgencyLevel] || 'neutral'}>{request.urgencyLevel}</Badge>
                  <span className="muted small">{request.location}</span>
                </div>
                <p className="request-card__description">{request.description}</p>
                <ul className="resource-tags">
                  {request.resources.map((resource) => (
                    <li key={resource.id}>
                      <span>{resource.resourceName}</span>
                      <strong>{resource.quantityNeeded} {resource.unit}</strong>
                    </li>
                  ))}
                </ul>
                <div className="form-actions browse-card__actions">
                  <Link className="btn btn--secondary btn--sm" to={`/requests/${request.id}`}>View details</Link>
                  {user?.role === 'DONOR' && (
                    <Link className="btn btn--primary btn--sm" to={`/requests/${request.id}#donate`}>Donate</Link>
                  )}
                </div>
              </Card>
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
    </div>
  );
}
