import { useEffect, useState } from 'react';
import Alert from './Alert';
import Button from './Button';
import Input from './Input';
import api from '../api/api';

const MAX_ITEMS = 25;
const emptyItem = () => ({ itemName: '', quantity: '', unit: '' });

export default function InKindDonationModal({ open, request, onClose, onRecorded }) {
  const [items, setItems] = useState([]);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setItems([]);
    setDeliveryNotes('');
    setErrors({});
    setFeedback('');
    setSubmitting(false);
  }, [open, request?.id]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open || !request) return null;

  const addResource = (resource) => {
    setItems((current) => {
      if (current.length >= MAX_ITEMS) return current;
      const added = current.some((item) => (
        item.itemName.trim().toLowerCase() === resource.resourceName.trim().toLowerCase()
        && item.unit.trim().toLowerCase() === resource.unit.trim().toLowerCase()
      ));
      if (added) return current;
      return [...current, {
        itemName: resource.resourceName,
        quantity: '',
        unit: resource.unit,
      }];
    });
    setErrors((current) => ({ ...current, items: undefined }));
  };

  const addCustomItem = () => {
    setItems((current) => (current.length >= MAX_ITEMS ? current : [...current, emptyItem()]));
    setErrors((current) => ({ ...current, items: undefined }));
  };

  const updateItem = (index, event) => {
    const { name, value } = event.target;
    setItems((current) => current.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [name]: value } : item
    )));
    setErrors((current) => ({ ...current, [`${name}-${index}`]: undefined }));
  };

  const removeItem = (index) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setErrors({});
  };

  const validate = () => {
    const fieldErrors = {};
    if (!items.length) fieldErrors.items = 'Add at least one item to donate';

    items.forEach((item, index) => {
      if (!item.itemName.trim()) {
        fieldErrors[`itemName-${index}`] = 'Item name is required';
      } else if (item.itemName.trim().length > 150) {
        fieldErrors[`itemName-${index}`] = 'Item name must be at most 150 characters';
      }

      const quantity = Number(item.quantity);
      if (!item.quantity || !Number.isInteger(quantity) || quantity <= 0) {
        fieldErrors[`quantity-${index}`] = 'Enter a whole number greater than 0';
      } else if (quantity > 1000000) {
        fieldErrors[`quantity-${index}`] = 'Quantity is too large';
      }

      if (!item.unit.trim()) {
        fieldErrors[`unit-${index}`] = 'Unit is required';
      } else if (item.unit.trim().length > 50) {
        fieldErrors[`unit-${index}`] = 'Unit must be at most 50 characters';
      }
    });

    if (deliveryNotes.trim().length > 1000) {
      fieldErrors.deliveryNotes = 'Delivery notes must be at most 1000 characters';
    }

    return fieldErrors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback('');
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length) return;

    setSubmitting(true);
    try {
      const { data } = await api.post('/api/donations/in-kind', {
        requestId: request.id,
        items: items.map((item) => ({
          itemName: item.itemName.trim(),
          quantity: Number(item.quantity),
          unit: item.unit.trim(),
        })),
        deliveryNotes: deliveryNotes.trim() || null,
      });
      onRecorded(data);
      onClose();
    } catch (err) {
      const data = err.response?.data;
      const firstFieldError = data?.errors ? Object.values(data.errors)[0] : null;
      setFeedback(firstFieldError || data?.message || 'Unable to record your in-kind donation');
    } finally {
      setSubmitting(false);
    }
  };

  const isResourceAdded = (resource) => items.some((item) => (
    item.itemName.trim().toLowerCase() === resource.resourceName.trim().toLowerCase()
    && item.unit.trim().toLowerCase() === resource.unit.trim().toLowerCase()
  ));

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="in-kind-donation-title">
        <header className="modal__header">
          <div>
            <h2 id="in-kind-donation-title">Offer in-kind donation</h2>
            <p className="small muted">{request.title} · {request.referenceNumber}</p>
          </div>
          <Button type="button" variant="ghost" className="btn--sm" onClick={onClose} disabled={submitting}>
            Close
          </Button>
        </header>

        <div className="modal__body">
          {feedback && <Alert variant="error">{feedback}</Alert>}
          <Alert variant="info" title="Pledges need administrator confirmation">
            Your pledge will be saved as <strong>Recorded</strong>. An administrator will review it and mark it
            <strong> Confirmed</strong> or <strong>Cancelled</strong>.
          </Alert>

          <form onSubmit={handleSubmit} noValidate>
            <div className="field">
              <span className="field__label">Needed resources</span>
              <div className="quick-resources">
                {request.resources.map((resource) => {
                  const added = isResourceAdded(resource);
                  return (
                    <button
                      key={resource.id}
                      type="button"
                      className={`quick-resource ${added ? 'quick-resource--added' : ''}`.trim()}
                      onClick={() => addResource(resource)}
                      disabled={added || items.length >= MAX_ITEMS}
                    >
                      {resource.resourceName} · {resource.quantityNeeded} {resource.unit}
                    </button>
                  );
                })}
              </div>
              <Button
                type="button"
                variant="secondary"
                className="btn--sm"
                onClick={addCustomItem}
                disabled={items.length >= MAX_ITEMS}
              >
                Add custom item
              </Button>
              <small className="field__hint">
                Select a needed resource above or add a custom item, then enter the quantity you can provide.
              </small>
              {errors.items && <small className="field__error">{errors.items}</small>}
            </div>

            {items.length > 0 && (
              <div className="resource-list">
                {items.map((item, index) => (
                  <div className="resource-row" key={index}>
                    <Input
                      label="Item / resource type"
                      name="itemName"
                      placeholder="e.g. Bottled water"
                      value={item.itemName}
                      onChange={(event) => updateItem(index, event)}
                      error={errors[`itemName-${index}`]}
                    />
                    <Input
                      label="Quantity"
                      name="quantity"
                      type="number"
                      min="1"
                      step="1"
                      placeholder="e.g. 20"
                      value={item.quantity}
                      onChange={(event) => updateItem(index, event)}
                      error={errors[`quantity-${index}`]}
                    />
                    <Input
                      label="Unit"
                      name="unit"
                      placeholder="e.g. boxes"
                      value={item.unit}
                      onChange={(event) => updateItem(index, event)}
                      error={errors[`unit-${index}`]}
                    />
                    <Button
                      type="button"
                      variant="danger"
                      className="btn--sm resource-row__remove"
                      onClick={() => removeItem(index)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <div className="field">
              <label className="field__label" htmlFor="in-kind-delivery-notes">
                Delivery / dropoff notes (optional)
              </label>
              <textarea
                id="in-kind-delivery-notes"
                name="deliveryNotes"
                className={`input input--textarea ${errors.deliveryNotes ? 'input--error' : ''}`.trim()}
                placeholder="Share dropoff timing, contact instructions, or other delivery details."
                value={deliveryNotes}
                maxLength={1000}
                onChange={(event) => {
                  setDeliveryNotes(event.target.value);
                  setErrors((current) => ({ ...current, deliveryNotes: undefined }));
                }}
                aria-invalid={errors.deliveryNotes ? 'true' : undefined}
              />
              <small className="field__hint">{deliveryNotes.length}/1000 characters</small>
              {errors.deliveryNotes && <small className="field__error">{errors.deliveryNotes}</small>}
            </div>

            <div className="form-actions modal__actions">
              <Button type="submit" loading={submitting} disabled={submitting || !items.length}>
                {submitting ? 'Recording...' : 'Record in-kind pledge'}
              </Button>
              <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
