import { Chart } from 'chart.js';

export function applyChartDefaults() {
  Chart.defaults.color = '#a0c4d8';
  Chart.defaults.borderColor = 'rgba(0,229,255,.08)';
  (Chart.defaults as any).font = { family: "'DM Sans', system-ui, sans-serif", size: 12 };
  Chart.defaults.plugins.legend.labels.color = '#e8f9ff';
  (Chart.defaults.plugins.legend.labels as any).padding = 16;
  (Chart.defaults.plugins.legend.labels as any).usePointStyle = true;
  Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(3,10,22,.96)';
  Chart.defaults.plugins.tooltip.borderColor = 'rgba(0,229,255,.40)';
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.titleColor = '#00e5ff';
  Chart.defaults.plugins.tooltip.bodyColor = '#e8f9ff';
  (Chart.defaults.plugins.tooltip as any).padding = 12;
  (Chart.defaults.plugins.tooltip as any).cornerRadius = 10;
}

export const BASE_ANIM = { duration: 900, easing: 'easeOutQuart' as const };
