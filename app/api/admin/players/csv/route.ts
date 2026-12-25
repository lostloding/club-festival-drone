import { getAdmin } from '@/lib/auth';
import { total } from '@/lib/game/game';
import { fail, loggedOut } from '@/lib/http';
import { readPeople, readState } from '@/lib/live/store';
import { personKey, rankPeople } from '@/lib/people/people';

const time = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'medium' });
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const cell = (value: string | number) => (typeof value === 'number' ? String(value) : `"${value.replaceAll('"', '""')}"`);

const columns = ['순위', '학번', '이름', '참가 횟수', '노쇼 횟수', '최고 점수', '최근 점수', '합산 점수', '차단', '마지막 게임', '점수 기록'];

export async function GET() {
  if (!(await getAdmin())) return loggedOut();
  try {
    const [people, { queue }] = await Promise.all([readPeople(), readState()]);
    const ranks = new Map(rankPeople(people, queue.rules).flatMap(({ rank, keys }) => keys.map((key) => [key, rank] as const)));
    const rows = Object.values(people.list)
      .sort((a, b) => a.number.localeCompare(b.number) || a.name.localeCompare(b.name, 'ko'))
      .map((person) => {
        const { number, name, scores, noShows, blocked } = person;
        const totals = scores.map(total);
        const last = scores.at(-1);
        return [
          ranks.get(personKey(person)) ?? '', number, name, scores.length, noShows,
          totals.length ? Math.max(...totals) : '', totals.at(-1) ?? '', totals.length ? totals.reduce((a, b) => a + b, 0) : '',
          blocked ? '차단' : '', last ? time.format(last.at) : '', scores.map(({ landing, obstacle }) => `착지 ${landing} 장애물 ${obstacle}`).join(' / '),
        ];
      });
    // 엑셀이 한글을 바로 알아보게 앞에 표시를 붙인다.
    const text = `\uFEFF${[columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
    const name = `드론착지_참가자_${day.format(Date.now())}.csv`;
    return new Response(text, {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="players.csv"; filename*=UTF-8''${encodeURIComponent(name)}`, 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('csv failed', error);
    return fail('파일을 만들지 못했어요. 다시 눌러 주세요.', 502);
  }
}
