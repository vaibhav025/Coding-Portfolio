export function ByteIcon({ size = 100 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M30 34h40c12 0 20 8 20 20v14c0 12-8 20-20 20H30c-12 0-20-8-20-20V54c0-12 8-20 20-20ZM27 52h46c4 0 7 3 7 7v6c0 4-3 7-7 7H27c-4 0-7-3-7-7v-6c0-4 3-7 7-7ZM50 34c0-9 2-14 8-18M68 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z" />
      <rect x="36" y="57" width="5.4" height="10" rx="2.7" fill="currentColor" stroke="none" /><rect x="58" y="57" width="5.4" height="10" rx="2.7" fill="currentColor" stroke="none" />
    </svg>
  );
}
export const Arrow = () => (
  <svg className="arrow" width="17" height="17" viewBox="0 0 17 17" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M1 16 16 1M6 1h10v10" /></svg>
);
