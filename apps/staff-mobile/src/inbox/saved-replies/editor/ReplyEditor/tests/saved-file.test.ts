import type { SavedReply } from '@ab/shared';
import { savedFile } from '@/inbox/saved-replies/editor/ReplyEditor/saved-file';

const reply = (attachment: SavedReply['attachment']): SavedReply => ({
  id: 'r1',
  scope: 'mine',
  title: 'متابعة',
  body: 'أهلًا',
  attachment,
  position: 0,
  updated_at: '2026-11-01T00:00:00Z',
});

test('a new reply starts with no file', () => {
  expect(savedFile(null)).toBeNull();
});

test('a saved reply with no file starts with none', () => {
  expect(savedFile(reply(null))).toBeNull();
});

test('a saved file shows its name only, with no path until a new upload', () => {
  const file = { name: 'الحساب.pdf', mime: 'application/pdf' as const, size: 1024 };
  expect(savedFile(reply(file))).toEqual({ name: 'الحساب.pdf' });
});
