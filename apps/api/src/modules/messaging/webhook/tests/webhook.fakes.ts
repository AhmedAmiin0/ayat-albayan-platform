// Test fakes for the webhook services (not shipped behaviour).
import type { TablesInsert } from '@ab/db';
import { isUnsupportedMessage } from '@ab/shared';
import { vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import type { PushService } from '@/common/push/push.service';
import { lead } from '@/modules/sales/leads/leads.fakes';
import type { LeadsService } from '@/modules/sales/leads/leads.service';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { fakeSameHour } from '@/modules/teaching/lesson-links/same-hour/testing/same-hour.fakes';
import type { RatingStore } from '@/modules/teaching/lesson-rating/rating.store';
import type { LessonStatusService } from '@/modules/teaching/lessons/status/lesson-status.service';
import type { InboundEvent } from '@/modules/messaging/webhook/webhook.events';
import { InboundService } from '@/modules/messaging/webhook/inbound/webhook.inbound.service';
import { InboundStore } from '@/modules/messaging/webhook/inbound/webhook.inbound.store';
import { refillPatch } from '@/modules/messaging/webhook/inbound/inbound-refill';
import type { Contact, OutboundRow, WebhookRepo } from '@/modules/messaging/webhook/shared/webhook.repo';
import { QuickReplies } from '@/modules/messaging/webhook/inbound/webhook.quick-reply';
import { StatusService } from '@/modules/messaging/webhook/status/webhook.status.service';
import { externalServices } from '@/modules/messaging/webhook/external/tests/external.fakes';
import type { CrmConfirm } from '@/modules/messaging/webhook/crm-confirm';

export const LESSON_ID = '00000000-0000-4000-8000-0000000000a1';
export const GUARDIAN_ID = '00000000-0000-4000-8000-0000000000b1';
export const NEW_LEAD_ID = '00000000-0000-4000-8000-0000000000c1';
export const AT = new Date('2026-10-03T13:00:00Z');

export const nobody = (): Contact => ({ guardian: null, teacher: null, lead: null });

export function event(over: Partial<InboundEvent> = {}): InboundEvent {
  return {
    waMessageId: 'wamid.IN1',
    from: '966501234567',
    name: 'أم سهيلة',
    at: AT,
    type: 'text',
    body: 'السلام عليكم',
    replyKey: null,
    replyTo: null,
    mediaId: null,
    mediaMime: null,
    payload: null,
    line: null,
    ...over,
  };
}

export function outbound(over: Partial<OutboundRow> = {}): OutboundRow {
  return {
    id: 'msg-out-1',
    status: 'sent',
    phone_e164: '+966501234567',
    lesson_id: null,
    template_key: 'lesson_reminder',
    body: null,
    sent_at: '2026-10-03T12:00:00.000Z',
    delivered_at: null,
    read_at: null,
    attempts: 1,
    expires_at: null,
    guardians: { name: 'أم سهيلة' },
    leads: null,
    line: null,
    created_by: null,
    sent_by_teacher_id: null,
    interactive_payload: null,
    ...over,
  };
}

/** WebhookQueries with an in-memory wamid set, so replays behave like the unique index. */
export function fakeQueries() {
  const stored: TablesInsert<'messages'>[] = [];
  return {
    stored,
    identify: vi.fn().mockResolvedValue(nobody()),
    latestInSecond: vi.fn(async (phone: string, at: Date) => {
      const from = Math.floor(at.getTime() / 1000) * 1000;
      const times = stored
        .filter((r) => r.phone_e164 === phone && r.created_at)
        .map((r) => Date.parse(r.created_at ?? ''))
        .filter((t) => t >= from && t < from + 1000);
      return times.length ? new Date(Math.max(...times)) : null;
    }),
    insertInbound: vi.fn(async (row: TablesInsert<'messages'>) => {
      const old = stored.find((r) => r.wa_message_id === row.wa_message_id);
      if (!old) return stored.push(row) > 0;
      // As refillUnsupported's compare-and-set: only a stored `unsupported` row takes the content.
      const patch = refillPatch(row);
      if (patch && isUnsupportedMessage(old.interactive_payload)) Object.assign(old, patch);
      return false;
    }),
    deleteInbound: vi.fn(async (waMessageId: string) => {
      const i = stored.findIndex((r) => r.wa_message_id === waMessageId);
      if (i >= 0) stored.splice(i, 1);
    }),
    outboundByWaId: vi.fn().mockResolvedValue(null),
    numberIdFor: vi.fn().mockResolvedValue(null as string | null),
    moveStatus: vi.fn().mockResolvedValue(true),
    /** Any lesson is theirs, and still open. */
    guardianLesson: vi.fn<WebhookRepo['guardianLesson']>(async ({ lessonId }) => ({ id: lessonId, status: 'scheduled' })),
    recentLessonOutbound: vi.fn().mockResolvedValue(null),
    recentLessons: vi.fn<WebhookRepo['recentLessons']>().mockResolvedValue([]),
    tookAPlace: vi.fn<WebhookRepo['tookAPlace']>().mockResolvedValue([]),
    replyWindowMs: vi.fn().mockResolvedValue(48 * 3_600_000),
    updateLead: vi.fn().mockResolvedValue(undefined),
    guardianOwners: vi.fn().mockResolvedValue([] as string[]),
  };
}

export function fakeDeps() {
  return {
    queries: fakeQueries(),
    leads: { upsertByPhone: vi.fn().mockResolvedValue(lead({ id: NEW_LEAD_ID })) },
    lessons: { confirm: vi.fn().mockResolvedValue(LESSON_ID) },
    push: {
      notifyAdmins: vi.fn().mockResolvedValue(undefined),
      notifySales: vi.fn().mockResolvedValue(undefined),
    },
    audit: { record: vi.fn().mockResolvedValue(undefined) },
    ratings: { record: vi.fn().mockResolvedValue(1) },
    sameHour: fakeSameHour(),
  };
}
type Deps = ReturnType<typeof fakeDeps>;

/** The real services over the fakes. */
export function services(d: Deps = fakeDeps()) {
  const queries = d.queries as unknown as WebhookRepo;
  const push = d.push as unknown as PushService;
  const replies = new QuickReplies(
    queries,
    d.lessons as unknown as LessonStatusService,
    d.audit as unknown as AuditService,
    d.sameHour as unknown as SameHourLesson,
  );
  const store = new InboundStore(
    queries,
    d.leads as unknown as LeadsService,
    d.ratings as unknown as RatingStore,
  );
  const inbound = new InboundService(store, replies, push);
  const external = externalServices(d.queries);
  const crm = { adopt: vi.fn().mockResolvedValue(false) };
  const statuses = new StatusService(queries, push, external.status, crm as unknown as CrmConfirm);
  return { ...d, replies, inbound, statuses, external, crm };
}
