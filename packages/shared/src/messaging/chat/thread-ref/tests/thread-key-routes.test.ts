import { describe, expect, it } from 'vitest';
import type { RouteSpec } from '@ab/core';
import {
  chatFileRoutes,
  chatFileSendRoutes,
  chatMediaRoutes,
  crmInboxReadRoutes,
  inboxSearchRoutes,
  lessonRatingRoutes,
  messageHideRoutes,
  messageReactionRoutes,
  messageSearchHitSchema,
  messageViewSchema,
  saveNumberRoutes,
  stickerSendRoutes,
  threadForwardSchema,
  threadReadRoutes,
  threadReopenRoutes,
  threadSendRoutes,
  threadViewSchema,
} from '../../..';

const REF = `t_${'a1B2_-'.repeat(7)}x`;
const ID = '00000000-0000-4000-8000-000000000001';
const groups = [
  ...[chatFileRoutes, chatFileSendRoutes, chatMediaRoutes, inboxSearchRoutes, lessonRatingRoutes],
  ...[messageHideRoutes, messageReactionRoutes, stickerSendRoutes, threadReadRoutes],
  ...[threadReopenRoutes, threadSendRoutes, crmInboxReadRoutes, saveNumberRoutes],
];
const byPhone: RouteSpec[] = groups
  .flatMap((g) => Object.values<RouteSpec>(g))
  .filter((r) => r.path.startsWith('/threads/:phone'));
const params = { messageId: ID, id: ID, page: '1' };

describe('a chat key in a /threads/:phone route is a phone or a thread ref (docs/71 Part 2)', () => {
  it.each(byPhone.map((r) => [`${r.method} ${r.path}`, r]))('%s', (_name, route) => {
    expect(route.params?.safeParse({ ...params, phone: REF }).success).toBe(true);
    expect(route.params?.safeParse({ ...params, phone: '+201001234567' }).success).toBe(true);
    expect(route.params?.safeParse({ ...params, phone: 'hello' }).success).toBe(false);
  });

  it('covers every chat route that names a phone', () => {
    expect(byPhone.length).toBeGreaterThanOrEqual(15);
    expect(byPhone.map((r) => `${r.method} ${r.path}`)).toContain('POST /threads/:phone/lead');
  });
});

describe('answers key a chat by phone or by ref', () => {
  it('ThreadView, MessageView and a search hit take a ref in phone_e164', () => {
    expect(threadViewSchema.shape.phone_e164.parse(REF)).toBe(REF);
    expect(messageViewSchema.shape.phone_e164.parse(REF)).toBe(REF);
    expect(messageSearchHitSchema.shape.phone_e164.parse(REF)).toBe(REF);
    expect(threadViewSchema.shape.phone_e164.safeParse('hello').success).toBe(false);
  });

  it('a forward takes refs and phones as targets, never junk', () => {
    const body = { messageId: ID, clientRequestId: ID };
    expect(
      threadForwardSchema.safeParse({ ...body, targets: [REF, '+201001234567'] }).success,
    ).toBe(true);
    expect(threadForwardSchema.safeParse({ ...body, targets: ['t_short'] }).success).toBe(false);
  });
});
