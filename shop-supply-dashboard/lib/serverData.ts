import { getPool, sql } from './db';
import { Q1Data, Q2Data, Q2Dataset, Q3Data, Q4Data } from '@/types';

export function getDateWindow(granularity: string): { start: Date; end: Date; g: string } {
  const g = (granularity ?? 'monthly').trim().toLowerCase();
  const end = new Date();
  let start: Date;
  let normalised = g;

  switch (g) {
    case 'month':
    case 'monthly': {
      const sixBack = new Date(end);
      sixBack.setMonth(sixBack.getMonth() - 6);
      start = new Date(sixBack.getFullYear(), sixBack.getMonth(), 1);
      const lastDay = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
      end.setFullYear(end.getFullYear(), end.getMonth(), lastDay);
      end.setHours(23, 59, 59, 999);
      normalised = 'month';
      break;
    }
    case 'weekly': {
      start = new Date(end);
      start.setDate(start.getDate() - 7 * 12);
      end.setHours(23, 59, 59, 999);
      normalised = 'weekly';
      break;
    }
    case 'day':
    case 'daily':
    case 'shift':
    case 'shiftly': {
      start = new Date(end);
      start.setDate(start.getDate() - 7);
      end.setHours(23, 59, 59, 999);
      normalised = g.startsWith('shift') ? 'shift' : 'daily';
      break;
    }
    default: {
      start = new Date(end);
      start.setMonth(start.getMonth() - 6);
      end.setHours(23, 59, 59, 999);
      normalised = 'month';
    }
  }

  return { start, end, g: normalised };
}

