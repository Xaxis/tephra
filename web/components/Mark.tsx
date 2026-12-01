/** Tephra's mark: a vent and the strata its fall lays down, read as concentric arcs. */
export function Mark({ className = "brand-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="2.6" fill="currentColor" />
      <path
        d="M16 8.2a7.8 7.8 0 0 1 7.8 7.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8.2 16A7.8 7.8 0 0 1 12 9.3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M16 3.5A12.5 12.5 0 0 1 28.5 16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M22.3 26.8A12.5 12.5 0 0 1 3.5 16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.35"
      />
      <path
        d="M16 23.8a7.8 7.8 0 0 0 7.2-4.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
    </svg>
  );
}
