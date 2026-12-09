import { Storage } from "../core/Storage";
import { ANOMALY_TYPES } from "../gameplay/data/anomalies";

export class CodexStore {
  private discovered = new Set<string>();
  private purged = new Set<string>();

  constructor() {
    for (const id of Storage.get<string[]>("codex_discovered", [])) this.discovered.add(id);
    for (const id of Storage.get<string[]>("codex_purged", [])) this.purged.add(id);
  }

  markDiscovered(typeId: string): void {
    if (this.discovered.has(typeId)) return;
    this.discovered.add(typeId);
    Storage.set("codex_discovered", Array.from(this.discovered));
  }

  markPurged(typeId: string): void {
    this.markDiscovered(typeId);
    if (this.purged.has(typeId)) return;
    this.purged.add(typeId);
    Storage.set("codex_purged", Array.from(this.purged));
  }

  isDiscovered(typeId: string): boolean {
    return this.discovered.has(typeId);
  }

  isPurged(typeId: string): boolean {
    return this.purged.has(typeId);
  }

  get discoveredCount(): number {
    return this.discovered.size;
  }

  get totalCount(): number {
    return ANOMALY_TYPES.length;
  }
}
