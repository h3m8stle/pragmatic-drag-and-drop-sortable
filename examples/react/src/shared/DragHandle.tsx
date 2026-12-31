export const DragHandle = ({ label, className = "" }: { label: string; className?: string }) => (
  <span
    className={`drag-handle ${className}`}
    data-handle=""
    role="button"
    tabIndex={0}
    aria-label={`Move ${label}`}
  >
    <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
      {[2, 8, 14].flatMap((y) =>
        [2, 8].map((x) => <circle key={`${x} ${y}`} cx={x} cy={y} r="1.5" />),
      )}
    </svg>
  </span>
);
