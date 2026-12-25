'use client';

import { useState, type FormEvent } from 'react';
import { useQueue } from '@/components/admin/admin-live';
import { LinkNotice } from '@/components/live/link-notice';
import { inkButton, pageTitle, plainButton } from '@/components/ui';
import { defaultRules, type Rules } from '@/lib/queue/rules';
import { Choice, Group, NumberField } from './fields';
import { WipePanel } from './wipe-panel';

const digits: Record<string, string> = Object.fromEntries([['0', '3~10자리'], ...[4, 5, 6, 7, 8, 9, 10].map((count) => [String(count), `${count}자리`])]);

export function SettingsDesk() {
  const { queue, act, link, message, busy, accept } = useQueue();
  const [edits, setEdits] = useState<Partial<Rules>>({});
  const [saving, setSaving] = useState(false);
  const [answer, setAnswer] = useState<{ ok: boolean; text: string } | null>(null);
  const rules: Rules = { ...queue.rules, ...edits };
  const changed = (Object.keys(edits) as (keyof Rules)[]).some((key) => !Object.is(edits[key], queue.rules[key]));

  const set = <Key extends keyof Rules>(key: Key) => (value: Rules[Key]) => {
    setAnswer(null);
    setEdits((before) => ({ ...before, [key]: value }));
  };

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setAnswer(null);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rules), signal: AbortSignal.timeout(15_000),
      });
      const body = await response.json();
      if (response.ok) {
        accept(body.view);
        setEdits({});
      }
      setAnswer({ ok: response.ok, text: response.ok ? '저장했어요. 지금부터 바로 적용돼요.' : body.message });
    } catch {
      setAnswer({ ok: false, text: '연결이 고르지 않아 저장하지 못했어요. 다시 눌러 주세요.' });
    }
    setSaving(false);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 pt-4">
      <h1 className={pageTitle}>설정</h1>
      <LinkNotice link={link} message={message} off="연결이 끊겨서 지금 설정이 아닐 수 있어요." />

      <Group title="지금 바로">
        <Choice
          label="접수" hint="닫아도 이미 선 줄은 그대로예요." value={queue.open ? 'on' : 'off'} options={{ on: '받기', off: '닫기' }} disabled={busy}
          onChange={(value) => void act({ type: 'open', open: value === 'on' })}
        />
        <Choice
          label="게임 진행" hint="멈추면 다음 사람을 부르지 않아요. 하던 게임은 끝까지 해요." value={queue.paused ? 'off' : 'on'} options={{ on: '진행', off: '잠시 멈춤' }} disabled={busy}
          onChange={(value) => void act({ type: 'pause', paused: value === 'off' })}
        />
      </Group>

      <form onSubmit={save} className="space-y-4">
        <Group title="참가">
          <Choice
            label="한 사람이 할 수 있는 횟수" hint="점수를 확정한 게임만 세요." value={rules.playLimit === 0 ? 'free' : rules.playLimit === 1 ? 'once' : 'some'}
            options={{ once: '한 번만', some: '횟수 정하기', free: '제한 없음' }} onChange={(value) => set('playLimit')(value === 'free' ? 0 : value === 'once' ? 1 : 3)}
          />
          {rules.playLimit !== 0 && rules.playLimit !== 1 && <NumberField rule="playLimit" unit="번" value={rules.playLimit} onChange={set('playLimit')} />}
          <Choice
            label="같은 사람인지 보는 기준" hint="참가 횟수, 노쇼, 순위를 이 기준으로 세요. 같은 학번이 동시에 두 번 줄 서는 것은 늘 막아요."
            value={rules.sameBy} options={{ number: '학번만', person: '학번과 이름' }} onChange={set('sameBy')}
          />
          <NumberField rule="restMs" unit="분" hint="0이면 게임이 끝나고 바로 다시 설 수 있어요." value={rules.restMs} onChange={set('restMs')} />
          <NumberField rule="maxWaiting" unit="명" value={rules.maxWaiting} onChange={set('maxWaiting')} />
          <div className="grid items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[1fr_auto]">
            <label htmlFor="digits" className="font-semibold">학번 자릿수</label>
            <select id="digits" value={rules.numberDigits} onChange={(event) => set('numberDigits')(Number(event.target.value))} className="rounded-t-md border-b-2 border-ink bg-haze px-3 py-2 text-lg font-semibold focus:border-pad">
              {Object.entries(digits).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </div>
          <Choice
            label="학번 첫 숫자 확인" hint="1, 2, 3학년으로 시작하는 학번만 받아요." value={rules.gradeFirst ? 'on' : 'off'} options={{ on: '확인', off: '안 함' }}
            onChange={(value) => set('gradeFirst')(value === 'on')}
          />
          <NumberField rule="keepDays" unit="일" hint="이 기간에는 창을 닫았다 열어도 내 순서로 돌아와요. 새로 줄 서는 사람부터 바뀌어요." value={rules.keepDays} onChange={set('keepDays')} />
        </Group>

        <Group title="차례와 게임">
          <NumberField rule="noShowMs" unit="분" hint="부른 뒤 이 시간 안에 시작을 누르지 않으면 노쇼예요. 다음에 부르는 사람부터 바뀌어요." value={rules.noShowMs} onChange={set('noShowMs')} />
          <Choice label="노쇼한 사람" value={rules.noShowTo} options={{ back: '맨 뒤로', out: '줄에서 빼기' }} onChange={set('noShowTo')} />
          <NumberField rule="noShowLimit" unit="번" hint="이만큼 놓치면 줄에서 빠지고 다시 설 수 없어요. 참가자 탭에서 한 번 더 허용할 수 있어요." value={rules.noShowLimit} onChange={set('noShowLimit')} />
          <NumberField rule="nearAhead" unit="명" value={rules.nearAhead} onChange={set('nearAhead')} />
          <NumberField rule="countdownMs" unit="초" value={rules.countdownMs} onChange={set('countdownMs')} />
          <NumberField rule="gameMs" unit="초" hint="다음에 시작하는 게임부터 바뀌어요." value={rules.gameMs} onChange={set('gameMs')} />
        </Group>

        <Group id="ranking" title="순위">
          <Choice label="순위를 정하는 점수" value={rules.rankBy} options={{ best: '최고', last: '마지막', sum: '모두 더하기' }} onChange={set('rankBy')} />
          <Choice label="점수가 같으면" value={rules.rankTies} options={{ first: '먼저 낸 사람이 앞', shared: '같은 등수' }} onChange={set('rankTies')} />
          <NumberField rule="rankShown" unit="명" hint="참가자는 표에 없어도 자기 등수를 볼 수 있어요." value={rules.rankShown} onChange={set('rankShown')} />
          <Choice
            label="순위 공개" hint="숨기면 순위표와 결과 화면에서 등수가 사라져요." value={rules.rankOpen ? 'on' : 'off'} options={{ on: '공개', off: '숨기기' }}
            onChange={(value) => set('rankOpen')(value === 'on')}
          />
        </Group>

        <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 bg-sky px-1 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button disabled={!changed || saving} className={`px-8 py-3 text-lg ${inkButton}`}>{saving ? '저장하는 중' : '저장'}</button>
          {changed ? <button type="button" onClick={() => { setEdits({}); setAnswer(null); }} className={plainButton}>바꾸기 전으로</button>
            : <button type="button" onClick={() => { setEdits(defaultRules); setAnswer(null); }} className={plainButton}>기본값 불러오기</button>}
          <p aria-live="polite" className={`font-semibold ${answer && !answer.ok ? 'text-stop' : 'text-ok'}`}>{answer?.text}</p>
        </div>
      </form>

      <WipePanel onWiped={accept} />
    </div>
  );
}
