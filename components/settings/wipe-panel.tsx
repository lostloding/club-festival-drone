'use client';

import { useState, type FormEvent } from 'react';
import type { QueueView } from '@/components/queue/use-queue';
import { field, plainButton } from '@/components/ui';

const WORDS = '모두 삭제';

export function WipePanel({ onWiped }: { onWiped: (view: QueueView) => void }) {
  const [step, setStep] = useState<'closed' | 'asking' | 'busy' | 'done'>('closed');
  const [typed, setTyped] = useState('');
  const [message, setMessage] = useState('');

  async function wipe(event: FormEvent) {
    event.preventDefault();
    setStep('busy');
    setMessage('');
    try {
      const response = await fetch('/api/admin/wipe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: typed.trim() }), signal: AbortSignal.timeout(60_000),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message);
      onWiped(body.view);
      setStep('done');
      setTyped('');
    } catch (error) {
      setMessage(error instanceof Error && !/fetch|abort|time/i.test(error.message) ? error.message : '연결이 고르지 않아 다 지웠는지 알 수 없어요. 한 번 더 눌러 주세요.');
      setStep('asking');
    }
  }

  return (
    <section className="rounded-xl bg-white px-5 py-4">
      <h2 className="font-display text-3xl">축제가 끝난 뒤</h2>
      <p className="mt-1">참가자 정보와 점수, 순위, 줄을 모두 지우고 접수를 닫아요. 되돌릴 수 없어요. 설정은 남아요.</p>
      {step === 'closed' && <button type="button" onClick={() => setStep('asking')} className={`mt-3 ${plainButton}`}>모든 기록 지우기</button>}
      {step === 'done' && <p role="status" className="mt-3 font-semibold text-ok">모두 지웠어요.</p>}
      {(step === 'asking' || step === 'busy') && (
        <form onSubmit={wipe} className="mt-3 rounded-lg bg-haze p-4">
          <p>남겨 둘 기록이 있으면 먼저 <a href="/api/admin/players/csv" download className="font-semibold text-pad underline underline-offset-4">엑셀용 파일</a>을 받아 두세요.</p>
          <label className="mt-3 block max-w-xs font-semibold">
            지우려면 "{WORDS}"라고 적어 주세요
            <input value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" className={`${field} bg-white`} />
          </label>
          {message && <p role="alert" className="mt-3 font-semibold text-stop">{message}</p>}
          <div className="mt-4 flex gap-2">
            <button disabled={typed.trim() !== WORDS || step === 'busy'} className="rounded-lg bg-stop px-5 py-2 font-bold text-white hover:bg-ink disabled:bg-line disabled:text-muted">{step === 'busy' ? '지우는 중' : '영구 삭제'}</button>
            <button type="button" onClick={() => { setStep('closed'); setTyped(''); }} disabled={step === 'busy'} className={plainButton}>그만두기</button>
          </div>
        </form>
      )}
    </section>
  );
}
