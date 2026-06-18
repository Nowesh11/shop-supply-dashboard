import { NextResponse } from 'next/server';
import { fetchWorkcells } from '@/lib/serverData';

export async function GET() {
  try {
    const workcells = await fetchWorkcells();
    return NextResponse.json(workcells);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[/api/workcells]', message);
    // Return empty array so the dropdown still renders without crashing
    return NextResponse.json([]);
  }
}
