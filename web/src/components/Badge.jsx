export default function Badge({ children, tone = 'neutral' }) {
  return <span className={`badge badge--${String(tone).toLowerCase()}`}>{children}</span>;
}
