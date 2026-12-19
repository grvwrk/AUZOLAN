// Wordmark ('mono' kind) and monogram ported from Phase 01 core.js (AUZ.wordmark / AUZ.mark).
const G: Record<string, string> = {
  A: 'M0 14L5 0L10 14M2.2 9.4H7.8',
  U: 'M0 0V9.5C0 12.5 2.2 14 5 14C7.8 14 10 12.5 10 9.5V0',
  Z: 'M0 0H10L0 14H10',
  O: 'M5 0C8.6 0 10 3 10 7C10 11 8.6 14 5 14C1.4 14 0 11 0 7C0 3 1.4 0 5 0Z',
  L: 'M0 0V14H10',
  N: 'M0 14V0L10 14V0',
};
const WORD = 'AUZOLAN'.split('');
const ADV = 13;

export function Wordmark({ accent }: { accent?: string }) {
  const W = 6 * ADV + 10;
  const ac = accent ?? 'currentColor';
  return (
    <svg viewBox={`-3 -4 ${W + 6} 22`} role="img" aria-label="Auzolan wordmark" xmlns="http://www.w3.org/2000/svg">
      {WORD.map((g, i) => (
        <g key={i}>
          <path d={G[g]} transform={`translate(${i * ADV} 0)`} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="square" strokeLinejoin="miter" />
          {g === 'O' && <circle cx={i * ADV + 5} cy={7} r={1.5} fill={ac} />}
        </g>
      ))}
    </svg>
  );
}

export function Mark({ fg = '#F4F4F0', accent = '#C7FA75' }: { fg?: string; accent?: string }) {
  return (
    <svg viewBox="-2 -2 24 24" role="img" aria-label="Auzolan mark" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 19L10 2L18 19M5 13H15" fill="none" stroke={fg} strokeWidth="1.6" strokeLinecap="square" />
      <circle cx="10" cy="2" r="2.2" fill={accent} /><circle cx="2" cy="19" r="1.8" fill={fg} /><circle cx="18" cy="19" r="1.8" fill={fg} />
    </svg>
  );
}