export async function fetchQ1(g: string, start: Date, end: Date, workcell: string): Promise<Q1Data> {
  const pool = await getPool();

  const result = await pool
    .request()
    .input('Granularity',   sql.NVarChar(10),  g)
    .input('StartDateTime', sql.DateTime2,      start)
    .input('EndDateTime',   sql.DateTime2,      end)
    .input('WorkCell',      sql.VarChar(100),   workcell || '')
    .execute('[PartOrderSystem].[dbo].[Proc_PHN_SS_GetWithdrawalByGranularity]');

  const rows = result.recordset as Record<string, unknown>[];
  const isShift = g.toLowerCase() === 'shift';

  if (isShift) {
    const dateMap = new Map<string, { day: number; night: number }>();

    for (const r of rows) {
      const rawDate = r['ShiftDate'];
      if (!rawDate) continue;
      const dateKey = new Date(rawDate as string).toISOString().slice(0, 10);
      const bucket  = String(r['TimeBucket'] ?? '').toLowerCase();
      const val     = Number(r['TotalConsumption'] ?? r['WithdrawalCount'] ?? 0);

      if (!dateMap.has(dateKey)) dateMap.set(dateKey, { day: 0, night: 0 });
      const entry = dateMap.get(dateKey)!;
      if (bucket === 'day') entry.day   += val;
      else                  entry.night += val;
    }

    const sorted = Array.from(dateMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

    return {
      granularity: 'shift',
      labels: sorted.map(([k]) => k),
      data:   [],
      series: [
        { label: 'Day',   data: sorted.map(([, v]) => v.day)   },
        { label: 'Night', data: sorted.map(([, v]) => v.night) },
      ],
    };
  } else {
    const labels: string[] = [];
    const data:   number[] = [];

    for (const r of rows) {
      const label = String(r['TimeBucket'] ?? r['BucketLabel'] ?? '').trim();
      if (!label) continue;
      const val = Number(r['TotalConsumption'] ?? r['WithdrawalCount'] ?? 0);
      labels.push(label);
      data.push(val);
    }

    return { granularity: g, labels, data, series: undefined };
  }
}

export async function fetchQ234(
  g: string,
  start: Date,
  end: Date,
  workcell: string,
  metric: string,
): Promise<{ q2: Q2Data; q3: Q3Data; q4: Q4Data }> {
  const pool = await getPool();

  const result = await pool
    .request()
    .input('Granularity',   sql.NVarChar(10),  g)
    .input('StartDateTime', sql.DateTime2,      start)
    .input('EndDateTime',   sql.DateTime2,      end)
    .input('WorkCell',      sql.VarChar(100),   workcell || '')
    .execute('[PartOrderSystem].[dbo].[Proc_PHN_SS_GetCMSConsumptionByGranularity]');

  const rows = result.recordset as Record<string, unknown>[];

  return {
    q2: mapQ2(rows, metric),
    q3: mapQ3(rows),
    q4: mapQ4(rows),
  };
}

function mapQ2(rows: Record<string, unknown>[], metric: string): Q2Data {
  const machSet = new Set<string>();
  const partSet = new Set<string>();

  for (const r of rows) {
    const m = String(r['Mach']   ?? '').trim();
    const p = String(r['PartNo'] ?? '').trim();
    if (m) machSet.add(m);
    if (p) partSet.add(p);
  }

  const machines = Array.from(machSet).sort();
  const parts    = Array.from(partSet).sort();

  const datasets: Q2Dataset[] = parts.map(part => {
    const data = machines.map(mach => {
      let val = 0;
      for (const r of rows) {
        if (String(r['Mach']   ?? '').trim() !== mach) continue;
        if (String(r['PartNo'] ?? '').trim() !== part) continue;
        if (metric === 'qty') {
          val += Number(r['WithdrawalCount'] ?? r['RecordCount'] ?? 0);
        } else {
          val += Number(r['TotalConsumption'] ?? r['EffectiveConsumption'] ?? 0);
        }
      }
      return Math.round(val * 100) / 100;
    });
    return { label: part, data };
  });

  return { metric, labels: machines, datasets };
}

function mapQ3(rows: Record<string, unknown>[]): Q3Data {
  const machSet = new Set<string>();
  for (const r of rows) {
    const m = String(r['Mach'] ?? '').trim();
    if (m) machSet.add(m);
  }
  const machines = Array.from(machSet).sort();

  const output:      number[] = [];
  const consumption: number[] = [];

  for (const mach of machines) {
    let out = 0, cons = 0;
    for (const r of rows) {
      if (String(r['Mach'] ?? '').trim() !== mach) continue;
      out  += Number(r['WithdrawalCount']  ?? r['RecordCount']          ?? 0);
      cons += Number(r['TotalConsumption'] ?? r['EffectiveConsumption'] ?? 0);
    }
    output.push(Math.round(out  * 100) / 100);
    consumption.push(Math.round(cons * 100) / 100);
  }

  return { labels: machines, output, consumption };
}

function mapQ4(rows: Record<string, unknown>[]): Q4Data {
  const byName = new Map<string, number>();

  for (const r of rows) {
    const name = String(r['Name'] ?? '').trim();
    if (!name) continue;
    const val = Number(r['TotalConsumption'] ?? r['EffectiveConsumption'] ?? 0);
    byName.set(name, (byName.get(name) ?? 0) + val);
  }

  const sorted = Array.from(byName.entries()).sort((a, b) => b[1] - a[1]);

  return {
    labels: sorted.map(([k])   => k),
    usage:  sorted.map(([, v]) => Math.round(v * 100) / 100),
  };
}

export async function fetchWorkcells(): Promise<string[]> {
  const pool = await getPool();

  const result = await pool.request().query(`
    SELECT DISTINCT WC.Name AS WorkcellName
    FROM   [TChemicalMS].[dbo].WorkcellPlant  WP
    INNER JOIN [TChemicalMS].[dbo].Workcells  WC ON WC.Id = WP.WorkcellId
    INNER JOIN [TChemicalMS].[dbo].Plant       P  ON  P.Id = WP.PlantId
    WHERE  P.Name = 'PHOTONIC'
    ORDER BY WC.Name
  `);

  return (result.recordset as { WorkcellName: string }[]).map(r => r.WorkcellName);
}