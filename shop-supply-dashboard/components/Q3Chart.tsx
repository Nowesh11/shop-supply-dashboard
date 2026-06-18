'use client';

import { useEffect, useRef } from 'react';
import { Chart, registerables } from 'chart.js';
import { Q3Data } from '@/types';
import { fmtTick } from '@/lib/utils';
import { BASE_ANIM } from '@/lib/chartDefaults';

Chart.register(...registerables);

interface Q3ChartProps {
  data: Q3Data;
  preview?: boolean;
}

export default function Q3Chart({ data, preview = true }: Q3ChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef  = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current || !data) return;
    if (chartRef.current) chartRef.current.destroy();

    let labels: string[];
    let outputVals: number[];
    let consumptionVals: number[];

    if (preview) {
      const rawOutput      = data.output      || [];
      const rawConsumption = data.consumption || [];
      const nonZeroIndices = data.labels
        .map((_, i) => i)
        .filter(i => (rawOutput[i] ?? 0) !== 0 || (rawConsumption[i] ?? 0) !== 0)
        .slice(0, 5);

      labels          = nonZeroIndices.map(i => data.labels[i]);
      outputVals      = nonZeroIndices.map(i => rawOutput[i]      ?? 0);
      consumptionVals = nonZeroIndices.map(i => rawConsumption[i] ?? 0);
    } else {
      labels          = data.labels;
      outputVals      = data.output      || [];
      consumptionVals = data.consumption || [];
    }

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'bar' as const,
            label: 'Total Transactions',
            data: outputVals,
            backgroundColor: outputVals.map(v => v === 0 ? 'transparent' : 'rgba(0,230,118,0.60)'),
            borderColor:     outputVals.map(v => v === 0 ? 'transparent' : '#00e676'),
            borderWidth: 1.5,
            borderRadius: 6,
            yAxisID: 'y',
          },
          {
            type: 'line' as const,
            label: 'Supply Consumption (USD)',
            data: consumptionVals,
            borderColor: '#ffab40',
            backgroundColor: 'rgba(255,171,64,0.15)',
            tension: 0.3,
            pointRadius:          consumptionVals.map(v => v === 0 ? 0 : (preview ? 3 : 4)),
            pointHoverRadius:     consumptionVals.map(v => v === 0 ? 0 : 7),
            pointBackgroundColor: consumptionVals.map(v => v === 0 ? 'transparent' : '#ffab40'),
            pointBorderColor:     consumptionVals.map(v => v === 0 ? 'transparent' : '#030b16'),
            pointBorderWidth: 1.5,
            borderWidth: 2.5,
            fill: false,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: BASE_ANIM,
        plugins: {
          legend: {
            position: 'top',
            display: !preview,
            labels: { color: '#e8f9ff', padding: 14 },
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            filter: (item) => (item.raw as number) !== 0,
          },
        },
        scales: {
          x: {
            ticks: { color: '#a0c4d8', font: { size: 11 }, maxRotation: 35 },
            grid:  { color: 'rgba(0,229,255,.06)' },
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#00e676',
              font: { size: 11 },
              callback: (v) => fmtTick(Number(v)),
            },
            grid:  { color: 'rgba(0,229,255,.06)' },
            title: {
              display: !preview,
              text: 'Total Transactions',
              color: '#00e676',
              font: { size: 12 },
            },
          },
          y1: {
            position: 'right' as const,
            beginAtZero: true,
            ticks: {
              color: '#ffab40',
              font: { size: 11 },
              callback: (v) => fmtTick(Number(v)),
            },
            grid:  { drawOnChartArea: false },
            title: {
              display: !preview,
              text: 'Consumption (USD)',
              color: '#ffab40',
              font: { size: 12 },
            },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); };
  }, [data, preview]);

  return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
}