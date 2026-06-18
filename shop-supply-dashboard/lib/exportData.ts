import { DashboardResponse } from '@/types';

function toCSV(headers: string[], rows: (string | number)[][]): string {
  const escape = (v: string | number) => {
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [headers.map(escape).join(',')];
  rows.forEach(row => lines.push(row.map(escape).join(',')));
  return lines.join('\n');
}

function downloadBlob(content: string, filename: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob(['\uFEFF' + content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportDashboard(data: DashboardResponse, granularity: string) {
  const ts = new Date().toISOString().slice(0, 10);

  // Q1
  const q1Headers = ['Period', 'Supply Cost (USD)'];
  const q1Rows    = (data.Q1.labels || []).map((l, i) => [l, data.Q1.data?.[i] ?? 0]);
  const q1CSV     = toCSV(q1Headers, q1Rows);

  // Q2
  const q2Headers = ['Machine', ...data.Q2.datasets.map(d => d.label)];
  const q2Rows    = (data.Q2.labels || []).map((l, i) => [
    l,
    ...data.Q2.datasets.map(d => d.data[i] ?? 0),
  ]);
  const q2CSV = toCSV(q2Headers, q2Rows);

  // Q3
  const q3Headers = ['Machine', 'Total Transactions', 'Supply Consumption (USD)'];
  const q3Rows    = (data.Q3.labels || []).map((l, i) => [
    l,
    data.Q3.output?.[i]      ?? 0,
    data.Q3.consumption?.[i] ?? 0,
  ]);
  const q3CSV = toCSV(q3Headers, q3Rows);

  // Q4
  const q4Headers = ['Operator', 'Supply Usage (USD)'];
  const q4Rows    = (data.Q4.labels || []).map((l, i) => [l, data.Q4.usage?.[i] ?? 0]);
  const q4CSV     = toCSV(q4Headers, q4Rows);

  const combined = [
    `Shop Supply Dashboard Export — ${ts} — Granularity: ${granularity}`,
    '',
    'Q1: Supply Cost Trend',
    q1CSV,
    '',
    'Q2: Machine vs Part Number Consumption',
    q2CSV,
    '',
    'Q3: Machine Total Transactions vs Supply Consumption',
    q3CSV,
    '',
    'Q4: Operator Supply Usage',
    q4CSV,
  ].join('\n');

  downloadBlob(combined, `shop-supply-dashboard-${ts}.csv`);
}