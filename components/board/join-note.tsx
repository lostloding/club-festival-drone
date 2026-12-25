import { JoinCode } from '@/components/queue/join-qr';

export function JoinNote() {
  return (
    <div>
      <div className="sheet flex w-fit items-center gap-4 p-3 pr-6">
        <JoinCode className="size-32" />
        <p className="font-display text-3xl leading-tight">폰으로 찍고<br />줄 서기</p>
      </div>
      <p className="mt-3 w-fit rounded-md bg-ink/85 px-3 py-0.5 text-sm font-semibold text-white">배경 그림은 AI로 그렸어요.</p>
    </div>
  );
}
