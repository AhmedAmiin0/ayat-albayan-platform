import { webNotificationPath } from '@ab/shared';
import type { AnyPushKind } from '@ab/catalog';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { PushAudience, type Recipient } from '@/common/push/dispatch/push.audience';
import { PushChannels } from '@/common/push/dispatch/push.channels';
import { inOffice } from '@/common/push/dispatch/push.readers';
import { subjectFor, wordsFor } from '@/common/push/dispatch/reader-text';
import { webUrgency } from '@/common/push/web/web-push.urgency';
import { pushDedupKey } from './push-dedup';
import { noticeFor, noticeOf } from './push-notice';
import type { PushDelivery, PushEvent, PushTarget } from './push.service.types';

export type { PushTransport } from '@/common/push/expo/expo-deliver';
export { PUSH_TRANSPORT } from '@/common/push/dispatch/push.channels';

/**
 * The bell and its pushes (R-MOB-01, R-NOT-01, R-NOT-02; docs/12 §6). One push_notifications row per
 * event per profile, keyed `{kind}:{subject}:{profile_id}` (written even with no device: the bell
 * shows it), so a retried event never pushes twice (rule 8). Only enabled profiles permitted for the
 * kind (PushAudience). The row is awaited; the browser and app pushes of a NEW row are not
 * (PushChannels, off the request path). Never throws: a push failure must not fail the webhook, a
 * booking, the sender or a job.
 */
@Injectable()
export class PushService {
  private readonly log = new Logger(PushService.name);

  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly audience: PushAudience,
    private readonly channels: PushChannels,
    private readonly refs: ThreadRefs,
  ) {}

  /** Every enabled base-role admin (still filtered by permission per kind). */
  async notifyAdmins(kind: AnyPushKind, event: PushEvent): Promise<void> {
    try {
      await this.notifyProfiles({ ...event, kind, profileIds: await this.audience.adminIds() });
    } catch (e) {
      this.warn(`${kind}:${event.subject}`, e);
    }
  }

  /**
   * An assistant's alert (docs/21 §6): the family's owners who are sales or admin today and may
   * get the kind; none (a new lead, an unowned family, or no owner eligible) → every enabled
   * salesperson. An admin owner's row deduplicates against notifyAdmins (same dedup key), so it
   * does not spread to the assistants.
   */
  async notifySales(kind: AnyPushKind, event: PushEvent, owners: readonly string[]): Promise<void> {
    try {
      const target = { ...event, kind, officeOnly: true };
      const owned = owners.length ? await this.readers({ ...target, profileIds: owners }) : [];
      const ids = owned.length ? owned.map((p) => p.id) : await this.audience.salesIds();
      await this.notifyProfiles({ ...target, profileIds: ids });
    } catch (e) {
      this.warn(`${kind}:${event.subject}`, e);
    }
  }

  async notifyProfiles(event: PushTarget): Promise<void> {
    try {
      const ids = [...new Set(event.profileIds)];
      if (ids.length === 0) return;
      // The kind's notification rule: off → no row at all; no 'push' channel → the bell row only.
      const route = await this.audience.route(event.kind);
      if (!route.bell) return;
      const target = route.push ? event : { ...event, bellOnly: true };
      for (const profile of await this.readers({ ...target, profileIds: ids })) {
        const notice = noticeOf(wordsFor(profile.role, target));
        await this.deliver({ profile, target, ...noticeFor(profile.role, notice) });
      }
    } catch (e) {
      this.warn(`${event.kind}:${event.subject}`, e);
    }
  }

  private async readers({ kind, profileIds, officeOnly }: PushTarget): Promise<Recipient[]> {
    const permitted = await this.audience.recipients(kind, profileIds);
    return officeOnly ? permitted.filter(inOffice) : permitted;
  }

  /** One profile: the row (awaited), then (new rows only) the browsers and the app, not awaited. */
  private async deliver({ profile, target, text, device, ...sent }: PushDelivery): Promise<void> {
    try {
      const { kind, bellOnly, appOnly = false } = target;
      const subject = subjectFor(profile.role, target.subject, this.refs);
      const { data: inserted, error } = await this.db
        .from('push_notifications')
        .upsert(
          {
            profile_id: profile.id,
            kind,
            ...text,
            data: sent.data,
            dedup_key: pushDedupKey({ kind, subject }, profile.id),
          },
          { onConflict: 'dedup_key', ignoreDuplicates: true },
        )
        .select('id, created_at');
      if (error) throw new Error(error.message);
      const row = inserted[0];
      if (!row) return; // already notified
      const url = webNotificationPath(sent.data, profile.role);
      const web = { ...device, url, tag: `${kind}:${subject}`, urgency: webUrgency(kind) };
      const push = { profile, row, text: device, data: sent.deviceData, web, appOnly };
      if (!bellOnly) void this.channels.send(push);
    } catch (e) {
      this.warn(`${target.kind}:${target.subject} → ${profile.id}`, e);
    }
  }

  private warn(what: string, e: unknown): void {
    this.log.warn(`push ${what} failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}
