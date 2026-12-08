/** Harpy head seen from the front: two crest feathers, amber eyes, hooked beak. Same drawing as app/icon.svg. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="9" fill="#1f4e79" />
      <path d="M6 5l9 7h2l9-7-3 11c0 6-3 9-7 12-4-3-7-6-7-12z" fill="#fff" />
      <circle cx="12.5" cy="16" r="1.9" fill="#d9922e" />
      <circle cx="19.5" cy="16" r="1.9" fill="#d9922e" />
      <path d="M13.5 19h5L16 25z" fill="#0f243a" />
    </svg>
  );
}
