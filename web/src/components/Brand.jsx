export default function Brand({ compact = false }) {
  return (
    <span className={`brand ${compact ? 'brand--compact' : ''}`.trim()}>
      <span className="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3Z" fill="currentColor" />
          <path d="M12 7v10M7 12h10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      </span>
      <span className="brand__name">ReliefLink</span>
    </span>
  );
}
