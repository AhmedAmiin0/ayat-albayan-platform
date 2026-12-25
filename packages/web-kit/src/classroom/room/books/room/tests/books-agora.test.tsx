import { fireEvent, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const agora = { app_id: 'app-1', uid: 7, identity: 'teacher-1', pass: 'pass-1' };

it.each([
  ['the seat’s pass on Agora, whose token the api cannot read', { agora }, 'pass-1'],
  ['the room token on LiveKit', {}, 'tok'],
])('a book’s page is asked for with %s', async (_name, seat, room_token) => {
  const { api } = openBookRoom({ role: 'teacher', ...seat });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /نور البيان/ }));
  await screen.findByTestId('book-page-image');
  expect(api.writes()[0]?.body).toMatchObject({ room_token });
});
