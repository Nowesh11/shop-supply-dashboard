'use client';

import { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import { Q4Data } from '@/types';
import { pColor, pColorA, fmtTick } from '@/lib/utils';
import { BASE_ANIM } from '@/lib/chartDefaults';

Chart.register(...registerables);

interface Q4ChartProps {
  data: Q4Data;
  preview?: boolean;
}

export default function Q4Chart({ data, preview = true }: Q4ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !data) return;
    if (chartRef.current) chartRef.current.destroy();

    let labels: string[];
    let usage: number[];

    if (preview) {
      // Filter out zero-usage operators, take top 5 (data is already sorted descending from API)
      const filtered = data.labels
        .map((lbl, i) => ({ lbl, val: (data.usage || [])[i] ?? 0 }))
        .filter(d => d.val !== 0)
        .slice(0, 5);
      labels = filtered.map(d => d.lbl);
      usage = filtered.map(d => d.val);
    } else {
      // Full detail — all operators
      labels = data.labels;
      usage = data.usage || [];
    }

    const bgColors = usage.map((v, i) => v === 0 ? 'transparent' : pColorA(i, 0.65));
    const borderColors = usage.map((v, i) => v === 0 ? 'transparent' : pColor(i));

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Supply Usage (USD)',
          data: usage,
          backgroundColor: bgColors,
          borderColor: borderColors,
          borderWidth: 1.5,
          borderRadius: 8,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: BASE_ANIM,
        indexAxis: preview ? 'y' as const : 'x' as const,
        plugins: {
          legend: { display: false },
          tooltip: {
            filter: (item) => (item.raw as number) !== 0,
            callbacks: {
              labelColor(ctx) {
                return {
                  borderColor: borderColors[ctx.dataIndex] || '#00e5ff',
                  backgroundColor: bgColors[ctx.dataIndex] || 'rgba(0,229,255,0.6)',
                };
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: { color: '#a0c4d8', font: { size: 11 }, callback: (v) => fmtTick(Number(v)) },
            grid: { color: 'rgba(0,229,255,.06)' },
          },
          y: {
            ticks: { color: '#a0c4d8', font: { size: 11 } },
            grid: { color: 'rgba(0,229,255,.06)' },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [data, preview]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}