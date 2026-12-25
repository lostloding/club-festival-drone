import 'server-only';
import { seat } from '../game/game';
import type { Draft } from '../live/store';
import { callNow, end, move, pause, remove, skip, start, type QueueAction } from './queue';

export function startTurn(draft: Draft, id: string): boolean {
  const step = start(draft.queue, id, draft.at);
  if (!step) return false;
  const { number, name } = step.queue.turn!;
  draft.take(step);
  draft.game = seat(draft.game, { id, number, name });
  return true;
}

export function manage(draft: Draft, action: Exclude<QueueAction, { type: 'notify' }>): boolean {
  if (action.type === 'open') {
    if (draft.queue.open !== action.open) draft.queue = { ...draft.queue, open: action.open };
    return true;
  }
  const { queue, at } = draft;
  if (action.type === 'pause') {
    if (queue.paused !== action.paused) draft.take(pause(queue, action.paused));
    return true;
  }
  const { id } = action;
  if (action.type === 'start') return startTurn(draft, id);
  const step =
    action.type === 'move' ? move(queue, id, action.by)
    : action.type === 'call' ? callNow(queue, id, at)
    : action.type === 'skip' ? skip(queue, id)
    : action.type === 'end' ? end(queue, id, at)
    : remove(queue, id);
  if (!step) return false;
  if (action.type === 'remove' && queue.turn?.id === id && queue.turn.status !== 'called') draft.game = seat(draft.game, null);
  draft.take(step);
  return true;
}
