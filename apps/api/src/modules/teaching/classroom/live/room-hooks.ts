import { Injectable, Logger } from '@nestjs/common';
import type { RoomHook } from './room-hooks.types';
import type { PresenceEvent } from './room-presence.repo';

/**
 * Presence for other modules (the lesson call ends a ring when its callee comes in or its caller
 * leaves, docs/79 §2): they register in onModuleInit, so the live room never depends on them.
 * Never throws: a failing hook is logged, the others still run, the webhook still acknowledges.
 */
@Injectable()
export class RoomHooks {
  private readonly log = new Logger(RoomHooks.name);
  private readonly hooks: RoomHook[] = [];

  register(hook: RoomHook): void {
    this.hooks.push(hook);
  }

  joined(e: PresenceEvent): Promise<void> {
    return this.each('joined', (h) => h.joined(e));
  }

  left(e: PresenceEvent): Promise<void> {
    return this.each('left', (h) => h.left(e));
  }

  private async each(what: string, run: (hook: RoomHook) => Promise<void>): Promise<void> {
    const failed = (e: unknown) => this.log.warn(`room hook ${what}: ${String(e)}`);
    await Promise.all(this.hooks.map((h) => run(h).catch(failed)));
  }
}
