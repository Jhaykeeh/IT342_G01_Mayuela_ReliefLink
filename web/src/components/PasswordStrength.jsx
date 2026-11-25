import { passwordStrength } from '../utils/password';

export default function PasswordStrength({ value }) {
  const { score, label } = passwordStrength(value);
  return (
    <div className="strength" aria-live="polite">
      <div className="strength__bars" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span key={step} className={`strength__bar ${value && score >= step ? `strength__bar--${score <= 2 ? 'weak' : score === 3 ? 'fair' : 'strong'}` : ''}`.trim()} />
        ))}
      </div>
      <span className="strength__label">
        {value ? `Strength: ${label}` : 'Use 8-72 characters with a mix of letters, numbers, and symbols.'}
      </span>
    </div>
  );
}
