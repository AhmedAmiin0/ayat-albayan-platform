import { aRoomBook } from '@ab/client-core/books/testing';
import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookSent, openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';
import { mouseOver } from '@ab/web-kit/classroom/room/slide/testing/mouse-over';
import {
  letGoBeside,
  pressAfterTap,
  pulledDown,
} from '@ab/web-kit/classroom/room/slide/testing/unmeant-presses';

const TUHFA = aRoomBook({ title: 'تحفة الأطفال', kind: 'text', page_count: 1 });
const ROWS = [
  ['1:0:0', '1:0:1', '1:0:2'],
  ['2:0:0', '2:0:1', '2:0:2'],
];

const wordAt = (at: string): HTMLElement => {
  const word = screen.getAllByTestId('typed-word').find((w) => w.dataset.at === at);
  if (!word) throw new Error(`no word ${at}`);
  return word;
};

async function aTeacher() {
  const { client } = openBookRoom({ role: 'teacher', list: [TUHFA] });
  fireEvent.click(screen.getByTestId('books-button'));
  fireEvent.click(await screen.findByRole('button', { name: /تحفة الأطفال/ }));
  await screen.findByTestId('typed-page');
  const mouse = mouseOver(ROWS.map((row) => row.map(wordAt)));
  const sent = (kind: 'wmark' | 'unmark') =>
    bookSent(client).filter((message) => message?.t === kind).length;
  return { mouse, sent };
}

const CASES: [string, number, typeof pulledDown][] = [
  ['a press right after a tap: the tapped word alone', 1, pressAfterTap],
  ['a mouse pulled straight down: nothing', 0, pulledDown],
  ['a press let go beside the page, then a drag into it: nothing', 0, letGoBeside],
];

describe('only words the teacher meant are marked in a typed book (docs/82 §5)', () => {
  it.each(CASES)('%s', async (_, count, go) => {
    const { mouse, sent } = await aTeacher();
    go(mouse);
    expect(sent('wmark')).toBe(count);
  });

  it.each(CASES)('the eraser, %s', async (_, count, go) => {
    const { mouse, sent } = await aTeacher();
    ROWS.flat().forEach((at) => fireEvent.click(wordAt(at)));
    fireEvent.click(screen.getByTestId('book-tool-erase'));
    go(mouse);
    expect(sent('unmark')).toBe(count);
  });
});
