import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import api from '../api/api';
import { geocodeAddress } from '../utils/googleMaps';

const LocationPicker = lazy(() => import('../components/LocationPicker'));

const URGENCY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

const emptyResource = () => ({ resourceName: '', quantityNeeded: '', unit: '' });

const initialForm = {
  title: '',
  description: '',
  location: '',
  latitude: '',
  longitude: '',
  urgencyLevel: 'MEDIUM',
  attachmentUrl: '',
};

export default function SubmitAidRequest() {
  const [form, setForm] = useState(initialForm);
  const [resources, setResources] = useState([emptyResource()]);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [submitted, setSubmitted] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleResourceChange = (index, event) => {
    const { name, value } = event.target;
    setResources((current) => current.map((item, i) => (
      i === index ? { ...item, [name]: value } : item
    )));
    setErrors((current) => ({ ...current, [`${name}-${index}`]: undefined }));
  };

  const addResource = () => {
    setResources((current) => [...current, emptyResource()]);
  };

  const removeResource = (index) => {
    setResources((current) => current.filter((_, i) => i !== index));
    setErrors({});
  };

  const validate = () => {
    const fieldErrors = {};
    if (!form.title.trim()) fieldErrors.title = 'Title is required';
    else if (form.title.trim().length > 150) fieldErrors.title = 'Title must be at most 150 characters';

    if (!form.description.trim()) fieldErrors.description = 'Situation description is required';
    else if (form.description.trim().length > 5000) fieldErrors.description = 'Description must be at most 5000 characters';

    if (!form.location.trim()) fieldErrors.location = 'Affected location is required';

    if (form.latitude !== '') {
      const latitude = Number(form.latitude);
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        fieldErrors.latitude = 'Latitude must be between -90 and 90';
      }
    }
    if (form.longitude !== '') {
      const longitude = Number(form.longitude);
      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        fieldErrors.longitude = 'Longitude must be between -180 and 180';
      }
    }
    if ((form.latitude === '') !== (form.longitude === '')) {
      fieldErrors.latitude = fieldErrors.latitude || 'Enter both latitude and longitude, or leave both blank';
      fieldErrors.longitude = fieldErrors.longitude || 'Enter both latitude and longitude, or leave both blank';
    }
    if (!form.urgencyLevel) fieldErrors.urgencyLevel = 'Urgency level is required';

    resources.forEach((item, index) => {
      if (!item.resourceName.trim()) {
        fieldErrors[`resourceName-${index}`] = 'Resource name is required';
      }
      const quantity = Number(item.quantityNeeded);
      if (!item.quantityNeeded || !Number.isInteger(quantity) || quantity <= 0) {
        fieldErrors[`quantityNeeded-${index}`] = 'Enter a whole number greater than 0';
      }
      if (!item.unit.trim()) {
        fieldErrors[`unit-${index}`] = 'Unit is required';
      }
    });

    return fieldErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitted(null);
    setFeedback(null);
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setSubmitting(true);
    try {
      let latitude = form.latitude === '' ? null : Number(form.latitude);
      let longitude = form.longitude === '' ? null : Number(form.longitude);
      if (latitude == null || longitude == null) {
        const geocoded = await geocodeAddress(form.location.trim());
        if (geocoded) {
          latitude = geocoded.latitude;
          longitude = geocoded.longitude;
        }
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        location: form.location.trim(),
        latitude,
        longitude,
        urgencyLevel: form.urgencyLevel,
        attachmentUrl: form.attachmentUrl.trim() || null,
        resources: resources.map((item) => ({
          resourceName: item.resourceName.trim(),
          quantityNeeded: Number(item.quantityNeeded),
          unit: item.unit.trim(),
        })),
      };

      const { data } = await api.post('/api/requests', payload);
      setSubmitted(data);
      setForm(initialForm);
      setResources([emptyResource()]);
      setErrors({});
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setErrors(data.errors);
      setFeedback({ variant: 'error', text: data?.message || 'Unable to submit your aid request' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Submit aid request</h1>
          <p className="muted">Tell us what happened and what relief supplies are needed.</p>
        </div>
        <Link className="btn btn--secondary btn--sm" to="/requests/my">View my requests</Link>
      </div>

      {submitted && (
        <Alert variant="success" title={`Request submitted: ${submitted.referenceNumber}`}>
          Your request is now <strong>Pending Verification</strong>. You can track its status on the{' '}
          <Link to="/requests/my">My Requests</Link> page.
        </Alert>
      )}
      {feedback && <Alert variant={feedback.variant}>{feedback.text}</Alert>}

      <form onSubmit={handleSubmit} noValidate>
        <Card title="Request details" subtitle="Fields marked as required help us verify and respond faster.">
          <Input
            label="Request title"
            name="title"
            placeholder="e.g. Drinking water for evacuation center"
            value={form.title}
            onChange={handleChange}
            error={errors.title}
          />

          <div className="field">
            <label className="field__label" htmlFor="description">Situation description</label>
            <textarea
              id="description"
              name="description"
              className={`input input--textarea ${errors.description ? 'input--error' : ''}`.trim()}
              placeholder="Describe the disaster situation, who is affected, and any urgent needs."
              value={form.description}
              onChange={handleChange}
              aria-invalid={errors.description ? 'true' : undefined}
            />
            {errors.description && <small className="field__error">{errors.description}</small>}
          </div>

          <Suspense fallback={<div className="map-shell map-shell--picker map-shell--loading">Loading location picker...</div>}>
            <LocationPicker
              location={form.location}
              latitude={form.latitude}
              longitude={form.longitude}
              errors={errors}
              onChange={(patch) => {
                setForm((current) => ({ ...current, ...patch }));
                setErrors((current) => {
                  const next = { ...current };
                  Object.keys(patch).forEach((key) => { next[key] = undefined; });
                  return next;
                });
              }}
            />
          </Suspense>

          <div className="field">
            <label className="field__label" htmlFor="urgencyLevel">Urgency level</label>
            <select
              id="urgencyLevel"
              name="urgencyLevel"
              className={`input ${errors.urgencyLevel ? 'input--error' : ''}`.trim()}
              value={form.urgencyLevel}
              onChange={handleChange}
            >
              {URGENCY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            {errors.urgencyLevel && <small className="field__error">{errors.urgencyLevel}</small>}
          </div>

          <Input
            label="Supporting image URL (optional)"
            name="attachmentUrl"
            type="url"
            placeholder="https://example.com/photo.jpg"
            value={form.attachmentUrl}
            onChange={handleChange}
            error={errors.attachmentUrl}
          />
          <small className="field__hint">Paste a link to a photo that shows the situation or affected area.</small>
        </Card>

        <Card
          title="Requested resources"
          subtitle="Add at least one item with the quantity and unit needed."
          className="section-title request-resource-card"
        >
          <div className="resource-list">
            {resources.map((item, index) => (
              <div className="resource-row" key={index}>
                <Input
                  label="Resource name"
                  name="resourceName"
                  placeholder="e.g. Bottled water"
                  value={item.resourceName}
                  onChange={(event) => handleResourceChange(index, event)}
                  error={errors[`resourceName-${index}`]}
                />
                <Input
                  label="Quantity"
                  name="quantityNeeded"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="e.g. 50"
                  value={item.quantityNeeded}
                  onChange={(event) => handleResourceChange(index, event)}
                  error={errors[`quantityNeeded-${index}`]}
                />
                <Input
                  label="Unit"
                  name="unit"
                  placeholder="e.g. boxes"
                  value={item.unit}
                  onChange={(event) => handleResourceChange(index, event)}
                  error={errors[`unit-${index}`]}
                />
                <Button
                  type="button"
                  variant="danger"
                  className="btn--sm resource-row__remove"
                  onClick={() => removeResource(index)}
                  disabled={resources.length === 1}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
          <Button type="button" variant="secondary" className="btn--sm" onClick={addResource}>
            Add another resource
          </Button>

          <div className="form-actions request-resource-card__actions">
            <Button type="submit" loading={submitting} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit request'}
            </Button>
            <Link className="btn btn--secondary" to="/requester/dashboard">Cancel</Link>
          </div>
        </Card>
      </form>
    </div>
  );
}
