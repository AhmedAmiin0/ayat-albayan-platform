import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { held, HELD, LESSON, NEXT, showPanel } from './lesson-panel.testing';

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

const r = t.teacherLessonPanel.resources;
const resourcesOf = (id: string) => `/teachers/me/lessons/${id}/resources`;
const readPaths = () => mockApi.reads().map((x) => x.path);

afterEach(() => mockApi.reset());

test('the next lesson by default; the last held one on a pick', async () => {
  await showPanel(mockApi, { next: NEXT, lessons: [held] });
  const last = await screen.findByText(new RegExp(r.lastLesson.split(' ·')[0] ?? ''));
  expect(readPaths()).toContain(resourcesOf(LESSON));
  await fireEvent.press(last);
  await waitFor(() => expect(readPaths()).toContain(resourcesOf(HELD)));
});

test('no held lesson: the next lesson only, no choice to make', async () => {
  await showPanel(mockApi, { next: NEXT, lessons: [] });
  expect(await screen.findByTestId('lesson-resources')).toBeOnTheScreen();
  expect(screen.queryByText(new RegExp(r.lastLesson.split(' ·')[0] ?? ''))).toBeNull();
});

test('no lesson ahead but one held: its materials still open', async () => {
  await showPanel(mockApi, { next: null, lessons: [held] });
  expect(await screen.findByTestId('lesson-resources')).toBeOnTheScreen();
  expect(readPaths()).toContain(resourcesOf(HELD));
});
