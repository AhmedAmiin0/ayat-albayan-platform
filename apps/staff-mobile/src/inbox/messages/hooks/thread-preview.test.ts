import { t } from '@ab/mobile-kit';
import { templateLine, threadPreview } from './message-text';
import { thread } from '@/inbox/shared/thread-fixtures';

// A chats list row's last line (R-MOB-02); Meta's `unsupported` has its own words.
const empty = { ...thread, last_direction: 'inbound' as const, last_body: null, last_media_mime: null, last_template_key: null };

test('a last message whose content never arrived: «رسالة لم يصل محتواها», not the generic line', () => {
  expect(threadPreview({ ...empty, last_unsupported: true })).toBe(t.inbox.previewUnsupported);
  expect(threadPreview(empty)).toBe(t.inbox.media.other);
});

test('text, files and templates read as before', () => {
  expect(threadPreview({ ...empty, last_body: 'السلام عليكم' })).toBe('السلام عليكم');
  expect(threadPreview({ ...empty, last_media_mime: 'image/jpeg', last_body: 'الواجب' })).toBe(`${t.inbox.media.image}: الواجب`);
  expect(threadPreview({ ...empty, last_direction: 'outbound', last_body: 'أهلًا' })).toBe(`${t.inbox.you} أهلًا`);
});

test('a deleted last message, the ad’s welcome and an unsupported echo read as notes', () => {
  const ours = { ...empty, last_direction: 'outbound' as const };
  const you = (text: string) => `${t.inbox.you} ${text}`;
  expect(threadPreview({ ...empty, last_note: 'deleted' })).toBe(t.inbox.deletedMessage);
  expect(threadPreview({ ...ours, last_note: 'ad_welcome', last_body: 'أهلًا بك' })).toBe(you('أهلًا بك'));
  expect(threadPreview({ ...ours, last_note: 'ad_welcome' })).toBe(you(t.inbox.adWelcome));
  expect(threadPreview({ ...ours, last_note: 'unsupported' })).toBe(you(t.inbox.unsupportedEcho));
});

test('an edit marker never becomes the preview: «[edit]» is gone from the list', () => {
  expect(threadPreview({ ...empty, last_body: 'الحلقة الساعة 6' })).not.toContain('[');
});

test('a template with no body reads as its name; one without a file keeps the plain line', () => {
  const sent = { ...empty, last_template_key: 'booking_confirmation' };
  expect(threadPreview(sent)).toBe(templateLine('booking_confirmation'));
  expect(threadPreview({ ...sent, last_template_key: '' })).toBe(t.inbox.media.other);
  expect(threadPreview({ ...empty, last_media_mime: 'audio/ogg' })).toBe(t.inbox.media.audio);
});
