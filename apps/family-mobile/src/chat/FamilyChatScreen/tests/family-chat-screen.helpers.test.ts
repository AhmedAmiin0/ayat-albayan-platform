import { freshQueryClient } from '@ab/mobile-kit/testing';
import { Linking } from 'react-native';
import { router } from 'expo-router';
import { openMeeting, openResource } from '@/chat/FamilyChatScreen/family-chat-screen.helpers';
import { mockCall } from '@ab/testing/mock-call';
import { LESSON, STUDENT } from './family-chat.fixtures';

const mockApi = mockCall();
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
let mockRunning = false;
jest.mock('@ab/mobile-kit/room', () => ({
  ...jest.requireActual('@ab/mobile-kit/room'),
  backToRunningRoom: () => mockRunning,
}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const RESOURCE = '44444444-4444-4444-8444-444444444444';
const PATH = `/portal/students/${STUDENT}/lessons/${LESSON}/resources`;
const item = (url: string | null, mime: string | null = null) => ({
  ...{ id: RESOURCE, lesson_id: LESSON, kind: 'file', title: 'ورد', url, mime },
  ...{ size_bytes: null, duration_ms: null, created_at: '2026-12-17T16:00:00.000Z' },
});
const ref = { studentId: STUDENT, lessonId: LESSON, resourceId: RESOURCE };
const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  openURL.mockReset().mockResolvedValue(true);
  mockApi.reset();
});

test('a resource card opens its signed link from the lesson’s list in the browser', async () => {
  mockApi.onRead(async () => ({ items: [item('https://files.example.org/a')] }));
  await openResource(freshQueryClient(), ref, jest.fn());
  expect(openURL).toHaveBeenCalledWith('https://files.example.org/a');
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: PATH });
});

test('a resource taken down: refused, nothing opened', async () => {
  mockApi.onRead(async () => ({ items: [item(null)] }));
  await expect(openResource(freshQueryClient(), ref, jest.fn())).rejects.toThrow('resource_gone');
  expect(openURL).not.toHaveBeenCalled();
});

test('a picture card opens in the app’s viewer, never in another app', async () => {
  mockApi.onRead(async () => ({ items: [item('https://files.example.org/p', 'image/png')] }));
  const show = jest.fn();
  await openResource(freshQueryClient(), ref, show);
  expect(show).toHaveBeenCalledWith({ uri: 'https://files.example.org/p', label: 'ورد' });
  expect(openURL).not.toHaveBeenCalled();
});

test('an invite card pressed over the running lesson returns to that room, never a second', () => {
  mockRunning = true;
  openMeeting({ studentId: STUDENT, meetingId: RESOURCE, inApp: true });
  mockRunning = false;
  expect(router.push).not.toHaveBeenCalled();
});
