import { expect, it } from 'vitest';
import { meetingRoomBookListSchema } from '../meetings';

it('a meeting’s list from a later API is read, without the field this client does not know', () => {
  const answer = { books: [], can_upload: true, uploads_to_library: true };
  expect(meetingRoomBookListSchema.parse({ ...answer, a_later_field: { n: 1 } })).toEqual(answer);
});
