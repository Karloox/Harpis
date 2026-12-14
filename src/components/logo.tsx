/** H com o fio: dois pontos ligados, "da reunião à entrega". Mesmo desenho de app/icon.svg. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="16" fill="#1f4e79" />
      <path d="M19 14v36M45 14v36" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" />
      <path d="M19 38c11 0 15-12 26-12" stroke="#d9922e" strokeWidth="5" fill="none" />
      <circle cx="19" cy="38" r="6" fill="#d9922e" />
      <circle cx="45" cy="26" r="6" fill="#d9922e" />
    </svg>
  );
}
