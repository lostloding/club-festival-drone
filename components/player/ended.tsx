import type { CSSProperties } from 'react';
import { PadScene } from '@/components/pad/scene';
import { zoneColors } from '@/components/pad/zones';
import { inkButton } from '@/components/ui';
import { plain, signed, total } from '@/lib/game/game';
import type { ScreenProps } from './player-app';
import { Screen } from './screen';

const endings = {
  noShow: ['줄에서 빠졌어요', '제한 시간 안에 시작하지 않아서 다음 사람에게 넘어갔어요.'],
  cancelled: ['줄에서 빠졌어요', '운영진이 줄에서 뺐어요. 이유는 부스에서 물어봐 주세요.'],
} as const;

const pieces = Array.from({ length: 26 }, (_, index) => {
  const angle = index * 2.4;
  const reach = 110 + ((index * 53) % 130);
  return {
    background: ['#2b3fe0', '#ff8062', '#3ddcb4', '#fff', '#12173f'][index % 5],
    '--dx': `${Math.cos(angle) * reach}px`,
    '--dy': `${Math.sin(angle) * reach + 60}px`,
    '--turn': `${(index % 2 ? 1 : -1) * (180 + index * 20)}deg`,
  } as CSSProperties;
});

// 한가운데에 내린 사람에게만 터진다.
const Burst = () => (
  <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
    {pieces.map((style, index) => <span key={index} style={style} className="burst octagon absolute size-4" />)}
  </div>
);

export function Ended({ me, busy, act, notice }: ScreenProps) {
  const [title, text] = endings[me.status === 'noShow' ? 'noShow' : 'cancelled'];
  const { result } = me;
  return (
    <Screen color={result ? zoneColors[result.landing] : '#e9edfd'}>
      <p className="text-lg font-semibold">{me.name}님</p>
      {result ? (
        <>
          <h1 className="font-display leading-none">
            <span className="text-[9rem]">{plain(total(result))}</span><span className="ml-1 text-6xl">점</span>
          </h1>
          <p className="mt-1 text-lg font-semibold">착지 {result.landing}점, 장애물 {signed(result.obstacle)}점</p>
          <div className="relative my-auto py-2">
            <PadScene landed={result.landing} className="mx-auto w-full max-w-[46dvh]" />
            {result.landing === 10 && <Burst />}
          </div>
        </>
      ) : (
        <>
          <h1 className="font-display text-5xl leading-tight">{title}</h1>
          <p className="mt-3 text-lg">{text}</p>
        </>
      )}
      {notice}
      <div className="mt-auto pt-6">
        <button onClick={() => void act('DELETE')} disabled={busy} className={`w-full px-5 py-4 text-2xl ${inkButton}`}>다시 줄 서기</button>
        <p className="mt-4 text-center text-[0.95rem]">
          이 폰에서 내 정보를 지우고 처음 화면으로 가요. 다른 사람도 등록할 수 있어요.{result && ' 점수는 순위에 남아요.'}
        </p>
      </div>
    </Screen>
  );
}
