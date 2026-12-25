import { NextResponse } from 'next/server';
import { fail } from '@/lib/http';
import { currentBoard } from '@/lib/people/current-board';

export async function GET() {
  try {
    return NextResponse.json({ view: await currentBoard() });
  } catch (error) {
    console.error('ranking read failed', error);
    return fail('순위를 불러오지 못했어요.', 502);
  }
}
