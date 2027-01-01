import { act, renderHook } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { freshQueryClient, queryWrapper } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { lesson, student } from '@/portal/portal.fixtures';
import { useJoin } from './use-join';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const LINK = 'https://meet.example/abc';
const NOW = new Date('2026-11-15T15:25:00.000Z');
const MEET = lesson(NOW, 5, { way_in: 'external', meeting_url: LINK });

interface JoinCase {
  from: string;
  here?: () => boolean;
  opened: string[][];
}

const CASES: JoinCase[] = [
  { from: 'the lesson card, which never asks: its link opens', opened: [[LINK]] },
  { from: 'a chat still in front: the link opens', here: () => true, opened: [[LINK]] },
  { from: 'a chat that was left: nothing opens', here: () => false, opened: [] },
];

test.each(CASES)('a lesson in the browser, joined from $from', async ({ here, opened }) => {
  const open = jest.spyOn(Linking, 'openURL').mockReset().mockResolvedValue(true);
  const wrapper = queryWrapper(freshQueryClient());
  const { result } = await renderHook(() => useJoin(student().id, here), { wrapper });
  await act(async () => result.current.mutateAsync(MEET));
  expect(open.mock.calls).toEqual(opened);
});
