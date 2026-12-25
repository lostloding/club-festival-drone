export type Rules = {
  // 한 사람이 할 수 있는 횟수. 0이면 제한이 없다.
  playLimit: number;
  // 같은 사람인지 볼 때 학번만 볼지, 이름까지 볼지
  sameBy: 'number' | 'person';
  restMs: number;
  maxWaiting: number;
  // 학번 자릿수. 0이면 3~10자리를 모두 받는다.
  numberDigits: number;
  // 첫 숫자가 학년(1~3)인 학번만 받는다.
  gradeFirst: boolean;
  noShowMs: number;
  noShowTo: 'back' | 'out';
  // 노쇼가 이만큼 쌓이면 줄에서 빠지고 다시 설 수 없다.
  noShowLimit: number;
  countdownMs: number;
  gameMs: number;
  nearAhead: number;
  keepDays: number;
  rankBy: 'best' | 'last' | 'sum';
  rankTies: 'first' | 'shared';
  rankShown: number;
  rankOpen: boolean;
};

export const defaultRules: Rules = {
  playLimit: 0, sameBy: 'number', restMs: 0, maxWaiting: 100, numberDigits: 0, gradeFirst: false,
  noShowMs: 180_000, noShowTo: 'back', noShowLimit: 2, countdownMs: 3000, gameMs: 60_000, nearAhead: 2, keepDays: 7,
  rankBy: 'best', rankTies: 'first', rankShown: 10, rankOpen: true,
};

const MINUTE = 60_000;

export type NumberRule = { [Key in keyof Rules]: Rules[Key] extends number ? Key : never }[keyof Rules];
// unit은 화면에 적는 단위 하나가 저장되는 값으로 얼마인지
export const numberRules: Record<NumberRule, { label: string; min: number; max: number; unit: number }> = {
  playLimit: { label: '참가 횟수', min: 0, max: 20, unit: 1 },
  restMs: { label: '다시 줄 설 때까지 쉬는 시간', min: 0, max: 180, unit: MINUTE },
  maxWaiting: { label: '기다릴 수 있는 사람', min: 1, max: 300, unit: 1 },
  numberDigits: { label: '학번 자릿수', min: 0, max: 10, unit: 1 },
  noShowMs: { label: '시작을 기다리는 시간', min: 1, max: 10, unit: MINUTE },
  noShowLimit: { label: '참가를 막는 노쇼 횟수', min: 1, max: 5, unit: 1 },
  countdownMs: { label: '시작 전 카운트다운', min: 1, max: 10, unit: 1000 },
  gameMs: { label: '게임 시간', min: 10, max: 600, unit: 1000 },
  nearAhead: { label: '미리 알릴 때 남은 앞사람', min: 1, max: 10, unit: 1 },
  keepDays: { label: '폰이 순서를 기억하는 기간', min: 1, max: 30, unit: 1 },
  rankShown: { label: '순위표에 보일 사람', min: 3, max: 100, unit: 1 },
};

const choices = { sameBy: ['number', 'person'], noShowTo: ['back', 'out'], rankBy: ['best', 'last', 'sum'], rankTies: ['first', 'shared'] } as const;

// 받아들일 수 없는 값이 있으면 고칠 곳을 글로 돌려준다.
export function readRules(body: unknown): Rules | string {
  const given = (body ?? {}) as Record<string, unknown>;
  for (const [key, { label, min, max, unit }] of Object.entries(numberRules)) {
    const value = Number(given[key]) / unit;
    if (typeof given[key] !== 'number' || !Number.isInteger(value) || value < min || value > max) return `${label}: ${min}에서 ${max} 사이의 숫자로 적어 주세요.`;
  }
  if (given.numberDigits === 1 || given.numberDigits === 2) return '학번 자릿수: 3에서 10 사이로 적어 주세요.';
  for (const [key, values] of Object.entries(choices)) {
    if (!(values as readonly unknown[]).includes(given[key])) return '고르지 않은 설정이 있어요.';
  }
  if (typeof given.gradeFirst !== 'boolean' || typeof given.rankOpen !== 'boolean') return '고르지 않은 설정이 있어요.';
  return Object.fromEntries(Object.keys(defaultRules).map((key) => [key, given[key]])) as Rules;
}

export const numberFits = (number: string, { numberDigits, gradeFirst }: Pick<Rules, 'numberDigits' | 'gradeFirst'>) =>
  (!numberDigits || number.length === numberDigits) && (!gradeFirst || /^[1-3]/.test(number));

export const numberHint = ({ numberDigits, gradeFirst }: Pick<Rules, 'numberDigits' | 'gradeFirst'>) =>
  `숫자 ${numberDigits || '3~10'}자리${gradeFirst ? ', 첫 숫자는 학년' : ''}`;
