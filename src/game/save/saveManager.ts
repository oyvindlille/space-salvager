export const AUTOSAVE_INTERVAL_MS = 30_000;

/**
 * Orchestrates writes so autosave (every 30s) and explicit triggers (pause/exit/purchase/death,
 * per `spec.md`) never race: a save in flight coalesces any triggers that arrive during it into
 * a single follow-up save, rather than firing overlapping writes.
 */
export class SaveManager {
  private autosaveTimer: ReturnType<typeof setInterval> | undefined;
  private saveInFlight = false;
  private savePending = false;

  startAutosave(persist: () => Promise<void> | void): void {
    this.stopAutosave();
    this.autosaveTimer = setInterval(() => {
      void this.save(persist);
    }, AUTOSAVE_INTERVAL_MS);
  }

  stopAutosave(): void {
    if (this.autosaveTimer !== undefined) {
      clearInterval(this.autosaveTimer);
      this.autosaveTimer = undefined;
    }
  }

  async save(persist: () => Promise<void> | void): Promise<void> {
    if (this.saveInFlight) {
      this.savePending = true;
      return;
    }

    this.saveInFlight = true;
    try {
      await persist();
    } finally {
      this.saveInFlight = false;
    }

    if (this.savePending) {
      this.savePending = false;
      await this.save(persist);
    }
  }
}
