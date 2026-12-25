'use client';

import { Bell, BellRing, Share, SquarePlus } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { markButton, textButton } from '@/components/ui';
import { useDevice } from './use-device';
import { usePush } from './use-push';

const box = 'mt-4 border-t border-line pt-4 text-ink';
const mainButton = `flex w-full items-center justify-center gap-2 px-5 py-3.5 text-xl ${markButton}`;

const Stay = () => <p className="mt-1">이 화면을 켜 두면 차례가 됐을 때 색과 소리로 알려 드려요. 무음 모드에서는 소리가 나지 않을 수 있어요.</p>;

function Step({ picture, children }: { picture: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4">
      <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-sky text-pad" aria-hidden="true">{picture}</span>
      <span>{children}</span>
    </li>
  );
}

function IphoneGuide({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <div className={box}>
        <p>아이폰은 홈 화면에 추가하면 알림을 받을 수 있어요.</p>
        <button onClick={() => setOpen(true)} className={`${mainButton} mt-3`}>
          <Bell aria-hidden="true" className="size-5" />
          알림 받는 방법 보기
        </button>
      </div>
    );
  }
  return (
    <section aria-labelledby="iphone" className={box}>
      <h2 id="iphone" className="font-display text-3xl">아이폰에서 알림 받기</h2>
      <ol className="mt-3 space-y-3">
        <Step picture={<Share className="size-7" />}><strong>공유</strong> 버튼을 눌러요. 화면 아래나 주소창 옆에 있어요. 안 보이면 점 세 개(⋯)를 먼저 눌러요.</Step>
        <Step picture={<SquarePlus className="size-7" />}><strong>홈 화면에 추가</strong>를 눌러요.</Step>
        <Step picture={<img src="/icon-192.png" alt="" className="size-11 rounded-lg" />}>홈 화면에 생긴 <strong>드론 착지</strong> 아이콘으로 열어요.</Step>
        <Step picture={<span className="font-display text-2xl">{code}</span>}>학번과 복구 번호 <strong>{code}</strong>를 적으면 지금 순서가 그대로 나와요.</Step>
        <Step picture={<BellRing className="size-7" />}><strong>차례 알림 받기</strong>를 눌러요.</Step>
      </ol>
      <button onClick={() => setOpen(false)} className={`mt-2 py-2.5 text-pad ${textButton}`}>접기</button>
    </section>
  );
}

// 첫 화면에서는 종이가 따로 없어서 스스로 종이를 깐다.
export function OutsideNotice({ code }: { code?: string }) {
  const device = useDevice();
  if (!device?.inApp) return null;
  const toBrowser = device.ios ? '사파리로' : '크롬으로';
  return (
    <div className={code ? box : 'sheet mt-4 p-5'}>
      <p>지금 화면에서는 차례 알림을 받을 수 없어요. {toBrowser} 열어 주세요.</p>
      {code && <p className="mt-1">열린 화면에서 <strong>이미 줄을 섰어요</strong>를 누르고 학번과 복구 번호 <strong>{code}</strong>를 적으면 이어져요.</p>}
      {device.outside ? (
        <a href={device.outside} className={`${mainButton} mt-3`}>{toBrowser} 열기</a>
      ) : (
        <p className="mt-1">메뉴에서 <strong>{toBrowser} 열기</strong>를 누르면 돼요.</p>
      )}
    </div>
  );
}

export function NotifyCard({ pushKey, code, nearAhead }: { pushKey: string; code: string; nearAhead: number }) {
  const device = useDevice();
  const usable = Boolean(device?.canPush && !device.inApp);
  const { status, busy, message, turnOn, turnOff } = usePush(pushKey, usable);

  if (!device) return null;
  if (device.inApp) return <OutsideNotice code={code} />;
  if (!usable && device.ios && !device.standalone && !device.tooOld) return <IphoneGuide code={code} />;
  if (!usable) return <div className={box}><p className="font-bold">{device.tooOld ? '이 아이폰은 iOS 버전이 낮아 알림을 받을 수 없어요.' : '이 브라우저는 알림을 받을 수 없어요.'}</p><Stay /></div>;
  if (status === 'checking') return null;
  if (status === 'blocked') {
    return (
      <div className={box}>
        <p className="font-bold">이 폰에서 알림을 막아 두었어요.</p>
        <p className="mt-1">설정에서 이 사이트의 알림을 허용하고 다시 열어 주세요.</p>
        <Stay />
      </div>
    );
  }
  return (
    <div className="mt-3">
      {status === 'on' ? (
        <div className="flex items-center gap-3">
          <BellRing aria-hidden="true" className="size-6 shrink-0 text-pad" />
          <p className="mr-auto leading-snug" role="status">알림을 켰어요. 앞에 {nearAhead}명 남았을 때와 내 차례에 알려 드려요.</p>
          <button onClick={() => void turnOff()} disabled={busy} className={`shrink-0 px-2 py-2 ${textButton}`}>끄기</button>
        </div>
      ) : (
        <button onClick={() => void turnOn()} disabled={busy} className={mainButton}>
          <Bell aria-hidden="true" className="size-6" />
          {busy ? '켜는 중' : '차례 알림 받기'}
        </button>
      )}
      {message && <p role="alert" className="mt-3 font-semibold text-stop">{message}</p>}
    </div>
  );
}
