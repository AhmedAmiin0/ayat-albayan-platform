import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { kid } from '@ab/web-kit/portal/portal.fixtures';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { RecordingsPanel } from '@ab/web-kit/portal/recordings/RecordingsPanel/RecordingsPanel';
import { lessonPage, recording, signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const FF = t.familyFiles;
const items = [
  recording(),
  recording({
    id: 'B',
    lesson_id: 'L2',
    lesson_starts_at: '2026-11-10T14:00:00.000Z',
    media: 'video',
  }),
];

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  mockApi.onRead(async ({ path }) => (path.endsWith('/recordings') ? { items } : lessonPage()));
  mockApi.onWrite(() => signed());
});

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

describe('RecordingsPanel: what plays, and audio beside video (boards FamRecWebParts, FamRecWebVideo)', () => {
  it('marks the playing lesson «قيد التشغيل» until it pauses', async () => {
    renderPortal(<RecordingsPanel student={kid()} onOpenReport={vi.fn()} />);
    fireEvent.click(await screen.findByRole('button', { name: t.audioPlayer.play }));
    const rows = screen.getAllByRole('button', { pressed: true });
    expect(within(rows[0] as HTMLElement).getByText(FF.playing)).toBeTruthy();
    fireEvent.pause(screen.getByLabelText(t.lessonFiles.recording, { selector: 'audio' }));
    expect(screen.queryByText(FF.playing)).toBeNull();
  });

  it('with a video among them: the mixed hint and «صوتي» / «مرئي» on each row', async () => {
    renderPortal(<RecordingsPanel student={kid()} onOpenReport={vi.fn()} />);
    expect(await screen.findByText(FF.mixedHint)).toBeTruthy();
    expect(screen.getByText(FF.audioMark)).toBeTruthy();
    expect(screen.getByText(FF.videoMark)).toBeTruthy();
  });

  it('a picture opens in the viewer on the page, not a new tab', async () => {
    vi.stubGlobal('open', vi.fn());
    renderPortal(<RecordingsPanel student={kid()} onOpenReport={vi.fn()} />);
    fireEvent.click(
      await screen.findByRole('button', { name: `${t.lessonFiles.open} · ورقة الواجب` }),
    );
    expect(await screen.findByRole('dialog', { name: 'ورقة الواجب' })).toBeTruthy();
    expect(window.open).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
