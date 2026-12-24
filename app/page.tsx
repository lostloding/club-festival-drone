import { PlayerApp } from '@/components/player/player-app';
import { pushKey } from '@/lib/push/send';
import { currentView } from '@/lib/queue/session';

const link = 'rounded-full px-2 py-1 text-sm font-semibold text-white underline underline-offset-4';

export default async function Home() {
  return (
    <PlayerApp initial={await currentView()} pushKey={pushKey}>
      <footer className="mt-8 flex justify-between">
        <a href="https://github.com/lostloding/club-festival-drone" target="_blank" rel="noreferrer" className={link}>코드 보기</a>
        <a href="/admin" className={link}>관리자 화면</a>
      </footer>
    </PlayerApp>
  );
}
