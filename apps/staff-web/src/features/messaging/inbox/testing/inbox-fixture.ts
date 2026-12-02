import { provisionalMessage } from '@ab/client-core';
import type {
  MessageView,
  TemplateView,
  ThreadDetail,
  ThreadStudentView,
  ThreadSubscriptionView,
  ThreadView,
} from '@ab/shared';
import type { InboxLead } from '@/features/messaging/inbox/api/api';
import { uid } from './uid';

// Test rows shaped like the Phase 4 API (docs/12 §4). Not imported by app code.

export const PHONE = '+966501234567';
/** A chat row's ids are uuids, as the shared chat view reads them. */
export const THREAD_LAST_ID = 'd0000000-0000-4000-8000-000000000001';
export const THREAD_LEAD_ID = 'd0000000-0000-4000-8000-000000000002';
export const MESSAGE_ID = 'd0000000-0000-4000-8000-000000000003';

export function thread(patch: Partial<ThreadView> = {}): ThreadView {
  return {
    phone_e164: PHONE,
    display_name: 'أم سهيلة',
    last_message_id: THREAD_LAST_ID,
    last_direction: 'inbound',
    last_body: 'السلام عليكم',
    last_template_key: null,
    last_status: 'delivered',
    last_media_mime: null,
    last_message_at: '2026-10-01T10:00:00Z',
    last_inbound_at: '2026-10-01T10:00:00Z',
    unread_count: 0,
    lead_id: THREAD_LEAD_ID,
    lead_name: 'أم سهيلة',
    lead_status: 'new',
    lead_source: 'facebook_ad',
    guardian_id: null,
    guardian_name: null,
    guardian_tz: null,
    teacher_id: null,
    teacher_name: null,
    session_open: true,
    subscribed: false,
    ...patch,
  };
}

/** A received row (client-core's provisional row with an inbound row's fields). */
export function message(patch: Partial<MessageView> = {}): MessageView {
  const now = new Date('2026-10-01T10:00:00Z');
  return {
    ...provisionalMessage({ id: MESSAGE_ID, phone: PHONE, body: 'السلام عليكم', now }),
    direction: 'inbound',
    status: 'delivered',
    lead_id: THREAD_LEAD_ID,
    ...patch,
  };
}

export const detail = (messages: MessageView[], patch: Partial<ThreadView> = {}): ThreadDetail => ({
  thread: thread(patch),
  messages,
  has_more: false,
  lessons: [],
  people: { guardian: null, lead: null, students: [] },
});

/** `sub` patches an 8-lesson package with 3 left and unpaid. */
export function pupil(
  patch: Partial<ThreadStudentView> = {},
  sub?: Partial<ThreadSubscriptionView> | null,
): ThreadStudentView {
  const package8: ThreadSubscriptionView = {
    id: uid('sub-1'),
    status: 'unpaid',
    package_size: '8',
    lessons_total: 8,
    lessons_used: 5,
    lessons_remaining: 3,
    open_packages: 1,
    price: 290,
    currency: 'SAR',
    paid_amount: 0,
    due_amount: 290,
    refunded_amount: 0,
    renews_on: null,
    starts_on: '2026-09-01',
  };
  const subscription = sub === null ? null : { ...package8, ...sub };
  return {
    id: uid('s-1'),
    name: 'سهيلة',
    code: 'AB-0183',
    teacher_name: 'أبرار',
    status: 'active',
    subscription,
    ...patch,
  };
}

export function template(patch: Partial<TemplateView> = {}): TemplateView {
  return {
    key: 'booking_confirmation_plain',
    meta_name: 'booking_confirmation_plain',
    language: 'ar',
    category: 'utility',
    header_format: null,
    body_ar: 'تم حجز حلقة {{1}} يوم {{2}}',
    footer_ar: 'أكاديمية آيات البيان',
    params: ['student_names', 'lesson_when'],
    buttons: [],
    status: 'approved',
    quality: 'GREEN',
    meta_id: 'meta-1',
    last_checked_at: '2026-10-01T09:00:00Z',
    last_error: null,
    submitted_at: null,
    line: 'notifications',
    sales_starter: false,
    ...patch,
  };
}

export function lead(patch: Partial<InboxLead> = {}): InboxLead {
  return {
    id: 'lead-1',
    phone_e164: PHONE,
    name: 'أم سهيلة',
    source: 'facebook_ad',
    status: 'new',
    last_inbound_at: '2026-10-01T10:00:00Z',
    last_outbound_at: null,
    created_at: '2026-09-30T10:00:00Z',
    qualification: {},
    tz: null,
    follow_up_paused: false,
    follow_up_stage: 0,
    next_follow_up_at: null,
    follow_up_note: null,
    follow_up_paused_by: null,
    updated_at: '2026-10-01T10:00:00Z',
    ...patch,
  };
}
