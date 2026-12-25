import { PlayerApp } from '@/components/player/player-app';
import { pushKey } from '@/lib/push/send';
import { currentView } from '@/lib/queue/session';

const link = 'px-1 py-2.5 underline underline-offset-4';

export default async function Home() {
  return (
    <PlayerApp initial={await currentView()} pushKey={pushKey}>
      <footer className="mt-6 flex flex-wrap items-center gap-x-5 rounded-md bg-ink/85 px-4 py-1 text-sm font-semibold text-white">
        <p className="mr-auto basis-full sm:basis-auto">배경 그림은 AI로 그렸어요.</p>
        <a href="/ranking" className={link}>순위표</a>
        <a href="https://github.com/lostloding/club-festival-drone" target="_blank" rel="noreferrer" className={link}>코드 보기</a>
        <a href="/admin" className={link}>관리자 화면</a>
      </footer>
    </PlayerApp>
  );
}
