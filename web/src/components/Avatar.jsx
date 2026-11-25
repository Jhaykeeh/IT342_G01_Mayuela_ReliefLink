export default function Avatar({ name = '', size = 'md', className = '' }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length
    ? `${parts[0][0]}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase()
    : '?';
  return (
    <span className={`avatar avatar--${size} ${className}`.trim()} aria-hidden="true">
      {initials}
    </span>
  );
}
