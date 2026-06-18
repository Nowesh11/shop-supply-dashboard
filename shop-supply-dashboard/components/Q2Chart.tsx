'use client';

import { useEffect, useRef } from 'react';
import { Chart, ChartDataset, registerables } from 'chart.js';
import { Q2Data } from '@/types';
import { pColor, pColorA, fmtTick } from '@/lib/utils';
import { BASE_ANIM } from '@/lib/chartDefaults';

Chart.register(...registerables);

interface Q2ChartProps {
  data: Q2Data;
  preview?: boolean;
}

type BarDataset = ChartDataset<'bar', number[]>;

export default function Q2Chart({ data, preview = true }: Q2ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !data) return;
    if (chartRef.current) chartRef.current.destroy();

    let labels: string[];
    let datasets: BarDataset[];

    if (preview) {
      const nonZeroMachineIndices = data.labels
        .map((_, i) => i)
        .filter(i => data.datasets.some(ds => (ds.data[i] ?? 0) !== 0))
        .slice(0, 5);

      labels = nonZeroMachineIndices.map(i => data.labels[i]);

      const activeDatasets = data.datasets
        .filter(ds => nonZeroMachineIndices.some(i => (ds.data[i] ?? 0) !== 0))
        .slice(0, 4);

      datasets = activeDatasets.map((ds, i): BarDataset => {
        const vals = nonZeroMachineIndices.map(mi => ds.data[mi] ?? 0);
        return {
          type: 'bar',
          label: ds.label,
          data: vals,
          backgroundColor: vals.map(v => v === 0 ? 'transparent' : pColorA(i, 0.65)),
          borderColor: vals.map(v => v === 0 ? 'transparent' : pColor(i)),
          borderWidth: 1.2,
          borderRadius: 4,
          stack: 'parts',
        };
      });
    } else {
      labels = data.labels;
      datasets = data.datasets.map((ds, i): BarDataset => {
        const vals = ds.data;
        return {
          type: 'bar',
          label: ds.label,
          data: vals,
          backgroundColor: vals.map(v => v === 0 ? 'transparent' : pColorA(i, 0.65)),
          borderColor: vals.map(v => v === 0 ? 'transparent' : pColor(i)),
          borderWidth: 1.2,
          borderRadius: 4,
          stack: 'parts',
        };
      });
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: BASE_ANIM,
        plugins: {
          legend: { position: 'top', display: !preview, labels: { color: '#e8f9ff', padding: 12 } },
          tooltip: {
            mode: 'index',
            intersect: false,
            filter: (item) => (item.raw as number) !== 0,
          },
        },
        scales: {
          x: {
            stacked: true,
            ticks: { color: '#a0c4d8', font: { size: 11 } },
            grid: { color: 'rgba(0,229,255,.06)' },
          },
          y: {
            stacked: true,
            beginAtZero: true,
            ticks: { color: '#a0c4d8', font: { size: 11 }, callback: (v) => fmtTick(Number(v)) },
            grid: { color: 'rgba(0,229,255,.06)' },
            title: { display: !preview, text: 'Consumption (USD)', color: '#00e5ff', font: { size: 12 } },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [data, preview]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}