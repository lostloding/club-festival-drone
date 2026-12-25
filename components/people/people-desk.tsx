'use client';

import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useQueue } from '@/components/admin/admin-live';
import { LinkNotice } from '@/components/live/link-notice';
import { field, pageTitle, plainButton } from '@/components/ui';
import { plain, total } from '@/lib/game/game';
import type { People, Person } from '@/lib/people/people';
import type { PlayerStatus } from '@/lib/queue/queue';
import { PersonDetail } from './person-detail';
import { usePeople } from './use-people';

const labels: Record<PlayerStatus, string> = {
  waiting: '대기', called: '부르는 중', playing: '게임 중', scoring: '점수 대기', done: '완료', noShow: '노쇼', cancelled: '취소',
};
const looks: Partial<Record<PlayerStatus, string>> = { waiting: 'bg-sky', called: 'bg-mark', playing: 'bg-ink text-white', scoring: 'bg-[#ff9473]' };
const filters = { all: '모든 상태', ...labels, blocked: '차단', twice: '중복 의심' };
type Filter = keyof typeof filters;

const PAGE = 50;

type Row = { id: string; person: Person; status: PlayerStatus; twice: boolean };

export function PeopleDesk({ initial }: { initial: People }) {
  const { people, act, link, busy } = usePeople(initial);
  const { queue: { turn, waiting } } = useQueue();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [opened, setOpened] = useState<string | null>(null);
  const [shown, setShown] = useState(PAGE);

  const rows = useMemo(() => {
    const live = new Map<string, PlayerStatus>([...waiting.map(({ id }) => [id, 'waiting'] as const), ...(turn ? [[turn.id, turn.status] as const] : [])]);
    const used = new Map<string, number>();
    const all = Object.entries(people.list);
    all.forEach(([, { number }]) => used.set(number, (used.get(number) ?? 0) + 1));
    return all
      .map(([id, person]): Row => {
        const ended = person.status === 'waiting' ? 'cancelled' : person.status;
        return { id, person, status: (person.playerId && live.get(person.playerId)) || ended, twice: used.get(person.number)! > 1 };
      })
      .sort((a, b) => a.person.number.localeCompare(b.person.number) || a.person.name.localeCompare(b.person.name, 'ko'));
  }, [people, turn, waiting]);

  const typed = search.trim().normalize('NFC');
  const found = rows.filter(({ person, status, twice }) =>
    (person.number.includes(typed) || person.name.includes(typed))
    && (filter === 'all' || (filter === 'blocked' ? person.blocked : filter === 'twice' ? twice : status === filter)));

  return (
    <div className="mx-auto max-w-5xl space-y-4 pt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className={`mr-auto ${pageTitle}`}>참가자</h1>
        <a href="/api/admin/players/csv" download className={plainButton}>엑셀용 파일 받기</a>
      </div>
      <LinkNotice link={link} message="" off="연결이 끊겨서 지금 기록이 아닐 수 있어요." />
      <div className="rounded-xl bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <label className="font-semibold">
            학번이나 이름으로 찾기
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setShown(PAGE); }} autoComplete="off" className={field} />
          </label>
          <label className="font-semibold">
            상태
            <select value={filter} onChange={(event) => { setFilter(event.target.value as Filter); setShown(PAGE); }} className={field}>
              {Object.entries(filters).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-4 font-semibold" aria-live="polite">{rows.length ? `${rows.length}명 가운데 ${found.length}명` : '아직 줄을 선 사람이 없어요.'}</p>
        <ul className="mt-1 divide-y divide-line">
          {found.slice(0, shown).map(({ id, person, status, twice }) => {
            const { number, name, scores, noShows, blocked } = person;
            const open = opened === id;
            return (
              <li key={id} className="py-1.5">
                <button
                  type="button" aria-expanded={open} onClick={() => setOpened(open ? null : id)}
                  className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-2 text-left hover:bg-haze"
                >
                  <span className="w-24 tabular-nums">{number}</span>
                  <strong className="text-lg">{name}</strong>
                  <span className={`rounded-md px-2 py-0.5 text-sm font-semibold ${looks[status] ?? 'bg-haze'}`}>{labels[status]}</span>
                  {blocked && <span className="rounded-md bg-stop px-2 py-0.5 text-sm font-semibold text-white">차단</span>}
                  {twice && <span className="rounded-md bg-mark px-2 py-0.5 text-sm font-semibold">같은 학번에 다른 이름</span>}
                  <span className="ml-auto text-muted">
                    참가 {scores.length}번{noShows > 0 && <span className="text-stop">, 노쇼 {noShows}번</span>}
                  </span>
                  <span className="w-20 text-right font-semibold">{scores.length ? `최고 ${plain(Math.max(...scores.map(total)))}점` : ''}</span>
                  <ChevronDown aria-hidden="true" className={`size-5 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && <PersonDetail id={id} person={person} busy={busy} act={act} onMoved={setOpened} />}
              </li>
            );
          })}
        </ul>
        {found.length > shown && <button type="button" onClick={() => setShown(shown + PAGE)} className={`mt-3 w-full ${plainButton}`}>{found.length - shown}명 더 보기</button>}
      </div>
    </div>
  );
}
