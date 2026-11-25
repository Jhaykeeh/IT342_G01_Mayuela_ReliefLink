export default function Alert({ variant = 'info', title, children, className = '' }) {
  return (
    <div className={`alert alert--${variant} ${className}`.trim()} role={variant === 'error' ? 'alert' : 'status'}>
      {title && <strong className="alert__title">{title}</strong>}
      {children && <div className="alert__text">{children}</div>}
    </div>
  );
}
