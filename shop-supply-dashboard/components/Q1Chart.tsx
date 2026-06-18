'use client';

import { useEffect, useRef } from 'react';
import { Chart, ChartDataset, registerables } from 'chart.js';
import { Q1Data } from '@/types';
import { fmtTick } from '@/lib/utils';
import { BASE_ANIM } from '@/lib/chartDefaults';

Chart.register(...registerables);

interface Q1ChartProps {
  data: Q1Data;
  preview?: boolean;
}

type BarDataset = ChartDataset<'bar', number[]>;

export default function Q1Chart({ data, preview = true }: Q1ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !data) return;
    if (chartRef.current) chartRef.current.destroy();

    const isShift = data.granularity?.toLowerCase() === 'shift' && Array.isArray(data.series);

    let labels: string[];
    let datasets: BarDataset[];

    if (preview) {
      if (isShift) {
        const allVals = (data.series || []).map(s => s.data);
        const nonZeroIndices = data.labels
          .map((_, i) => i)
          .filter(i => allVals.some(v => (v[i] ?? 0) !== 0))
          .slice(0, 5);
        labels = nonZeroIndices.map(i => data.labels[i]);
        datasets = (data.series || []).map((s, si): BarDataset => {
          const vals = nonZeroIndices.map(i => s.data[i] ?? 0);
          return {
            type: 'bar',
            label: s.label,
            data: vals,
            backgroundColor: vals.map(v => v === 0 ? 'transparent' : si === 0 ? 'rgba(0,229,255,0.55)' : 'rgba(0,230,118,0.55)'),
            borderColor: vals.map(v => v === 0 ? 'transparent' : si === 0 ? '#00e5ff' : '#00e676'),
            borderWidth: 1.5,
            borderRadius: 6,
          };
        });
      } else {
        const rawData = data.data || [];
        const top5 = data.labels
          .map((lbl, i) => ({ lbl, val: rawData[i] ?? 0 }))
          .filter(d => d.val !== 0)
          .slice(0, 5);
        labels = top5.map(d => d.lbl);
        const vals = top5.map(d => d.val);
        datasets = [{
          type: 'bar',
          label: 'Supply Cost (USD)',
          data: vals,
          backgroundColor: vals.map(v => v === 0 ? 'transparent' : 'rgba(0,229,255,0.55)'),
          borderColor: vals.map(v => v === 0 ? 'transparent' : '#00e5ff'),
          borderWidth: 1.5,
          borderRadius: 6,
        }];
      }
    } else {
      labels = data.labels;
      if (isShift) {
        datasets = (data.series || []).map((s, si): BarDataset => {
          const vals = s.data;
          return {
            type: 'bar',
            label: s.label,
            data: vals,
            backgroundColor: vals.map(v => v === 0 ? 'transparent' : si === 0 ? 'rgba(0,229,255,0.55)' : 'rgba(0,230,118,0.55)'),
            borderColor: vals.map(v => v === 0 ? 'transparent' : si === 0 ? '#00e5ff' : '#00e676'),
            borderWidth: 1.5,
            borderRadius: 6,
          };
        });
      } else {
        const vals = data.data || [];
        datasets = [{
          type: 'bar',
          label: 'Supply Cost (USD)',
          data: vals,
          backgroundColor: vals.map(v => v === 0 ? 'transparent' : 'rgba(0,229,255,0.55)'),
          borderColor: vals.map(v => v === 0 ? 'transparent' : '#00e5ff'),
          borderWidth: 1.5,
          borderRadius: 6,
        }];
      }
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: BASE_ANIM,
        plugins: {
          legend: { position: 'top', display: !preview },
          tooltip: {
            filter: (item) => (item.raw as number) !== 0,
          },
        },
        scales: {
          x: {
            ticks: { color: '#a0c4d8', font: { size: 11 }, maxRotation: 35 },
            grid: { color: 'rgba(0,229,255,.06)' },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#a0c4d8', font: { size: 11 },
              callback: (v) => fmtTick(Number(v)),
            },
            grid: { color: 'rgba(0,229,255,.06)' },
            title: { display: !preview, text: 'USD', color: '#00e5ff', font: { size: 12 } },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [data, preview]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}