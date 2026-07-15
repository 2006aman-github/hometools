/**
 * EmptyState
 * ----------
 * Shown when nobody has added anything to the shared clipboard yet.
 * An invitation to act, not just a blank void.
 */
export default function EmptyState() {
  return (
    <div className="empty-state">
      <svg
        className="empty-state__drop"
        width="56"
        height="56"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <path
          d="M50 18 C 50 18 74 50 74 65 A 24 24 0 1 1 26 65 C 26 50 50 18 50 18 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
      <p className="empty-state__title">Nothing here yet</p>
      <p className="empty-state__subtitle">Add some text above and it'll show up on every device, instantly.</p>
    </div>
  );
}
