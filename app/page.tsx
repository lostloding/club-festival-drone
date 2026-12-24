import Link from 'next/link';
import { LandingPad } from '@/components/landing-pad';

export default function Home() {
  return (
    <main className="relative flex min-h-dvh flex-col overflow-hidden bg-pad px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-white">
      <h1 className="text-[clamp(2.75rem,13vw,5.5rem)] leading-[1.1] font-extrabold">
        드론을 띄워
        <br />
        가운데에 착지
      </h1>
      <p className="mt-5 max-w-sm text-lg">
        차례가 되면 드론을 조종해 목표 지점에 내려놓으세요.
      </p>
      <p className="mt-6 max-w-sm rounded-xl bg-pad-deep px-4 py-3">
        아직 접수 전이에요. 줄서기는 준비가 끝나면 이 화면에서 열려요.
      </p>
      <div className="flex flex-1 items-end justify-center">
        <LandingPad className="-mb-28 w-[min(120vw,34rem)] shrink-0 sm:-mb-40" />
      </div>
      <a
        href="https://github.com/lostloding/club-festival-drone"
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-6 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"
      >
        코드 보기
      </a>
      <Link href="/admin" className="absolute right-6 bottom-[max(1rem,env(safe-area-inset-bottom))] rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">
        관리자 화면
      </Link>
    </main>
  );
}
