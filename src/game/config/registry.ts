export class ConfigRegistry<T extends { id: string }> {
  private readonly entries = new Map<string, T>();

  load(items: T[]): void {
    for (const item of items) {
      this.entries.set(item.id, item);
    }
  }

  get(id: string): T {
    const entry = this.entries.get(id);
    if (!entry) {
      throw new Error(`Config entry not found: ${id}`);
    }
    return entry;
  }

  tryGet(id: string): T | undefined {
    return this.entries.get(id);
  }

  /** Shallow-merges overrides into an existing entry — used by Phase 7 remote config patches. */
  patch(id: string, overrides: Partial<T>): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    this.entries.set(id, { ...entry, ...overrides });
  }

  all(): T[] {
    return Array.from(this.entries.values());
  }
}
