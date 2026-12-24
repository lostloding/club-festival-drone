import 'server-only';
import { createECDH } from 'node:crypto';
import { sendNotification } from 'web-push';
import { plain, signed } from '../game/game';
import { change } from '../live/store';
import type { Notice } from '../queue/notices';
import { readPlayer } from '../queue/players';
import { setPush } from '../queue/queue';
import { derivedKey } from '../secret';
import { siteUrl } from '../site';

const keys = (() => {
  const secret = derivedKey('push');
  const pair = createECDH('prime256v1');
  pair.setPrivateKey(secret);
  return { publicKey: pair.getPublicKey('base64url'), privateKey: secret.toString('base64url') };
})();

export const pushKey = keys.publicKey;

function message(notice: Notice): { title: string; body: string; ttl: number } {
  switch (notice.kind) {
    case 'on':
      return { title: '알림을 켰어요', body: '차례가 가까워지면 여기로 알려 드려요.', ttl: 60 };
    case 'near':
      return { title: `앞에 ${notice.ahead}명 남았어요`, body: '곧 차례예요. 드론 앞으로 와 주세요.', ttl: 300 };
    case 'called':
      return { title: '내 차례예요', body: '드론 앞에서 시작을 눌러 주세요.', ttl: 180 };
    case 'hurry':
      return { title: '1분 남았어요', body: '지금 시작을 누르지 않으면 다음 사람에게 넘어가요.', ttl: 60 };
    case 'late':
      return { title: '맨 뒤로 갔어요', body: '시간 안에 시작하지 않았어요. 한 번 더 놓치면 줄에서 빠져요.', ttl: 600 };
    case 'out':
      return { title: '줄에서 빠졌어요', body: '시간 안에 시작하지 않아 다음 사람에게 넘어갔어요.', ttl: 600 };
    case 'result': {
      const { landing, obstacle } = notice.score;
      return { title: `${plain(landing + obstacle)}점을 얻었어요`, body: `착지 ${landing}, 장애물 ${signed(obstacle)}`, ttl: 3600 };
    }
  }
}

// 몇 대에 전했는지 돌려준다.
async function sendTo(notice: Notice): Promise<number> {
  const player = await readPlayer(notice.id);
  const subscriptions = player?.push ?? [];
  if (!subscriptions.length) return 0;
  const { ttl, ...text } = message(notice);
  const dead: string[] = [];
  const sent = await Promise.all(
    subscriptions.map((subscription) =>
      sendNotification(subscription, JSON.stringify({ ...text, kind: notice.kind }), {
        TTL: ttl, urgency: 'high', timeout: 8000, vapidDetails: { subject: siteUrl, ...keys },
      }).then(() => 1, ({ statusCode, message: reason }: { statusCode?: number; message: string }) => {
        // 앱을 지웠거나 알림을 끈 폰
        if (statusCode === 404 || statusCode === 410) dead.push(subscription.endpoint);
        else console.error('push failed', statusCode ?? reason);
        return 0;
      }),
    ),
  );
  if (dead.length) {
    const push = subscriptions.filter(({ endpoint }) => !dead.includes(endpoint));
    await change((draft) => {
      draft.player(notice.id, { push });
      draft.queue = setPush(draft.queue, notice.id, push.length > 0);
    }, true);
  }
  return sent.reduce<number>((sum, count) => sum + count, 0);
}

export async function notify(notices: Notice[]): Promise<number> {
  const counts = await Promise.all(notices.map(sendTo));
  return counts.reduce((sum, count) => sum + count, 0);
}
