import 'server-only';
import { readPeople, readState } from '../live/store';
import { currentPlayer } from '../queue/session';
import { boardView, type BoardView } from './board';

export async function currentBoard(): Promise<BoardView> {
  const [state, people, session] = await Promise.all([readState(), readPeople(), currentPlayer()]);
  return boardView(people, state.queue.rules, state.queue.revision, session?.player ?? null);
}
