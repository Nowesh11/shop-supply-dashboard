// ─── Colour palette (matches original Vibrant.css) ───────────────────────────
export const PALETTE = [
  '#00e5ff', // 0  electric cyan
  '#00e676', // 1  neon green
  '#ffab40', // 2  amber
  '#ff5252', // 3  vivid red
  '#d500f9', // 4  electric violet
  '#ff4081', // 5  hot pink
  '#40c4ff', // 6  sky blue
  '#c6ff00', // 7  electric lime
  '#ffea00', // 8  yellow
  '#69f0ae', // 9  mint
];

/** Solid colour by index, wraps around palette */
export function pColor(i: number): string {
  return PALETTE[i % PALETTE.length];
}

/** Same colour with alpha (default 0.6) */
export function pColorA(i: number, a = 0.6): string {
  const hex = PALETTE[i % PALETTE.length];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// ─── Number formatters ────────────────────────────────────────────────────────

/** Format a value as USD currency: 1500 → "USD 1.5K", 1200000 → "USD 1.20M" */
export function fmtUSD(v: number): string {
  if (v >= 1_000_000) return `USD ${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000)     return `USD ${(v / 1_000).toFixed(1)}K`;
  return `USD ${v.toFixed(2)}`;
}

/** Short tick label for chart Y-axis: 242341 → "242K", 1500000 → "1.5M" */
export function fmtTick(v: number): string {
  if (Math.abs(v) >= 1_000_000) return (v / 1_000_000).toFixed(1) + 'M';
  if (Math.abs(v) >= 1_000)     return (v / 1_000).toFixed(0) + 'K';
  return Math.round(v).toString();
}
