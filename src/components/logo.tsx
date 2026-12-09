/** Harpy head in profile: raised crest, sharp eye, hooked beak. Same drawing as app/icon.svg. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="16" fill="#1f4e79" />
      <path d="M20 22 7 8l21 9zM27 17 24 5l13 11z" fill="#fff" />
      <path d="M16 64c-3-19 1-35 9-44 7-6 19-4 23 4l1 4c-9 1-14 6-14 14 0 8 3 15 8 22z" fill="#fff" />
      <path d="M46 21c9 2 13 10 10 23-2-5-5-7-9-8l-10-1c0-5 4-8 11-8z" fill="#d9922e" />
      <path d="m31 21 13 3-2 3c-3 3-8 1-8-3z" fill="#0f243a" />
      <circle cx="38" cy="25.5" r="1.7" fill="#d9922e" />
    </svg>
  );
}
