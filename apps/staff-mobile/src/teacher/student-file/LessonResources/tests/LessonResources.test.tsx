import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { LessonResources } from '@/teacher/student-file/LessonResources';
import { item, LESSON, LIST, note, pdf, RES, stored } from './lesson-resources.fixture';

const mockUpload = jest.fn();
const mockPickPdf = jest.fn();
const mockStop = jest.fn();
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/http/upload-slot', () => ({
  uploadSigned: (...args: unknown[]) => mockUpload(...args),
}));
jest.mock('@/student-file', () => ({
  useStaffChannelMedia: () => ({
    pickPdf: () => mockPickPdf(),
    recorder: { start: async () => true, stop: () => mockStop(), cancel: jest.fn() },
  }),
}));

const r = t.teacherLessonPanel.resources;
const show = async (items: unknown[] = []) => {
  mockApi.answer('GET', LIST, { items });
  await renderWithQuery(<LessonResources lessonId={LESSON} />, freshQueryClient());
};

beforeEach(() => mockUpload.mockResolvedValue({ error: null }));
afterEach(() => {
  mockApi.reset();
  mockUpload.mockReset();
  mockPickPdf.mockReset();
  mockStop.mockReset();
});

test('lists a material with its kind; delete asks first, then removes it', async () => {
  mockApi.onWrite(async () => undefined);
  await show([item]);
  expect(await screen.findByText('واجب الحفظ')).toBeOnTheScreen();
  expect(screen.getByText(t.studentChannel.cards.resourceKinds.file)).toBeOnTheScreen();
  await fireEvent.press(screen.getByLabelText(r.removeOf.replace('{title}', 'واجب الحفظ')));
  const [, confirm] = screen.getAllByText(r.remove);
  if (confirm) await fireEvent.press(confirm);
  expect(mockApi.writes()).toContainEqual(
    expect.objectContaining({ method: 'DELETE', path: `/teachers/me/lesson-resources/${RES}` }),
  );
});

test('a picked PDF goes to its slot, then becomes a resource of the lesson', async () => {
  mockPickPdf.mockResolvedValueOnce(pdf).mockResolvedValueOnce(null);
  mockApi.onWrite(stored);
  await show();
  await fireEvent.press(await screen.findByText(r.addPdf));
  expect(await screen.findByText(r.added)).toBeOnTheScreen();
  expect(mockUpload).toHaveBeenCalledTimes(1);
  expect(mockApi.writes().map((x) => x.path)).toEqual([`${LIST}/upload-url`, LIST]);
  await fireEvent.press(screen.getByText(r.addPdf));
  await waitFor(() => expect(screen.queryByText(r.added)).toBeNull());
});

test('a recorded note goes to its slot, then becomes a voice resource with its length', async () => {
  mockStop.mockResolvedValueOnce(note);
  mockApi.onWrite(stored);
  await show();
  await fireEvent.press(await screen.findByText(r.record));
  await fireEvent.press(await screen.findByText(r.stop));
  expect(await screen.findByText(r.added)).toBeOnTheScreen();
  expect(mockApi.writes().map((x) => x.path)).toEqual([`${LIST}/upload-url`, LIST]);
  const voice = { kind: 'voice', title: r.voiceTitle, duration_ms: 7200 };
  expect(mockApi.writes()[1]?.body).toMatchObject(voice);
});

test('a link must be https; the refusal says so and nothing is sent', async () => {
  await show();
  await fireEvent.changeText(await screen.findByLabelText(r.linkTitle), 'تلاوة');
  await fireEvent.changeText(screen.getByLabelText(r.linkUrl), 'http://x.test');
  await fireEvent.press(screen.getByText(r.addLink));
  expect(await screen.findByText(r.linkInvalid)).toBeOnTheScreen();
  expect(mockApi.writes()).toHaveLength(0);
});
