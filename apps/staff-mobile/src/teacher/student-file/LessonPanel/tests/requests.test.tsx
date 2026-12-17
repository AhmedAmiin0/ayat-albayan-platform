import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { asked, NEXT, REQ, showPanel } from './lesson-panel.testing';

const mockApi = mockCall();
jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  router: { push: jest.fn(), back: jest.fn() },
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/classroom', () => ({ openRoom: jest.fn(), useRoomsInApp: () => true }));

const w = t.teacherLessonPanel;
const cards = t.studentChannel.cards;

afterEach(() => mockApi.reset());

test('a family request shows with its proposed time and note; accept asks once', async () => {
  mockApi.onWrite(async () => asked('family'));
  await showPanel(mockApi, { next: NEXT, lessons: [asked('family')] });
  expect(await screen.findByTestId('panel-request')).toBeOnTheScreen();
  expect(screen.getByText(w.requestNote.replace('{note}', 'Travel'))).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(cards.accept));
  await fireEvent.press(screen.getByText(cards.accept));
  await waitFor(() =>
    expect(mockApi.writes().map((x) => x.path)).toEqual([`/teachers/me/requests/${REQ}/accept`]),
  );
  expect(await screen.findByText(w.answered)).toBeOnTheScreen();
});

test('decline sends the optional note to the family', async () => {
  mockApi.onWrite(async () => asked('family'));
  await showPanel(mockApi, { next: NEXT, lessons: [asked('family')] });
  await fireEvent.press(await screen.findByText(cards.decline));
  await fireEvent.changeText(screen.getByLabelText(cards.declineNote), 'مشغولة');
  await fireEvent.press(screen.getByText(cards.declineSend));
  await waitFor(() =>
    expect(mockApi.writes()[0]).toMatchObject({
      path: `/teachers/me/requests/${REQ}/decline`,
      body: { note: 'مشغولة' },
    }),
  );
});

test('her own proposal is not a family request: no answers here', async () => {
  await showPanel(mockApi, { next: NEXT, lessons: [asked('teacher')] });
  await screen.findByText(w.reschedule);
  await waitFor(() =>
    expect(mockApi.reads().map((r) => r.path.split('?')[0])).toContain('/teachers/me/lessons'),
  );
  expect(screen.queryByTestId('panel-request')).toBeNull();
});
