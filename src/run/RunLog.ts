export interface RunLogEntry {
  timeSec: number;
  text: string;
}

export class RunLog {
  readonly entries: RunLogEntry[] = [];

  clear(): void {
    this.entries.length = 0;
  }

  add(timeSec: number, text: string): void {
    this.entries.push({ timeSec, text });
  }
}
