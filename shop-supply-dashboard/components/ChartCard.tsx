'use client';

import React from 'react';
import Link from 'next/link';

interface ChartCardProps {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  chartSlot: React.ReactNode;
  summarySlot?: React.ReactNode;
  detailHref: string;
  animDelay?: string;
}

export default function ChartCard({
  id,
  title,
  subtitle,
  icon,
  chartSlot,
  summarySlot,
  detailHref,
  animDelay = '0s',
}: ChartCardProps) {
  return (
    <div className="chart-card" style={{ animationDelay: animDelay }} id={id}>
      <div className="chart-card__header">
        <div className="chart-card__title-group">
          <span className="chart-card__icon">{icon}</span>
          <div>
            <h3 className="chart-card__title">{title}</h3>
            <p className="chart-card__subtitle">{subtitle}</p>
          </div>
        </div>
        <Link href={detailHref} className="view-details-btn">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
          View Details
        </Link>
      </div>

      {summarySlot && (
        <div className="chart-card__summary">{summarySlot}</div>
      )}

      <div className="chart-card__body">
        <div className="chart-card__chart-wrap">
          {chartSlot}
        </div>
      </div>
    </div>
  );
}
