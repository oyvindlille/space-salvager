import type { AchievementConditionType, AchievementConfig } from '$game/config/schemas';
import { loadGameConfig } from './configService';

export type { AchievementConditionType, AchievementConfig as AchievementDefinition };

let cached: AchievementConfig[] | undefined;

export async function getAchievementDefinitions(): Promise<AchievementConfig[]> {
  if (cached) return cached;
  const config = await loadGameConfig();
  cached = config.achievements.all();
  return cached;
}
