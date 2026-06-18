import { NextRequest, NextResponse } from 'next/server';
import { getDateWindow, fetchQ1, fetchQ234 } from '@/lib/serverData';
import { DashboardResponse } from '@/types';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const granularity = searchParams.get('granularity') || 'monthly';
  const metric      = searchParams.get('metric')      || 'cost';
  const workcell    = searchParams.get('workcell')    || '';

  try {
    const { start, end, g } = getDateWindow(granularity);

    // Run both stored procs in parallel
    const [q1, { q2, q3, q4 }] = await Promise.all([
      fetchQ1(g, start, end, workcell),
      fetchQ234(g, start, end, workcell, metric),
    ]);

    const response: DashboardResponse = {
      Year: new Date().getFullYear(),
      Q1: q1,
      Q2: q2,
      Q3: q3,
      Q4: q4,
    };

    return NextResponse.json(response);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[/api/dashboard]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
