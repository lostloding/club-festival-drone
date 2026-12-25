import { NextResponse } from 'next/server';
import { fail } from '@/lib/http';
import { readState } from '@/lib/live/store';
import { callView } from '@/lib/queue/call-view';

export const maxDuration = 300;

export async function GET() {
  try {
    return NextResponse.json({ view: callView((await readState()).queue, Date.now()) });
  } catch (error) {
    console.error('call read failed', error);
    return fail('지금 순서를 불러오지 못했어요.', 502);
  }
}
