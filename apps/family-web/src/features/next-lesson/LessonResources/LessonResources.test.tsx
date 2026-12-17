import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderAt } from '@/test/render-at';
import { LessonResources } from './LessonResources';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '11111111-1111-4111-8111-111111111111';
const LESSON = '22222222-2222-4222-8222-222222222222';
const PATH = `/portal/students/${STUDENT}/lessons/${LESSON}/resources`;
const S = t.portal.lessonScreen;

const item = (over: object) => ({
  id: '33333333-3333-4333-8333-333333333333',
  lesson_id: LESSON,
  kind: 'file',
  title: 'سورة الملك.pdf',
  url: 'https://files.example.com/signed/1',
  mime: 'application/pdf',
  size_bytes: 1200,
  duration_ms: null,
  created_at: '2026-12-16T10:00:00.000Z',
  ...over,
});

function show(items: object[]) {
  mockApi.answer('GET', PATH, { items });
  renderAt(<LessonResources studentId={STUDENT} lessonId={LESSON} />);
}

afterEach(() => mockApi.reset());

describe('«مواد الحلقة» on the student lesson screen (docs/72 Part 7 item 5)', () => {
  it('reads the lesson’s resources from the family route', async () => {
    show([]);
    expect(await screen.findByText(S.resourcesEmpty)).toBeTruthy();
    expect(screen.getByRole('heading', { name: S.resources })).toBeTruthy();
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: PATH });
  });

  it('a file and a link open in a new tab without the opener, named by their titles', async () => {
    show([
      item({}),
      item({
        id: '44444444-4444-4444-8444-444444444444',
        kind: 'link',
        title: 'تفسير',
        url: 'https://example.com/t',
      }),
    ]);
    const file = await screen.findByRole('link', {
      name: S.resourceOpen.replace('{title}', 'سورة الملك.pdf'),
    });
    expect(file.getAttribute('href')).toBe('https://files.example.com/signed/1');
    expect(file.getAttribute('target')).toBe('_blank');
    expect(file.getAttribute('rel')).toBe('noopener noreferrer');
    const link = screen.getByRole('link', { name: S.resourceOpen.replace('{title}', 'تفسير') });
    expect(link.getAttribute('href')).toBe('https://example.com/t');
    expect(screen.getByText(S.resourceKinds.link)).toBeTruthy();
  });

  it('a voice note plays on the page; a file with no signed link says why, no link', async () => {
    show([
      item({ kind: 'voice', title: 'تسميع', mime: 'audio/mp4', duration_ms: 4000 }),
      item({ id: '55555555-5555-4555-8555-555555555555', url: null, title: 'ورقة' }),
    ]);
    expect(await screen.findByLabelText('تسميع')).toBeTruthy();
    expect(screen.getByText(S.resourceMissing)).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a failed read keeps the retry line', async () => {
    mockApi.onRead(async () => Promise.reject(new Error('down')));
    renderAt(<LessonResources studentId={STUDENT} lessonId={LESSON} />);
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
  });
});
