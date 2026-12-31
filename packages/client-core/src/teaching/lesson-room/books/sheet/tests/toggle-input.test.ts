import { expect, it, vi } from 'vitest';
import { stageToggleSamples } from '../../testing/stage-toggle.samples';
import { toggleInputOf } from '..';

it('the button takes its room’s stores, the mushaf’s switch and the refusal line', () => {
  const room = stageToggleSamples().showBook;
  const show = vi.fn();
  const books = { ...room.books, refused: { ...room.books.refused, show } };
  const off = { ...room.mushaf, canShare: false };
  const input = toggleInputOf({ ...room, books, mushaf: off });
  expect(input).toMatchObject({ quranOn: false, access: room.access });
  expect([input.books, input.mushaf]).toEqual([room.books.store, room.mushaf.mushaf]);
  input.onRefused();
  expect(show).toHaveBeenCalledTimes(1);
});
