import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { EndedOffer } from '../EndedOffer';
import type { EndedOfferProps } from '../EndedOffer.types';

const mockSocket: { row?: (payload?: unknown) => void } = {};
jest.mock('../../../../../lib/http/supabase', () => {
  const ch = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      mockSocket.row = cb;
      return ch;
    },
    subscribe: () => ch,
  };
  return { supabase: { channel: () => ch, removeChannel: async () => 'ok' } };
});

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const R = t.roomReopen;
// The room was ended at 16:09; the lesson runs to 17:00.
const ENDS = '2026-10-05T17:00:00.000Z';

const props = (over: Partial<EndedOfferProps> = {}): EndedOfferProps => ({
  reopenUntil: ENDS,
  lessonId: LESSON,
  reopen: null,
  onAgain: jest.fn(),
  onBack: jest.fn(),
  ...over,
});

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-10-05T16:10:00.000Z'));
});
afterEach(() => jest.useRealTimers());

test('the teacher reopens while the lesson time runs, then joins again', async () => {
  const reopen = jest.fn(async () => ({}));
  const p = props({ reopen });
  await render(<EndedOffer {...p} />);
  expect(screen.getByText(R.teacherBody)).toBeTruthy();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: R.reopen }));
  });
  expect(reopen).toHaveBeenCalledTimes(1);
  expect(p.onAgain).toHaveBeenCalledTimes(1);
});

test('while the reopen runs, the line says so', async () => {
  const reopen = jest.fn(() => new Promise<never>(() => undefined));
  await render(<EndedOffer {...props({ reopen })} />);
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: R.reopen }));
  });
  expect(screen.getByText(R.reopening)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobileRoom.back })).toBeTruthy();
});

test('a refused reopen says why and keeps the button', async () => {
  const reopen = jest.fn(async () => Promise.reject(new Error('down')));
  await render(<EndedOffer {...props({ reopen })} />);
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: R.reopen }));
  });
  expect(screen.getByText(t.classroom.error.unknown)).toBeTruthy();
  expect(screen.getByRole('button', { name: R.reopen })).toBeTruthy();
});

test('the family reads that the teacher may reopen it, and may try again', async () => {
  const p = props();
  await render(<EndedOffer {...p} />);
  expect(screen.getByText(R.familyBody)).toBeTruthy();
  expect(screen.queryByRole('button', { name: R.reopen })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: R.retry }));
  expect(p.onAgain).toHaveBeenCalledTimes(1);
});

test('a reopened card over Realtime offers the way back in at once', async () => {
  await render(<EndedOffer {...props()} />);
  await act(async () => {
    mockSocket.row?.({
      eventType: 'INSERT',
      new: {
        kind: 'card',
        card: { type: 'lesson_reopened', lesson_id: LESSON, reopen_id: LESSON },
      },
    });
  });
  expect(screen.getByText(R.reopened)).toBeTruthy();
  expect(screen.getByRole('button', { name: R.rejoin })).toBeTruthy();
});

test('after the lesson time, the plain ended screen: no reopen and no retry', async () => {
  await render(<EndedOffer {...props({ reopen: jest.fn(), reopenUntil: null })} />);
  expect(screen.queryByRole('button', { name: R.reopen })).toBeNull();
  expect(screen.queryByRole('button', { name: R.retry })).toBeNull();
  expect(screen.getByText(t.roomFlow.ended.body)).toBeTruthy();
});

test('the offer goes when the lesson time ends, by a UI timer', async () => {
  await render(<EndedOffer {...props({ reopen: jest.fn() })} />);
  expect(screen.getByRole('button', { name: R.reopen })).toBeTruthy();
  await act(async () => {
    jest.advanceTimersByTime(50 * 60_000);
  });
  expect(screen.queryByRole('button', { name: R.reopen })).toBeNull();
});
