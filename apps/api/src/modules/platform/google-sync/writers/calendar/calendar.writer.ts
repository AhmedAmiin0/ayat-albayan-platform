import { Injectable } from '@nestjs/common';
import { contentHash } from './content-hash';
import { eventBody, isOurEvent } from './event-format';
import { scriptEventAt } from './script-guard';
import { deleteOwn, isGoneError, isLive } from './own-event';
import type { Inserting } from './calendar.types';
import { CLEARED, copyOf, isImported, isWanted, keptEventId, notOurs } from './calendar-item';
import { GoogleAlerts } from '@/modules/platform/google-sync/google-alerts';
import type { EventRef, GoogleClient, GoogleEventBody } from '@/modules/platform/google-sync/google-client.port';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { GoogleMapQueries } from '@/modules/platform/google-sync/map/google-map.queries';
import { GoogleSyncSource, type LessonSource } from '@/modules/platform/google-sync/sync/google-sync.source';
import { planned, synced, type ItemWriter, type WriteCtx } from '@/modules/platform/google-sync/sync/write-context';

const MAIN_CALENDAR = 'primary';

/**
 * teacher_event / main_event (docs/24 §3): one single event per calendar-managed lesson
 * (platform-origin, or any lesson of a teacher whose calendar_owner is 'platform') on the teacher's
 * confirmed calendar, and its copy on the academy's main calendar. It only ever reads, updates or
 * deletes the event id it recorded, after checking our extendedProperties tag; an event someone
 * deleted is `gone` and is not recreated until the lesson changes again (§2.4). Before inserting an
 * imported lesson's event, the duplicate guard looks for the script's event in that slot and, if
 * found, writes nothing.
 */
@Injectable()
export class CalendarWriter implements ItemWriter {
  constructor(
    private readonly source: GoogleSyncSource,
    private readonly map: GoogleMapQueries,
    private readonly alerts: GoogleAlerts,
  ) {}

  async write(item: SyncItem, ctx: WriteCtx): Promise<ItemResult> {
    const src = await this.source.lesson(item.subject_id);
    if (!isWanted(src)) return this.remove(item, { ctx, imported: isImported(src) });
    const calendarId = await this.calendarFor(item, src);
    if (!calendarId) return this.unmapped(src);
    return this.place(item, { ctx, src, calendarId });
  }

  private calendarFor(item: SyncItem, src: LessonSource): Promise<string | null> | string {
    return copyOf(item) === 'main' ? MAIN_CALENDAR : this.map.teacherCalendar(src.teacherId);
  }

  private async unmapped(src: LessonSource): Promise<ItemResult> {
    await this.alerts.teacherUnmapped({ teacherId: src.teacherId, name: src.lesson.teacherName });
    return { state: 'skipped', reason: 'teacher_unmapped' };
  }

  private async place(
    item: SyncItem,
    input: { ctx: WriteCtx; src: LessonSource; calendarId: string },
  ): Promise<ItemResult> {
    const { ctx, src, calendarId } = input;
    const event = eventBody(src.lesson, copyOf(item));
    const hash = contentHash({ calendarId, event });
    const eventId = keptEventId(item, calendarId);
    if (eventId && hash === item.content_hash)
      return synced({ googleId: eventId, parentId: calendarId, hash });
    const method = eventId ? 'PUT' : 'POST';
    if (!ctx.live) return planned({ method, target: `calendar:${calendarId}`, summary: event.summary });
    const { google } = ctx;
    if (eventId) return this.update({ google, calendarId, eventId, item, event, hash });
    return this.insert(item, { google, calendarId, src, event, hash });
  }

  private async insert(item: SyncItem, input: Inserting): Promise<ItemResult> {
    const held = await this.beforeInsert(item, input);
    if (held) return held;
    const { google, calendarId, event, hash } = input;
    const made = await google.insertEvent({ calendarId, event });
    return synced({ googleId: made.id, parentId: calendarId, hash });
  }

  /** Our own event, after checking our tag; deleted in Google ⇒ gone (§2.4). */
  private async update(
    input: EventRef & {
      google: GoogleClient;
      item: SyncItem;
      event: GoogleEventBody;
      hash: string;
    },
  ): Promise<ItemResult> {
    const { google, calendarId, eventId, item, event, hash } = input;
    const ev = await google.getEvent({ calendarId, eventId });
    if (!isLive(ev)) return { state: 'gone', error: 'deleted_in_google' };
    if (!isOurEvent(ev, item.subject_id)) return notOurs(item);
    try {
      await google.updateEvent({ calendarId, eventId, event });
    } catch (e) {
      if (isGoneError(e)) return { state: 'gone', error: 'deleted_in_google' };
      throw e;
    }
    return synced({ googleId: eventId, parentId: calendarId, hash });
  }

  /**
   * Before a new event: our old one on the previous calendar goes (a new teacher calendar), then
   * the duplicate guard for an imported lesson — the script's event in that slot ⇒ one alert, write
   * nothing.
   */
  private async beforeInsert(
    item: SyncItem,
    input: { google: GoogleClient; calendarId: string; src: LessonSource },
  ): Promise<ItemResult | null> {
    const { google, calendarId, src } = input;
    if (item.google_id && item.google_parent_id) {
      const old = await deleteOwn(google, {
        calendarId: item.google_parent_id,
        eventId: item.google_id,
        lessonId: item.subject_id,
      });
      if (old === 'foreign') return notOurs(item);
    }
    if (src.origin || !(await scriptEventAt(google, { calendarId, startsAt: src.lesson.startsAt })))
      return null;
    await this.alerts.scriptStillRunning({
      teacherId: src.teacherId,
      name: src.lesson.teacherName,
      since: src.ownerChangedAt,
    });
    return { state: 'skipped', reason: 'script_event_present', googleId: null, parentId: null };
  }

  /**
   * Cancelled / moved / not calendar-managed: remove our own event if we made one, else nothing.
   */
  private async remove(
    item: SyncItem,
    input: { ctx: WriteCtx; imported: boolean },
  ): Promise<ItemResult> {
    const { ctx } = input;
    if (!item.google_id || !item.google_parent_id) {
      return input.imported ? { state: 'skipped', reason: 'not_platform_origin' } : CLEARED;
    }
    const target = `calendar:${item.google_parent_id}`;
    if (!ctx.live) return planned({ method: 'DELETE', target, summary: item.google_id });
    const out = await deleteOwn(ctx.google, {
      calendarId: item.google_parent_id,
      eventId: item.google_id,
      lessonId: item.subject_id,
    });
    return out === 'foreign' ? notOurs(item) : CLEARED;
  }
}
