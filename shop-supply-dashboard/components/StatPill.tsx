'use client';

interface StatPillProps {
  label: string;
  value: string;
  accent?: string;
}

export default function StatPill({ label, value, accent = '#00e5ff' }: StatPillProps) {
  return (
    <div className="stat-pill" style={{ '--accent': accent } as React.CSSProperties}>
      <span className="stat-pill__label">{label}</span>
      <span className="stat-pill__value">{value}</span>
    </div>
  );
}
