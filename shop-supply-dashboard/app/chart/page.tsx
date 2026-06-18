'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { fmtUSD } from '@/lib/utils';
import { exportDashboard } from '@/lib/exportData';
import { DashboardResponse, Granularity } from '@/types';

const Q1Chart = dynamic(() => import('@/components/Q1Chart'), { ssr: false });
const Q2Chart = dynamic(() => import('@/components/Q2Chart'), { ssr: false });
const Q3Chart = dynamic(() => import('@/components/Q3Chart'), { ssr: false });
const Q4Chart = dynamic(() => import('@/components/Q4Chart'), { ssr: false });

const CHART_META = {
  '1': { title: 'Q1 · Supply Cost Trend Over Time',              subtitle: 'Full period — overall shop supply cost',                          xAxis: 'Time Period', yAxis: 'Supply Cost (USD)',                           color: '#00e5ff' },
  '2': { title: 'Q2 · Machine vs. Part Number Consumption',      subtitle: 'Stacked bar — all machines & all part numbers',                  xAxis: 'Machine',     yAxis: 'Consumption (USD)',                           color: '#00e676' },
  '3': { title: 'Q3 · Machine Total Transactions vs Consumption', subtitle: 'Dual-axis — total transactions & USD consumption per machine',   xAxis: 'Machine',     yAxis: 'Total Transactions & Supply Consumption (USD)', color: '#ffab40' },
  '4': { title: 'Q4 · Operator vs. Supply Usage',                subtitle: 'All operators ranked by supply consumption (descending)',        xAxis: 'Operator',    yAxis: 'Supply Usage (USD)',                          color: '#d500f9' },
} as const;

function ChartDetailContent() {
  const params = useSearchParams();
  const q        = (params.get('q') || '1') as keyof typeof CHART_META;
  const initGran = (params.get('granularity') || 'monthly') as Granularity;
  const initWc   = params.get('workcell') || '';

  const meta = CHART_META[q] ?? CHART_META['1'];

  const [granularity, setGranularity] = useState<Granularity>(initGran);
  const [workcell,    setWorkcell]    = useState(initWc);
  const [workcells,   setWorkcells]   = useState<string[]>([]);
  const [data,        setData]        = useState<DashboardResponse | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string | null>(null);
  const [tableView,   setTableView]   = useState(false);
  const [exporting,   setExporting]   = useState(false);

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
      const p   = new URLSearchParams({ granularity, metric: 'cost', workcell });
      const res = await fetch(`/api/dashboard?${p}`);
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

  const renderChart = () => {
    if (!data) return null;
    if (q === '1') return <Q1Chart data={data.Q1} preview={false} />;
    if (q === '2') return <Q2Chart data={data.Q2} preview={false} />;
    if (q === '3') return <Q3Chart data={data.Q3} preview={false} />;
    if (q === '4') return <Q4Chart data={data.Q4} preview={false} />;
  };

  const renderTable = () => {
    if (!data) return null;
    if (q === '1') {
      return <DataTable
        headers={['Period', 'Supply Cost (USD)']}
        rows={(data.Q1.labels||[]).map((l,i) => [l, fmtUSD(data.Q1.data?.[i]??0)])}
      />;
    }
    if (q === '2') {
      const headers = ['Machine', ...data.Q2.datasets.map(d => d.label)];
      const rows    = data.Q2.labels.map((l,i) => [l, ...data.Q2.datasets.map(d => fmtUSD(d.data[i]??0))]);
      return <DataTable headers={headers} rows={rows} />;
    }
    if (q === '3') {
      return <DataTable
        headers={['Machine', 'Total Transactions', 'Consumption (USD)']}
        rows={data.Q3.labels.map((l,i) => [l, (data.Q3.output?.[i]??0).toLocaleString(), fmtUSD(data.Q3.consumption?.[i]??0)])}
      />;
    }
    if (q === '4') {
      return <DataTable
        headers={['Rank', 'Operator', 'Supply Usage (USD)']}
        rows={data.Q4.labels.map((l,i) => [`#${i+1}`, l, fmtUSD(data.Q4.usage?.[i]??0)])}
      />;
    }
  };

  return (
    <div className="app detail-page">
      {/* ── Nav ── */}
      <div className="detail-nav">
        <Link href="/" className="back-btn">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Dashboard
        </Link>
        <div className="detail-nav__tabs">
          {(['1','2','3','4'] as const).map(n => (
            <Link
              key={n}
              href={`/chart?q=${n}&granularity=${granularity}&workcell=${encodeURIComponent(workcell)}&metric=cost`}
              className={`detail-nav__tab${q === n ? ' detail-nav__tab--active' : ''}`}
              style={{ '--tab-color': CHART_META[n].color } as React.CSSProperties}
            >Q{n}</Link>
          ))}
        </div>
        <button className="export-btn" onClick={handleExport} disabled={!data || exporting}>
          {exporting ? <span className="spinner"/> : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
            </svg>
          )}
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {/* ── Header ── */}
      <div className="detail-header" style={{ '--detail-color': meta.color } as React.CSSProperties}>
        <h1 className="detail-header__title" style={{ color: meta.color }}>{meta.title}</h1>
        <p className="detail-header__subtitle">{meta.subtitle}</p>
        <div className="detail-header__axes">
          <span><strong>X-axis:</strong> {meta.xAxis}</span>
          <span><strong>Y-axis:</strong> {meta.yAxis}</span>
        </div>
      </div>

      {/* ── Controls ── */}
      <div className="detail-controls">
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
        <div className="view-toggle">
          <button className={`view-toggle__btn${!tableView?' view-toggle__btn--active':''}`} onClick={()=>setTableView(false)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
            Chart
          </button>
          <button className={`view-toggle__btn${tableView?' view-toggle__btn--active':''}`} onClick={()=>setTableView(true)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>
            Table
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="error-banner">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>Database error: {error}</span>
          <button onClick={loadData} className="retry-btn">Retry</button>
        </div>
      )}

      {/* ── Chart / Table ── */}
      {loading ? (
        <div className="loading-state">
          <div className="loading-state__spinner"/>
          <p>Fetching live data from SQL Server…</p>
        </div>
      ) : !error && (
        <div className="detail-chart-card">
          {tableView
            ? <div className="detail-table-wrap">{renderTable()}</div>
            : <div className="detail-chart-wrap">{renderChart()}</div>
          }
        </div>
      )}
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: (string|number)[][] }) {
  return (
    <table className="data-table">
      <thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

export default function ChartDetailPage() {
  return (
    <Suspense fallback={<div className="loading-state"><div className="loading-state__spinner"/></div>}>
      <ChartDetailContent/>
    </Suspense>
  );
}