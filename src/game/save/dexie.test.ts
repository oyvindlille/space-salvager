import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { SpaceSalvagerDatabase } from './dexie';
import { createDefaultPlayerRecord } from './schema';

describe('SpaceSalvagerDatabase', () => {
  let db: SpaceSalvagerDatabase | undefined;

  afterEach(async () => {
    await db?.delete();
    db = undefined;
  });

  it('persists and reloads a record across a fresh connection', async () => {
    const name = `test-db-${Math.random()}`;
    db = new SpaceSalvagerDatabase(name);
    const record = createDefaultPlayerRecord(1000);
    await db.player.put(record);
    await db.close();

    const reopened = new SpaceSalvagerDatabase(name);
    const loaded = await reopened.player.get('player');
    expect(loaded).toEqual(record);
    await reopened.close();
  });
});
