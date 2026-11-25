import { useId, useState } from 'react';

export default function PasswordInput({ label, error, hint, id, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;
  const [visible, setVisible] = useState(false);
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <div className="field__label-row">
        <label className="field__label" htmlFor={inputId}>{label}</label>
        <button
          type="button"
          className="input-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      <input
        id={inputId}
        className={`input ${error ? 'input--error' : ''}`.trim()}
        type={visible ? 'text' : 'password'}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && <small className="field__hint" id={hintId}>{hint}</small>}
      {error && <small className="field__error" id={errorId}>{error}</small>}
    </div>
  );
}
