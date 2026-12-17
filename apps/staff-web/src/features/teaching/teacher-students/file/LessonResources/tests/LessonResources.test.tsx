import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { LessonResources } from '@/features/teaching/teacher-students/file/LessonResources';

const upload = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@/lib/storage/upload-slot', () => ({ uploadSigned: upload }));

const r = t.teacherLessonPanel.resources;
const LESSON = 'a1111111-1111-4111-8111-111111111111';
const RES = 'd1111111-1111-4111-8111-111111111111';
const item = {
  ...{ id: RES, lesson_id: LESSON, kind: 'link', title: 'سورة الملك' },
  ...{ url: 'https://example.test/x', mime: null, size_bytes: null, duration_ms: null },
  created_at: '2026-12-17T10:00:00.000Z',
};
const list = `/teachers/me/lessons/${LESSON}/resources`;
const show = (items: unknown[] = []) => {
  mockApi.answer('GET', list, { items });
  const options = { queries: { retry: false }, mutations: { retry: false } };
  const client = new QueryClient({ defaultOptions: options });
  render(
    <QueryClientProvider client={client}>
      <LessonResources lessonId={LESSON} />
    </QueryClientProvider>,
  );
};

describe('the lesson materials on the teacher file', () => {
  afterEach(() => {
    mockApi.reset();
    upload.mockReset();
  });

  it('lists a material with its kind; delete asks first, then removes it', async () => {
    mockApi.onWrite(async () => undefined);
    show([item]);
    expect(await screen.findByText('سورة الملك')).toBeTruthy();
    expect(screen.getByText(t.studentChannel.cards.resourceKinds.link)).toBeTruthy();
    fireEvent.click(
      screen.getByRole('button', { name: r.removeOf.replace('{title}', 'سورة الملك') }),
    );
    fireEvent.click(screen.getAllByRole('button', { name: r.remove }).at(-1) ?? document.body);
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual(
        expect.objectContaining({ method: 'DELETE', path: `/teachers/me/lesson-resources/${RES}` }),
      ),
    );
  });

  it('a file goes to its slot, then becomes a resource of the lesson', async () => {
    mockApi.onWrite(async ({ path }) =>
      path.endsWith('/upload-url')
        ? {
            bucket: 'lesson-resources',
            path: `${LESSON}/a.pdf`,
            token: 'tok',
            signedUrl: 'https://s.test',
          }
        : item,
    );
    upload.mockResolvedValue({ error: null });
    show();
    const pdf = new File(['%PDF'], 'واجب.pdf', { type: 'application/pdf' });
    fireEvent.change(await screen.findByLabelText(r.addFile), { target: { files: [pdf] } });
    expect(await screen.findByText(r.added)).toBeTruthy();
    expect(upload).toHaveBeenCalledTimes(1);
    expect(mockApi.writes().map((w) => w.path)).toEqual([`${list}/upload-url`, list]);
  });

  it('a file type the bucket refuses never leaves the browser', async () => {
    show();
    const exe = new File(['x'], 'a.exe', { type: 'application/x-msdownload' });
    fireEvent.change(await screen.findByLabelText(r.addFile), { target: { files: [exe] } });
    expect(await screen.findByText(r.problems.type)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it('a link must be https; a good one is added', async () => {
    mockApi.onWrite(async () => item);
    show();
    fireEvent.change(await screen.findByLabelText(r.linkTitle), { target: { value: 'تلاوة' } });
    fireEvent.change(screen.getByLabelText(r.linkUrl), { target: { value: 'http://x.test' } });
    fireEvent.click(screen.getByRole('button', { name: r.save }));
    expect(await screen.findByText(r.linkInvalid)).toBeTruthy();
    fireEvent.change(screen.getByLabelText(r.linkUrl), { target: { value: 'https://x.test/a' } });
    fireEvent.click(screen.getByRole('button', { name: r.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()[0]).toMatchObject({
        path: list,
        body: { kind: 'link', title: 'تلاوة', url: 'https://x.test/a' },
      }),
    );
  });
});
