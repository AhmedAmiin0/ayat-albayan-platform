import { Injectable, Logger } from '@nestjs/common';
import type { BeforeSendOwner, BeforeSendRow, BeforeSendVerdict } from './before-send.types';
import type { OriginKind } from './origin.schemas';

/** An owner that fails to answer is asked again a minute later; the row never goes unasked. */
const RETRY_MS = 60_000;

/**
 * The owners of the origins (docs/57 R8 registry): each registers itself, so this folder imports
 * none of them. No owner registered = drop with a named reason, never send.
 */
@Injectable()
export class BeforeSendRegistry {
  private readonly log = new Logger(BeforeSendRegistry.name);
  private readonly owners = new Map<OriginKind, BeforeSendOwner>();

  register(kind: OriginKind, owner: BeforeSendOwner): void {
    this.owners.set(kind, owner);
  }

  async ask(row: BeforeSendRow, now: Date): Promise<BeforeSendVerdict> {
    const owner = this.owners.get(row.originKind);
    if (owner === undefined) return { kind: 'drop', reason: `no_owner:${row.originKind}` };
    try {
      return await owner.beforeSend(row);
    } catch (e) {
      this.log.warn(`${row.originKind} owner failed on ${row.messageId}: ${String(e)}`);
      return { kind: 'wait', until: new Date(now.getTime() + RETRY_MS) };
    }
  }
}
