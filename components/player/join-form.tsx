'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useReady } from '@/components/live/use-ready';
import { field, padButton, textButton } from '@/components/ui';
import type { PlayerView } from '@/lib/queue/player';
import { numberHint } from '@/lib/queue/rules';
import { useDevice } from './use-device';

type Answer = { ok: boolean; message?: string; problem?: string; view?: PlayerView };

async function send(url: string, body: object): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    return { ...(await response.json()), ok: response.ok };
  } catch {
    return { ok: false, message: '인터넷 연결을 확인하고 다시 눌러 주세요.' };
  }
}

type Props = { open: boolean; waiting: number; rule: Pick<PlayerView, 'numberDigits' | 'gradeFirst'>; onView: (view: PlayerView) => void };

export function JoinForm({ open, waiting, rule, onView }: Props) {
  const [mode, setMode] = useState<'join' | 'recover'>('join');
  const [typedNumber, setTypedNumber] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = useReady();
  const device = useDevice();
  const joining = mode === 'join';
  // 아이폰의 홈 화면 앱은 사파리에서 선 줄을 모르므로 복구 번호부터 묻는다.
  const fromHome = Boolean(device?.ios && device.standalone);
  useEffect(() => {
    if (fromHome) setMode('recover');
  }, [fromHome]);

  function change(next: typeof mode) {
    setMode(next);
    setMessage('');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const number = String(form.get('number'));
    setTypedNumber(number);
    setBusy(true);
    setMessage('');
    const { ok, message: text, problem, view } = joining
      ? await send('/api/join', { number, name: form.get('name'), agreed: form.get('agreed') === 'on' })
      : await send('/api/me/recover', { number, code: form.get('code') });
    setBusy(false);
    if (view && (ok || problem === 'already' || problem === 'closed')) onView(view);
    if (!ok) setMessage(text ?? '다시 눌러 주세요.');
  }

  const numberField = (
    <label className="block font-semibold">
      학번{joining && (rule.numberDigits > 0 || rule.gradeFirst) && <span className="ml-2 text-sm font-normal text-muted">{numberHint(rule)}</span>}
      <input
        name="number" defaultValue={typedNumber} inputMode="numeric" autoComplete="off"
        required pattern="[0-9 ]{3,12}" title="숫자만 적어 주세요" maxLength={12} className={field}
      />
    </label>
  );

  if (joining && !open) {
    return (
      <div className="sheet taped p-6 pt-8">
        <h2 className="font-display text-4xl leading-tight">아직 접수 전이에요</h2>
        <p className="mt-2">접수가 열리면 이 화면이 저절로 바뀌어요.</p>
        <button type="button" onClick={() => change('recover')} className={`mt-2 py-2.5 text-pad ${textButton}`}>이미 줄을 섰어요</button>
      </div>
    );
  }

  return (
    <form key={mode} onSubmit={submit} className="sheet taped space-y-4 p-6 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-4xl leading-tight">{joining ? '줄 서기' : '내 순서 이어서 보기'}</h2>
        {joining && <p className="font-semibold text-pad">{waiting ? `지금 ${waiting}명` : '바로 할 수 있어요'}</p>}
      </div>
      {!joining && <p>{fromHome && '사파리에서 줄을 섰다면 '}줄을 설 때 받은 네 자리 복구 번호를 적어 주세요.</p>}
      {numberField}
      {joining ? (
        <>
          <label className="block font-semibold">
            이름
            <input name="name" autoComplete="name" required minLength={2} maxLength={20} className={field} />
          </label>
          <div>
            <ul className="list-disc space-y-1 pl-5 text-[0.95rem]">
              <li>학번과 이름을 줄서기와 점수, 순위에 써요.</li>
              <li><strong>순위표와 현장 화면에 학번 전체와 가운데를 가린 이름이 공개돼요.</strong></li>
              <li>축제가 끝나면 운영진이 지워요. 동의하지 않으면 줄을 설 수 없어요.</li>
            </ul>
            <label className="mt-3 flex items-center gap-3 py-1 font-semibold">
              <input name="agreed" type="checkbox" required className="size-6 shrink-0" />
              개인정보 사용에 동의해요
            </label>
          </div>
        </>
      ) : (
        <label className="block font-semibold">
          복구 번호
          <input name="code" inputMode="numeric" autoComplete="off" required pattern="[0-9]{4}" title="숫자 네 자리를 적어 주세요" maxLength={4} className={`${field} font-display text-4xl tracking-[0.3em]`} />
        </label>
      )}
      {message && <p role="alert" className="font-semibold text-stop">{message}</p>}
      <button disabled={busy || !ready} className={`w-full px-5 py-3.5 text-xl ${padButton}`}>{busy ? '잠시만요' : joining ? '줄 서기' : '이어서 보기'}</button>
      <button type="button" onClick={() => change(joining ? 'recover' : 'join')} className={`w-full py-2.5 text-pad ${textButton}`}>
        {joining ? '이미 줄을 섰어요' : '처음이에요, 줄 서기'}
      </button>
    </form>
  );
}
