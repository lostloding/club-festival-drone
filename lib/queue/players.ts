import 'server-only';
import { database, places } from '../live/data';
import { shared } from '../live/store';
import type { Player } from './player';

export async function readPlayer(id: string): Promise<Player | null> {
  const db = database();
  if (!db) return shared.memory.players.get(id) ?? null;
  return ((await places(db).players.doc(id).get()).data() as Player | undefined) ?? null;
}
