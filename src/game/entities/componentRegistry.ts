/**
 * Keys entity ids to their plain-data components. Entities are Phaser `GameObject`s identified by
 * a caller-assigned string id (e.g. a pooled sprite's name); components live here rather than as
 * properties on the GameObject so systems can iterate/query without knowing about Phaser.
 */
export class ComponentRegistry<T> {
  private readonly components = new Map<string, T>();

  set(entityId: string, component: T): void {
    this.components.set(entityId, component);
  }

  get(entityId: string): T | undefined {
    return this.components.get(entityId);
  }

  has(entityId: string): boolean {
    return this.components.has(entityId);
  }

  remove(entityId: string): void {
    this.components.delete(entityId);
  }

  clear(): void {
    this.components.clear();
  }

  entries(): IterableIterator<[string, T]> {
    return this.components.entries();
  }
}
