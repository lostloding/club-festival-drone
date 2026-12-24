import { after, NextResponse } from 'next/server';
import { fail, readBody } from '@/lib/http';
import { change } from '@/lib/live/store';
import { notify } from '@/lib/push/send';
import { readSubscription, type Subscription } from '@/lib/push/subscription';
import { setPush } from '@/lib/queue/queue';
import { currentPlayer } from '@/lib/queue/session';

const MAX_PHONES = 3;

async function save(id: string, push: Subscription[]) {
  await change((draft) => {
    draft.player(id, { push });
    draft.queue = setPush(draft.queue, id, push.length > 0);
  });
}

export async function POST(request: Request) {
  const subscription = readSubscription(await readBody(request));
  if (!subscription) return fail('이 브라우저에서는 알림을 쓸 수 없어요.', 400);
  try {
    const session = await currentPlayer();
    if (!session) return fail('이 폰의 등록 정보를 찾지 못했어요.', 401);
    const { id, player } = session;
    const others = (player.push ?? []).filter(({ endpoint }) => endpoint !== subscription.endpoint);
    if (others.length === (player.push ?? []).length) {
      await save(id, [...others, { ...subscription, at: Date.now() }].slice(-MAX_PHONES));
      after(() => notify([{ id, kind: 'on' }]).catch((error) => console.error('push failed', error)));
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('push save failed', error);
    return fail('알림을 켜지 못했어요. 다시 눌러 주세요.', 502);
  }
}

export async function DELETE(request: Request) {
  const { endpoint } = ((await readBody(request)) ?? {}) as { endpoint?: unknown };
  try {
    const session = await currentPlayer();
    if (session?.player.push) await save(session.id, session.player.push.filter((phone) => phone.endpoint !== endpoint));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('push delete failed', error);
    return fail('알림을 끄지 못했어요. 다시 눌러 주세요.', 502);
  }
}
