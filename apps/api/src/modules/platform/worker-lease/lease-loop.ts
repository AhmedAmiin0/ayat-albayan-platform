import { performance } from 'node:perf_hooks';
import { errorMessage } from '@ab/core';
import { Logger } from '@nestjs/common';
import type { LeaseLoopOptions } from './lease-loop.types';

type Answer = 'held' | 'refused' | 'failed';

const log = new Logger('WorkerLease');

const warned =
  (what: string) =>
  (e: unknown): void => {
    log.warn(`${what}: ${errorMessage(e)}`);
  };

/**
 * Takes the worker lease and keeps it (docs/09 «Worker handover»): renewed every renewMs while
 * held, asked for every waitMs while not. A refused renewal closes the gate at once; renewals that
 * get no answer close it marginMs before the database could give the lease to another worker. That
 * deadline counts from when the request left, on a monotonic clock: a clock skew between this host
 * and the database never stretches it.
 */
export class LeaseLoop {
  private held = false;
  private started = false;
  private sealed = false;
  private stopped = false;
  private next: NodeJS.Timeout | undefined;
  private lapse: NodeJS.Timeout | undefined;
  private inflight: Promise<void> = Promise.resolve();
  private readonly after: Record<Answer, (sentAt: number) => void> = {
    held: (sentAt) => this.keep(sentAt),
    refused: () => this.lose('another worker holds it'),
    failed: () => undefined,
  };

  constructor(private readonly o: LeaseLoopOptions) {}

  /** The first ask (awaited at boot: a free lease starts the jobs with the app), then the loop. */
  start(): Promise<void> {
    this.started = true;
    return this.ask();
  }

  /** Shutdown has begun: the lease is never taken again; a held one is renewed until stop(). */
  seal(): void {
    this.sealed = true;
  }

  /** After the jobs' runs ended: no more asks, and the lease goes back (only if still ours). */
  async stop(): Promise<void> {
    if (!this.started) return;
    this.stopped = true;
    this.sealed = true;
    clearTimeout(this.next);
    await this.inflight;
    clearTimeout(this.lapse);
    this.held = false;
    await this.o.release().catch(warned('worker lease not released (it lapses)'));
  }

  private ask(): Promise<void> {
    this.inflight = this.attempt();
    return this.inflight;
  }

  /** Still asking: not stopped, and holding the lease or not yet shutting down. */
  private asking(): boolean {
    return !this.stopped && (this.held || !this.sealed);
  }

  private async attempt(): Promise<void> {
    if (!this.asking()) return;
    const sentAt = performance.now();
    const answer = await this.o.take().then(
      (ok): Answer => (ok ? 'held' : 'refused'),
      (e: unknown): Answer => {
        warned('worker lease: no answer from the database')(e);
        return 'failed';
      },
    );
    this.after[answer](sentAt);
    this.schedule();
  }

  private keep(sentAt: number): void {
    const { ttlMs, marginMs } = this.o.timing;
    clearTimeout(this.lapse);
    const left = sentAt + ttlMs - marginMs - performance.now();
    this.lapse = setTimeout(() => this.lose('it lapsed'), left).unref();
    if (this.held || this.sealed) return;
    this.held = true;
    log.log('worker lease taken');
    void this.o.gate.open();
  }

  private lose(why: string): void {
    if (!this.held) return;
    this.held = false;
    clearTimeout(this.lapse);
    log.warn(`worker lease lost (${why}): no job starts a pass until it is taken again`);
    void this.o.gate.close();
  }

  private schedule(): void {
    if (!this.asking()) return;
    const { renewMs, waitMs } = this.o.timing;
    this.next = setTimeout(() => void this.ask(), this.held ? renewMs : waitMs).unref();
  }
}
