import { delivered, failed, inbound, message, uid } from '@/inbox/shared/thread-fixtures';
import { bubbleBox, bubbleFlags } from '@/inbox/messages/components/MessageBubble/bubble-view';

const ADMIN = { admin: true, manages: true };
const handedOff = { ...failed, error_code: 'handed_off' };

test('a failed send of ours is stuck for an admin who manages messages, and shows why', () => {
  expect(bubbleFlags(failed, ADMIN)).toMatchObject({ ours: true, stuck: true, why: true });
  expect(bubbleFlags(failed, { admin: true, manages: false }).stuck).toBe(false);
  expect(bubbleFlags(failed, { admin: false, manages: true }).stuck).toBe(false);
});

test('a hand-off asks the admin instead of showing a reason', () => {
  expect(bubbleFlags(handedOff, ADMIN)).toMatchObject({ why: false, asking: true });
  expect(bubbleFlags(handedOff, { admin: false, manages: true }).asking).toBe(false);
});

test('a delivered send and an inbound message are neither stuck nor failed', () => {
  const sent = { ...delivered, click_to_chat: null };
  expect(bubbleFlags(sent, ADMIN)).toMatchObject({ stuck: false, why: false, asking: false });
  expect(bubbleFlags(inbound, ADMIN)).toMatchObject({ ours: false, stuck: false, why: false });
});

test('an outbound click-to-chat send is stuck without having failed', () => {
  const held = { ...delivered, click_to_chat: failed.click_to_chat };
  expect(bubbleFlags(held, ADMIN)).toMatchObject({ stuck: true, why: false });
});

test('a text keeps its caption and has no file', () => {
  expect(bubbleFlags(inbound, ADMIN)).toMatchObject({ file: false, caption: inbound.body });
});

test('only a template with buttons widens the bubble', () => {
  const block = {
    header: null,
    footer: null,
    buttons: [{ type: 'quick_reply' as const, text: 'x' }],
  };
  const withButtons = message({ id: uid('b1'), template: block });
  const noButtons = message({ id: uid('b2'), template: { ...block, buttons: [] } });
  expect(bubbleBox(withButtons, false)).toMatchObject({ minWidth: 240, overflow: 'hidden' });
  expect(bubbleBox(noButtons, false)).not.toHaveProperty('minWidth');
});
