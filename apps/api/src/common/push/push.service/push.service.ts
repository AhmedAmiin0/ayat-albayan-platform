import { webNotificationPath } from '@ab/shared';
import type { AnyPushKind } from '@ab/catalog';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pushText, type PushText } from '@/common/push/expo/expo-push';
import { PushAudience, type Recipient } from '@/common/push/dispatch/push.audience';
import { PushChannels } from '@/common/push/dispatch/push.channels';
import { lockScreenText } from '@/common/push/dispatch/push.lock-screen';
import { textFor } from '@/common/push/dispatch/reader-text';
import { pushDedupKey } from './push-dedup';

export type { PushTransport } from '@/common/push/expo/expo-deliver';
export { PUSH_TRANSPORT } from '@/common/push/dispatch/push.channels';

export interface PushEvent {
  /** What the event is about, for the dedup key: a lead id, message id, lesson id, … */
  subject: string;
  /** Fills the {slots} of ar.json notifications.<kind>. */
  vars: Record<string, string | number>;
  /** Delivered to the app for navigation, e.g. { phone } or { lessonId }. */
  data?: Record<string, string>;
  /** Replaces notifications.<kind>.title when the generic new-message title is not enough. */
  title?: string;
  /** The bell row only: no browser or app push (the Google sync's alerts, docs/24). */
  bellOnly?: boolean;
  /** The bell row and the app push, no browser push (an app update notice: phones only). */
  appOnly?: boolean;
  /** Added to the app push's data only, never to the bell row (a lesson call's token). */
  deviceData?: Record<string, string>;
}

/** One event for the given profiles (a teacher's new student, …). */
export interface PushTarget extends PushEvent {
  kind: AnyPushKind;
  profileIds: readonly string[];
}

type Delivery = {
  profile: Recipient;
  target: PushTarget;
  text: PushText;
  /** What the browser / app shows (lock screen): lockScreenText; the bell row keeps `text`. */
  device: PushText;
  data: Record<string, string>;
};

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
   * An assistant's alert (docs/21 §6): the family's owners permitted for the kind; none (a new lead,
   * an unowned family, or no owner eligible) → every enabled salesperson. An admin owner's row
   * deduplicates against notifyAdmins (same dedup key), so it does not spread to the assistants.
   */
  async notifySales(kind: AnyPushKind, event: PushEvent, owners: readonly string[]): Promise<void> {
    try {
      const owned = owners.length ? await this.audience.recipients(kind, owners) : [];
      const ids = owned.length ? owned.map((p) => p.id) : await this.audience.salesIds();
      await this.notifyProfiles({ ...event, kind, profileIds: ids });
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
      const profiles = await this.audience.recipients(target.kind, ids);
      const text = {
        ...pushText(target.kind, target.vars),
        ...(target.title ? { title: target.title } : {}),
      };
      const device = lockScreenText(target);
      const data = { kind: target.kind, ...target.data };
      for (const profile of profiles) {
        const [row, shown] = [textFor(profile.role, text), textFor(profile.role, device)];
        await this.deliver({ profile, target, text: row, device: shown, data });
      }
    } catch (e) {
      this.warn(`${event.kind}:${event.subject}`, e);
    }
  }

  /** One profile: the row (awaited), then (new rows only) the browsers and the app, not awaited. */
  private async deliver({ profile, target, text, device, data }: Delivery): Promise<void> {
    try {
      const { data: inserted, error } = await this.db
        .from('push_notifications')
        .upsert(
          {
            profile_id: profile.id,
            kind: target.kind,
            ...text,
            data,
            dedup_key: pushDedupKey(target, profile.id),
          },
          { onConflict: 'dedup_key', ignoreDuplicates: true },
        )
        .select('id, created_at');
      if (error) throw new Error(error.message);
      const row = inserted[0];
      if (!row) return; // already notified
      const web = {
        ...device,
        url: webNotificationPath(data, profile.role),
        tag: `${target.kind}:${target.subject}`,
      };
      const toDevice = { ...data, ...target.deviceData };
      const appOnly = target.appOnly === true;
      if (!target.bellOnly)
        void this.channels.send({ profile, row, text: device, data: toDevice, web, appOnly });
    } catch (e) {
      this.warn(`${target.kind}:${target.subject} → ${profile.id}`, e);
    }
  }

  private warn(what: string, e: unknown): void {
    this.log.warn(`push ${what} failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}
