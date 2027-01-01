import { describe, expect, it } from 'vitest';
import type { RunningMeetingBarProps } from '@ab/web-kit/components/channel/head/RunningMeetingBar/RunningMeetingBar.types';
import {
  joiningShown,
  refusalBeside,
} from '@ab/web-kit/components/channel/head/RunningMeetingBar/running-meeting-bar.helpers';

const SHOWN = 'c1111111-1111-4111-8111-111111111111';
const OTHER = 'c2222222-2222-4222-8222-222222222222';
const OPEN = { meetingId: SHOWN, readAtMs: 1_000 };
const attempt = { meetingId: SHOWN, namedError: 'named', outdatedFromMs: null };
const elsewhere = { ...attempt, meetingId: OTHER };
const props = (over: Partial<RunningMeetingBarProps>): RunningMeetingBarProps => ({
  ...{ studentId: 's1', tz: 'Asia/Riyadh', onJoin: () => undefined },
  ...over,
});

describe('joiningShown: the bar waits for its own meeting alone', () => {
  it.each([
    ['no join on its way', {}, false],
    ['a join with no meeting named is the bar’s', { busy: true }, true],
    ['the shown meeting’s join', { busy: true, attempt }, true],
    ['a card’s join of another meeting', { busy: true, attempt: elsewhere }, false],
  ])('%s', (_case, over, waits) => {
    expect(joiningShown(props(over), SHOWN)).toBe(waits);
  });
});

describe('refusalBeside: what is said of the last refused join', () => {
  const error = 'closed';
  const said = (over: Partial<RunningMeetingBarProps>) => refusalBeside(props(over), OPEN);

  it('nothing refused: nothing to say', () => {
    expect(said({})).toBeNull();
  });

  it('the refusal as it is with no meeting named, and once it took the bar away', () => {
    expect(said({ error })).toBe(error);
    expect(refusalBeside(props({ error, attempt }), null)).toBe(error);
  });

  it('beside the bar of another meeting the refusal names its own', () => {
    expect(said({ error, attempt: elsewhere })).toBe('named');
  });

  it('a refusal for the hour ends with a newer read of the open bar; any other stays', () => {
    const early = (outdatedFromMs: number) => ({ ...attempt, outdatedFromMs });
    expect(said({ error, attempt: early(OPEN.readAtMs + 1) })).toBe(error);
    expect(said({ error, attempt: early(OPEN.readAtMs) })).toBeNull();
    expect(said({ error, attempt })).toBe(error);
  });
});
