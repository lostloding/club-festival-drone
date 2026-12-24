// at은 이 폰이 알림을 켠 때
export type Subscription = { endpoint: string; keys: { p256dh: string; auth: string }; at?: number };

// 알림을 대신 전해 주는 회사(구글, 모질라, 애플, 마이크로소프트)의 주소만 받는다.
// 아무 주소나 받으면 우리 서버가 남의 서버에 요청을 보내게 만들 수 있다.
const hosts = /(^|\.)(googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export function readSubscription(body: unknown): Subscription | null {
  const { endpoint, keys } = (body ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  if (typeof endpoint !== 'string' || endpoint.length > 1000 || !URL.canParse(endpoint)) return null;
  const { protocol, hostname, port, username } = new URL(endpoint);
  if (protocol !== 'https:' || port || username || !hosts.test(hostname)) return null;
  const { p256dh, auth } = keys ?? {};
  if (typeof p256dh !== 'string' || !/^[\w-]{87}=?$/.test(p256dh)) return null;
  if (typeof auth !== 'string' || !/^[\w-]{22}={0,2}$/.test(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}
