import Dexie, { type EntityTable } from 'dexie';
import type {
  AchievementRecord,
  ArtifactRecord,
  InventoryRecord,
  PlayerRecord,
  RunHistoryRecord,
  SettingsRecord,
  StatisticsRecord,
} from './schema';

export class SpaceSalvagerDatabase extends Dexie {
  player!: EntityTable<PlayerRecord, 'id'>;
  runHistory!: EntityTable<RunHistoryRecord, 'id'>;
  inventory!: EntityTable<InventoryRecord, 'id'>;
  artifacts!: EntityTable<ArtifactRecord, 'id'>;
  settings!: EntityTable<SettingsRecord, 'id'>;
  achievements!: EntityTable<AchievementRecord, 'id'>;
  statistics!: EntityTable<StatisticsRecord, 'id'>;

  constructor(name = 'space-salvager') {
    super(name);
    this.version(1).stores({
      player: 'id',
      runHistory: 'id, startedAt',
      inventory: 'id',
      artifacts: 'id',
      settings: 'id',
      achievements: 'id',
      statistics: 'id',
    });
  }
}

export const db = new SpaceSalvagerDatabase();
