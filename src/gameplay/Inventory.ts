export class Inventory {
  hasValveKey = false;
  tapesCollected = new Set<number>();
  discoveredCodeDigits: Array<number | null> = [null, null, null, null];

  addTape(index: number): boolean {
    if (this.tapesCollected.has(index)) return false;
    this.tapesCollected.add(index);
    return true;
  }

  recordCodeDigit(index: number, digit: number): boolean {
    if (index < 0 || index > 3) return false;
    const isNew = this.discoveredCodeDigits[index] === null;
    this.discoveredCodeDigits[index] = digit;
    return isNew;
  }

  get codeKnownCount(): number {
    return this.discoveredCodeDigits.filter((d) => d !== null).length;
  }

  get formattedCode(): string {
    return this.discoveredCodeDigits.map((d) => (d === null ? "•" : String(d))).join(" ");
  }
}
