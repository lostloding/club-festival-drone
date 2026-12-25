'use client';

import Link from 'next/link';
import { useQueue } from '@/components/admin/admin-live';
import { LinkNotice } from '@/components/live/link-notice';
import { pageTitle, panel, plainButton } from '@/components/ui';
import { plain } from '@/lib/game/game';
import { rankPeople, type People } from '@/lib/people/people';
import { usePeople } from './use-people';

const says = { best: '가장 높은 점수', last: '마지막 점수', sum: '모두 더한 점수' };

export function RankingDesk({ initial }: { initial: People }) {
  const { people, link } = usePeople(initial);
  const { rules } = useQueue().queue;
  const rows = rankPeople(people, rules);
  return (
    <div className="mx-auto max-w-5xl space-y-4 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className={`mr-auto ${pageTitle}`}>순위</h1>
        <a href="/ranking" target="_blank" className={plainButton}>큰 화면용 순위표</a>
        <a href="/call" target="_blank" className={plainButton}>현장 호출 화면</a>
      </div>
      <LinkNotice link={link} message="" off="연결이 끊겨서 지금 순위가 아닐 수 있어요." />
      <div className={panel}>
        <p>
          {says[rules.rankBy]}로 순위를 정하고, 같은 점수면 {rules.rankTies === 'first' ? '먼저 낸 사람이 앞이에요' : '같은 등수예요'}.{' '}
          {rules.rankOpen ? `참가자에게는 ${rules.rankShown}등까지 이름을 가려서 보여요.` : '지금은 참가자에게 숨겨 두었어요.'}{' '}
          <Link href="/admin/settings#ranking" className="font-semibold text-pad underline underline-offset-4">바꾸기</Link>
        </p>
        {rows.length ? (
          <table className="mt-4 w-full text-left">
            <thead className="border-b-2 border-ink">
              <tr>{['등수', '학번', '이름', '참가', '점수'].map((title) => <th key={title} scope="col" className="py-2 pr-3 last:pr-0 last:text-right">{title}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map(({ rank, person, value, plays, keys }) => (
                <tr key={keys[0]} className={rank > rules.rankShown ? 'text-muted' : ''}>
                  <td className="py-2 pr-3 font-display text-3xl leading-none">{rank}</td>
                  <td className="py-2 pr-3 tabular-nums">{person.number}</td>
                  <td className="py-2 pr-3 font-bold">{person.name}</td>
                  <td className="py-2 pr-3">{plays}번</td>
                  <td className="py-2 text-right font-display text-3xl leading-none">{plain(value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="mt-4 text-lg font-semibold">아직 확정한 점수가 없어요. 첫 게임을 확정하면 여기에 나와요.</p>}
      </div>
    </div>
  );
}
