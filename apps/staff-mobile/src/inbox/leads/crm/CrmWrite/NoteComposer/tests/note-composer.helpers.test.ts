import {
  mentionsIn,
  withMention,
} from '@/inbox/leads/crm/CrmWrite/NoteComposer/note-composer.helpers';

const HIND = { id: 'h1', name: 'هند' };
const SALMA = { id: 's1', name: 'سلمى' };

test('withMention: «@name » after the text, one space before it', () => {
  expect(withMention('', HIND)).toBe('@هند ');
  expect(withMention('اتصلي', HIND)).toBe('اتصلي @هند ');
  expect(withMention('اتصلي ', HIND)).toBe('اتصلي @هند ');
});

test('mentionsIn: only the picked still named in the text, once each', () => {
  expect(mentionsIn('@هند و@هند', [HIND, HIND, SALMA])).toEqual(['h1']);
  expect(mentionsIn('بلا إشارة', [HIND])).toEqual([]);
});
