import { maskName } from '../people/people';
import type { Queue, Turn } from './queue';

const NEXT = 5;

type Shown = { number: string; name: string };
export type CallView = {
  revision: number; now: number; open: boolean; paused: boolean; waiting: number; next: Shown[];
  turn: (Shown & Pick<Turn, 'status' | 'deadline' | 'goAt' | 'calledAt'>) | null;
};

const shown = ({ number, name }: Shown): Shown => ({ number, name: maskName(name) });

export function callView({ revision, open, paused, turn, waiting }: Queue, now: number): CallView {
  return {
    revision, now, open, paused, waiting: waiting.length, next: waiting.slice(0, NEXT).map(shown),
    turn: turn && { ...shown(turn), status: turn.status, deadline: turn.deadline, goAt: turn.goAt, calledAt: turn.calledAt },
  };
}
