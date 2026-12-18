import { errorMessage } from '@ab/core';
import { Logger } from '@nestjs/common';
import { jobBeats } from '@/common/jobs/beats/beat-book';
import type { BeatSink } from '@/common/jobs/beats/beat-book';

/** When the first run comes after boot and how often the next ones do. */
interface TickerTiming {
  /** First run after boot: soon, not at once (every API test boots AppModule). */
  firstMs: number;
  /** Absent: one run after boot, no interval (e.g. the template boot check). */
  everyMs?: number;
  /** 'first': the interval starts at the first run, so no interval tick comes before it. */
  intervalFrom?: 'boot' | 'first';
}

interface TickerOptions extends TickerTiming {
  name: string;
  /** One pass; expected never to throw (a rejection is only logged). */
  run: () => Promise<unknown>;
  /** What a timer calls: `tick` joins a run in progress (default), `kick` queues one more. */
  timer?: 'tick' | 'kick';
  /** Where each pass is recorded (the process's heartbeats; a fake in tests). */
  beats?: BeatSink;
}

/**
 * In-process interval with single flight: a tick while the previous run is still going joins it
 * instead of starting a second one, so a slow database never stacks runs; kick() queues one more
 * run instead (timer 'kick' makes the timers kick). Timers are unref'd.
 * ponytail: in-process timers, one process at a time (the worker lease, docs/09 «Worker
 * handover»); move to pg_cron / pg-boss if the jobs must run on more than one.
 */
export class Ticker {
  private readonly log: Logger;
  private readonly timers: NodeJS.Timeout[] = [];
  private running: Promise<void> | null = null;
  private again = false;
  private stopped = false;
  private readonly beats: BeatSink;

  constructor(private readonly opts: TickerOptions) {
    this.log = new Logger(opts.name);
    this.beats = opts.beats ?? jobBeats;
  }

  /**
   * Starts the timers; `timing` replaces the options' one (read at boot, e.g. from env). After
   * stop() it starts them again: a worker that takes the worker lease back resumes its jobs.
   */
  start(timing: TickerTiming = this.opts): void {
    this.stopped = false;
    const method = this.opts.timer ?? 'tick';
    const fire = () => void this[method]();
    this.timers.push(setTimeout(this.firstRun(fire, timing), timing.firstMs).unref());
    // Interval jobs only: a one-shot boot job has no interval to be late against.
    const { everyMs, firstMs } = timing;
    if (everyMs !== undefined) this.beats.register({ name: this.opts.name, firstMs, everyMs });
  }

  /** The first timer's callback; an interval from boot starts now, one from the first run then. */
  private firstRun(fire: () => void, timing: TickerTiming): () => void {
    const every = () => this.every(fire, timing.everyMs);
    if ((timing.intervalFrom ?? this.opts.intervalFrom) !== 'first') {
      every();
      return fire;
    }
    return () => {
      fire();
      every();
    };
  }

  private every(fire: () => void, everyMs: number | undefined): void {
    if (everyMs === undefined || this.stopped) return;
    this.timers.push(setInterval(fire, everyMs).unref());
  }

  /** Stops the timers and new runs; settles once the run in flight ends (BE-14). */
  stop(): Promise<void> {
    this.stopped = true;
    this.beats.forget(this.opts.name);
    this.timers.forEach(clearTimeout);
    this.timers.length = 0;
    return this.running ?? Promise.resolve();
  }

  get stopping(): boolean {
    return this.stopped;
  }

  /** Run now, or join the run in progress; nothing once stopped. */
  tick(): Promise<void> {
    if (this.stopped) return this.running ?? Promise.resolve();
    this.running ??= this.passes().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  /**
   * Run now (after an enqueue or an admin retry) instead of waiting for the next tick. A kick
   * during a run queues exactly one more run; the promise settles after it.
   */
  kick(): Promise<void> {
    this.again = this.running !== null;
    return this.tick();
  }

  private async passes(): Promise<void> {
    do {
      this.again = false;
      this.beats.begin(this.opts.name);
      await this.opts.run().then(
        () => this.beats.ok(this.opts.name),
        (e: unknown) => this.failed(e),
      );
    } while (this.queued());
  }

  private failed(e: unknown): void {
    this.log.error(`run aborted: ${errorMessage(e)}`);
    this.beats.fail(this.opts.name, e);
  }

  /** Read through a call: a kick() during the awaited run sets it. */
  private queued(): boolean {
    return this.again && !this.stopped;
  }
}
