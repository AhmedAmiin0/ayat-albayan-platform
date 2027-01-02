import type { Logger } from '@nestjs/common';

/** A trouble that comes back every round is one line in the log, until it is over. */
export class ToldOnce {
  private readonly told = new Set<string>();

  constructor(private readonly log: Pick<Logger, 'warn'>) {}

  warn(line: string): void {
    if (this.told.has(line)) return;
    this.told.add(line);
    this.log.warn(line);
  }

  over(): void {
    this.told.clear();
  }
}
