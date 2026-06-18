'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { fmtUSD } from '@/lib/utils';
import { exportDashboard } from '@/lib/exportData';
import { DashboardResponse, Granularity } from '@/types';
import ChartCard from '@/components/ChartCard';
import StatPill from '@/components/StatPill';

const Q1Chart = dynamic(() => import('@/components/Q1Chart'), { ssr: false });
const Q2Chart = dynamic(() => import('@/components/Q2Chart'), { ssr: false });
const Q3Chart = dynamic(() => import('@/components/Q3Chart'), { ssr: false });
const Q4Chart = dynamic(() => import('@/components/Q4Chart'), { ssr: false });

export default function DashboardPage() {
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [workcell,    setWorkcell]    = useState('');
  const [workcells,   setWorkcells]   = useState<string[]>([]);
  const [data,        setData]        = useState<DashboardResponse | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [exporting,   setExporting]   = useState(false);
  const [now,         setNow]         = useState('');

  useEffect(() => {
    setNow(new Date().toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' }));
  }, []);

  useEffect(() => {
    fetch('/api/workcells')
      .then(r => r.json())
      .then((d: unknown) => { if (Array.isArray(d)) setWorkcells(d as string[]); })
      .catch(console.error);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ granularity, metric: 'cost', workcell });
      const res    = await fetch(`/api/dashboard?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      setData(await res.json() as DashboardResponse);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [granularity, workcell]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleExport = async () => {
    if (!data) return;
    setExporting(true);
    await new Promise(r => setTimeout(r, 150));
    exportDashboard(data, granularity);
    setExporting(false);
  };

  // Handles both normal (data.Q1.data) and shiftly (data.Q1.series) modes
  const totalQ1 = data
    ? data.Q1.series?.length
      ? data.Q1.series.reduce((acc, s) => acc + s.data.reduce((a, b) => a + b, 0), 0)
      : (data.Q1.data || []).reduce((a, b) => a + b, 0)
    : 0;

  const peakQ1 = data
    ? data.Q1.series?.length
      ? Math.max(...data.Q1.series.flatMap(s => s.data), 0)
      : Math.max(...(data.Q1.data?.length ? data.Q1.data : [0]))
    : 0;

  const totalQ4  = data ? (data.Q4.usage || []).reduce((a, b) => a + b, 0) : 0;
  const topOp    = data?.Q4.labels?.[0] ?? '—';
  const topOpVal = data?.Q4.usage?.[0] ?? 0;
  const topMach  = data?.Q3.labels?.[0] ?? '—';

  const detailParams = `granularity=${granularity}&workcell=${encodeURIComponent(workcell)}&metric=cost`;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="app-header__left">
          <div className="logo-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2L2 7l10 5 10-5-10-5z" stroke="#00e5ff" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M2 17l10 5 10-5" stroke="#00e676" strokeWidth="2" strokeLinejoin="round"/>
              <path d="M2 12l10 5 10-5" stroke="#ffab40" strokeWidth="2" strokeLinejoin="round"/>
            </svg>
          </div>
          <div>
            <h1 className="app-header__title">Shop Supply Dashboard</h1>
            <p className="app-header__sub">Epoxy &amp; Solder Paste · Photonic</p>
          </div>
        </div>
        <div className="app-header__right">
          <span className="badge badge--year">YEAR: {data?.Year ?? new Date().getFullYear()}</span>
          {now && <span className="badge badge--time">{now}</span>}
          <button className="export-btn" onClick={handleExport} disabled={!data || exporting}>
            {exporting ? <span className="spinner" /> : (
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
              </svg>
            )}
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>
      </header>

      {/* ── KPI Row ── */}
      <div className="kpi-row">
        {[
          { label: 'Total Supply Cost',    value: loading ? '…' : fmtUSD(totalQ1),  meta: `${granularity} view`,                       accent: '#00e5ff' },
          { label: 'Total Operator Usage', value: loading ? '…' : fmtUSD(totalQ4),  meta: `${data?.Q4.labels?.length ?? 0} operators`, accent: '#00e676' },
          { label: 'Top Operator',         value: loading ? '…' : topOp,            meta: fmtUSD(topOpVal),                            accent: '#ffab40', name: true },
          { label: 'Top Machine',          value: loading ? '…' : topMach,          meta: `${data?.Q3.labels?.length ?? 0} machines`,  accent: '#d500f9', name: true },
        ].map(k => (
          <div key={k.label} className="kpi-card" style={{ '--kpi-accent': k.accent } as React.CSSProperties}>
            <span className="kpi-card__label">{k.label}</span>
            <span className={`kpi-card__value${k.name ? ' kpi-card__value--name' : ''}`}>{k.value}</span>
            <span className="kpi-card__meta">{k.meta}</span>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="filters">
        <div className="filter-group">
          <label>Granularity</label>
          <select value={granularity} onChange={e => setGranularity(e.target.value as Granularity)}>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
            <option value="daily">Daily (last 7d)</option>
            <option value="shiftly">Shift (last 7d)</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Workcell</label>
          <select value={workcell} onChange={e => setWorkcell(e.target.value)}>
            <option value="">All Workcells</option>
            {workcells.map(w => <option key={w} value={w}>{w}</option>)}
          </select>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="error-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>Database error: {error}</span>
          <button onClick={loadData} className="retry-btn">Retry</button>
        </div>
      )}

      {/* ── Charts Grid ── */}
      {loading ? (
        <div className="loading-state">
          <div className="loading-state__spinner"/>
          <p>Fetching live data from SQL Server…</p>
        </div>
      ) : !error && data ? (
        <div className="charts-grid">
          <ChartCard
            id="q1-card" animDelay="0.05s"
            title="Q1 · Supply Cost Trend"
            subtitle="Overall shop supply cost over time"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00e5ff" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>}
            chartSlot={<Q1Chart data={data.Q1} preview={true}/>}
            summarySlot={<>
              <StatPill label="Period Total" value={fmtUSD(totalQ1)}/>
              <StatPill label="Peak" value={fmtUSD(peakQ1)} accent="#00e676"/>
              <StatPill label="Avg / Period" value={fmtUSD(totalQ1 / Math.max(data.Q1.labels.length, 1))} accent="#ffab40"/>
              
            </>}
            detailHref={`/chart?q=1&${detailParams}`}
          />

          <ChartCard
            id="q2-card" animDelay="0.15s"
            title="Q2 · Machine vs Part Number"
            subtitle="Stacked consumption by part per machine"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00e676" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>}
            chartSlot={<Q2Chart data={data.Q2} preview={true}/>}
            summarySlot={<>
              <StatPill label="Machines" value={String(data.Q2.labels.length)} accent="#00e676"/>
              <StatPill label="Part Types" value={String(data.Q2.datasets.length)} accent="#ffab40"/>
              <StatPill label="Top Machine" value={data.Q2.labels[0] ?? '—'} accent="#00e5ff"/>
            </>}
            detailHref={`/chart?q=2&${detailParams}`}
          />

          <ChartCard
            id="q3-card" animDelay="0.25s"
            title="Q3 · Total Transactions vs Supply Consumption"
            subtitle="Total Transactions vs USD consumption per machine"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffab40" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>}
            chartSlot={<Q3Chart data={data.Q3} preview={true}/>}
            summarySlot={<>
              <StatPill label="Total Transactions" value={(data.Q3.output||[]).reduce((a,b)=>a+b,0).toLocaleString()} accent="#00e676"/>
              <StatPill label="Total Consumption" value={fmtUSD((data.Q3.consumption||[]).reduce((a,b)=>a+b,0))} accent="#ffab40"/>
              <StatPill label="Machines" value={String(data.Q3.labels.length)}/>
            </>}
            detailHref={`/chart?q=3&${detailParams}`}
          />

          <ChartCard
            id="q4-card" animDelay="0.35s"
            title="Q4 · Operator Supply Usage"
            subtitle="Top operators ranked by supply consumption"
            icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#d500f9" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>}
            chartSlot={<Q4Chart data={data.Q4} preview={true}/>}
            summarySlot={<>
              <StatPill label="Total Usage" value={fmtUSD(totalQ4)} accent="#d500f9"/>
              <StatPill label="Top Operator" value={topOp} accent="#ff4081"/>
              <StatPill label="Operators" value={String(data.Q4.labels.length)}/>
            </>}
            detailHref={`/chart?q=4&${detailParams}`}
          />
        </div>
      ) : null}

      <footer className="app-footer">
        © {data?.Year ?? new Date().getFullYear()} Jabil. All Rights Reserved.&nbsp;·&nbsp;Shop Supply Dashboard v2.0
      </footer>
    </div>
  );
}