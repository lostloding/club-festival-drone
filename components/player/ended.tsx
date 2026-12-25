import { LandedBoard } from '@/components/scene/cutouts';
import { padButton, textButton } from '@/components/ui';
import { plain, signed, total } from '@/lib/game/game';
import type { ScreenProps } from './player-app';
import { Screen } from './screen';

const endings = {
  noShow: ['줄에서 빠졌어요', '제한 시간 안에 시작하지 않아서 다음 사람에게 넘어갔어요.'],
  cancelled: ['줄에서 빠졌어요', '운영진이 줄에서 뺐어요. 이유는 부스에서 물어봐 주세요.'],
} as const;

export function Ended({ me, busy, act, notice }: ScreenProps) {
  const [title, text] = endings[me.status === 'noShow' ? 'noShow' : 'cancelled'];
  const { result } = me;
  return (
    <Screen scene={result ? 'fire' : 'sunset'}>
      <p className="text-lg font-bold">{me.name}님</p>
      {result ? (
        <>
          <h1 className="crayon -ml-1 font-display leading-[0.95]">
            <span className="text-[min(40vw,11rem)]">{plain(total(result))}</span><span className="ml-1 text-6xl">점</span>
          </h1>
          <p className="over-art text-lg font-bold">착지 {result.landing}점, 장애물 {signed(result.obstacle)}점</p>
          {me.place && (
            <p className="mt-4 flex w-fit items-center gap-4 rounded-md bg-mark px-4 py-1 text-ink">
              <span className="font-display text-4xl leading-none">{me.place.people}명 중 {me.place.rank}등</span>
              <a href="/ranking" className={`py-2.5 ${textButton}`}>순위표 보기</a>
            </p>
          )}
          <div className="flex flex-1 items-end justify-center pt-[max(2rem,8svh)] pb-6">
            <LandedBoard landing={result.landing} className="w-full max-w-[min(18rem,36svh)] rotate-[-4deg]" />
          </div>
        </>
      ) : (
        <>
          <h1 className="crayon -ml-1 font-display text-[min(18vw,5.5rem)] leading-[1.1]">{title}</h1>
          <p className="mt-2 text-lg font-semibold">{text}{me.status === 'noShow' && me.barred && ' 놓친 횟수가 많아 다시 줄을 설 수 없어요. 하고 싶으면 부스에 말해 주세요.'}</p>
        </>
      )}
      {notice}
      <div className="sheet mt-auto px-5 py-4">
        <button onClick={() => void act('DELETE')} disabled={busy} className={`w-full px-5 py-3.5 text-xl ${padButton}`}>다시 줄 서기</button>
        <p className="mt-3 text-[0.95rem] leading-relaxed">
          이 폰에서 내 정보를 지우고 처음 화면으로 가요. 다른 사람도 등록할 수 있어요.{result && ' 점수는 순위에 남아요.'}
        </p>
      </div>
    </Screen>
  );
}
