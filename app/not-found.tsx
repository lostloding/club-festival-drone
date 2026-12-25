import type { Metadata } from 'next';
import { Screen } from '@/components/player/screen';
import { markButton } from '@/components/ui';

export const metadata: Metadata = { title: '없는 주소' };

export default function NotFound() {
  return (
    <Screen scene="day">
      <h1 className="crayon -ml-1 font-display text-[min(16vw,5rem)] leading-[1.1]">없는 주소예요</h1>
      <p className="over-art mt-3 text-lg font-bold">줄 서기와 내 순서는 처음 화면에 있어요.</p>
      <a href="/" className={`mt-6 block px-5 py-3.5 text-center text-xl ${markButton}`}>처음 화면으로 가기</a>
    </Screen>
  );
}
