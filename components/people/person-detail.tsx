'use client';

import { useState, type FormEvent } from 'react';
import { ConfirmButton } from '@/components/live/confirm-button';
import { ZoneBadge } from '@/components/scene/zone-badge';
import { field, inkButton, plainButton } from '@/components/ui';
import type { LandingPoints } from '@/lib/board/types';
import { landingChoices, plain, signed, total } from '@/lib/game/game';
import type { Person, Played } from '@/lib/people/people';
import type { Act } from './use-people';

const clock = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

type Run = (action: Parameters<Act>[0]) => Promise<boolean>;

function ScoreRow({ id, score, busy, run }: { id: string; score: Played; busy: boolean; run: Run }) {
  const [editing, setEditing] = useState(false);
  const [landing, setLanding] = useState<LandingPoints>(score.landing);
  const [obstacle, setObstacle] = useState(score.obstacle);

  if (editing) {
    return (
      <li className="space-y-3 py-3">
        <div role="group" aria-label="착지 점수" className="flex flex-wrap items-center gap-2">
          <span className="w-14 font-semibold">착지</span>
          {landingChoices.map((points) => (
            <button key={points} type="button" aria-pressed={landing === points} aria-label={`착지 ${points}점`} onClick={() => setLanding(points)} className={landing === points ? '' : 'opacity-40 hover:opacity-80'}>
              <ZoneBadge points={points} />
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 font-semibold">장애물</span>
          <button type="button" aria-label="장애물 1점 빼기" disabled={obstacle <= -99} onClick={() => setObstacle(obstacle - 1)} className={plainButton}>−1</button>
          <span className="w-12 text-center font-display text-3xl leading-none" aria-live="polite">{signed(obstacle)}</span>
          <button type="button" aria-label="장애물 1점 더하기" disabled={obstacle >= 99} onClick={() => setObstacle(obstacle + 1)} className={plainButton}>+1</button>
          <button
            type="button" disabled={busy} className={`ml-auto px-5 py-2 ${inkButton}`}
            onClick={async () => (await run({ type: 'score', id, game: score.game, landing, obstacle })) && setEditing(false)}
          >
            {plain(total({ landing, obstacle }))}점으로 저장
          </button>
          <button type="button" onClick={() => setEditing(false)} className={plainButton}>취소</button>
        </div>
      </li>
    );
  }
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5">
      <ZoneBadge points={score.landing} className="size-9 text-xl" />
      <p className="mr-auto leading-snug">
        <strong>{plain(total(score))}점</strong>, 장애물 {signed(score.obstacle)}
        <span className="block text-sm text-muted">{score.game}번째 게임, {clock.format(score.at)}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => setEditing(true)} className={plainButton}>고치기</button>
        <ConfirmButton
          label="지우기" ariaLabel={`${score.game}번째 게임 점수 지우기`} question="이 점수를 순위에서도 지울까요?" yes="지우기" disabled={busy} className={plainButton}
          onConfirm={() => void run({ type: 'unscore', id, game: score.game })}
        />
      </div>
    </li>
  );
}

function EditForm({ id, person, busy, run, onDone }: { id: string; person: Person; busy: boolean; run: Run; onDone: () => void }) {
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await run({ type: 'edit', id, number: String(form.get('number')), name: String(form.get('name')) })) onDone();
  }
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="font-semibold">학번<input name="number" defaultValue={person.number} inputMode="numeric" required pattern="[0-9]{3,10}" title="숫자 3~10자리" maxLength={10} className={field} /></label>
      <label className="font-semibold">이름<input name="name" defaultValue={person.name} required minLength={2} maxLength={20} className={field} /></label>
      <div className="flex gap-2">
        <button disabled={busy} className={`px-5 py-2.5 ${inkButton}`}>저장</button>
        <button type="button" onClick={onDone} className={plainButton}>취소</button>
      </div>
      <p className="text-sm text-muted sm:col-span-3">이미 있는 학번과 이름으로 바꾸면 두 기록이 하나로 합쳐져요.</p>
    </form>
  );
}

type Props = { id: string; person: Person; busy: boolean; act: Act; onMoved: (id: string) => void };

export function PersonDetail({ id, person, busy, act, onMoved }: Props) {
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState('');
  const [code, setCode] = useState('');
  const { number, name, scores, blocked, allowed } = person;

  const run: Run = async (action) => {
    setMessage('');
    setCode('');
    const answer = await act(action);
    if (!answer.ok) setMessage(answer.message ?? '다시 눌러 주세요.');
    if (answer.code) setCode(answer.code);
    if (answer.ok && action.type === 'edit') onMoved(`${action.number} ${action.name.trim().replace(/\s+/g, ' ')}`);
    return answer.ok;
  };

  return (
    <div className="space-y-4 rounded-lg bg-haze px-4 py-4 sm:px-5">
      {editing ? <EditForm id={id} person={person} busy={busy} run={run} onDone={() => setEditing(false)} /> : (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditing(true)} className={plainButton}>학번, 이름 고치기</button>
          <button type="button" disabled={busy || blocked} aria-pressed={allowed} onClick={() => void run({ type: 'allow', id, allowed: !allowed })} className={plainButton}>
            {allowed ? '한 번 더 허용 취소' : '한 번 더 하게 허용'}
          </button>
          <ConfirmButton
            label="복구 번호 새로 만들기" question="전에 받은 복구 번호는 쓸 수 없게 돼요." yes="새로 만들기" disabled={busy || !person.playerId} className={plainButton}
            onConfirm={() => void run({ type: 'code', id })}
          />
          {blocked ? (
            <button type="button" disabled={busy} onClick={() => void run({ type: 'block', id, blocked: false })} className={plainButton}>차단 풀기</button>
          ) : (
            <ConfirmButton
              label="차단" question={`${number} 학번은 줄에서 빠지고 다시 설 수 없어요. 순위에서도 빠져요.`} yes="차단" disabled={busy} className={plainButton}
              onConfirm={() => void run({ type: 'block', id, blocked: true })}
            />
          )}
        </div>
      )}
      {allowed && <p className="font-semibold text-ok">참가 횟수, 쉬는 시간, 노쇼 제한에 걸려도 한 번은 줄을 설 수 있어요.</p>}
      {code && <p role="status" className="rounded-lg bg-white px-4 py-2">{name}님의 새 복구 번호는 <strong className="font-display text-4xl leading-none">{code}</strong> 이에요. 지금 알려 주세요.</p>}
      {message && <p role="alert" className="font-semibold text-stop">{message}</p>}
      <section aria-label={`${name} 점수 기록`}>
        {scores.length ? (
          <ol className="divide-y divide-line">
            {[...scores].reverse().map((score) => <ScoreRow key={`${score.game}/${score.landing}/${score.obstacle}`} id={id} score={score} busy={busy} run={run} />)}
          </ol>
        ) : <p className="text-muted">아직 점수가 없어요.</p>}
      </section>
    </div>
  );
}
