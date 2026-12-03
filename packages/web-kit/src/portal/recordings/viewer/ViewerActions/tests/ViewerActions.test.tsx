import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { lessonFile } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { ViewerActions } from '@ab/web-kit/portal/recordings/viewer/ViewerActions';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const V = t.familyFiles;
const file = lessonFile({ id: 'p1', title: 'خطة الحفظ', mime: 'application/pdf', media: 'pdf' });
const show = (url: string | undefined) =>
  renderPortal(<ViewerActions studentId="s1" file={file} url={url} />);

afterEach(() => {
  mockApi.reset('write');
  vi.unstubAllGlobals();
});

describe('ViewerActions', () => {
  it('shows nothing before the link is minted', () => {
    show(undefined);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button', { name: V.download })).toBeNull();
  });

  it('opens the shown link in a new tab and offers the download', () => {
    show('https://files.example/p1');
    const tab = screen.getByRole<HTMLAnchorElement>('link', { name: V.openTab });
    expect(tab.href).toBe('https://files.example/p1');
    expect(tab.rel).toBe('noopener noreferrer');
    expect(screen.getByRole('button', { name: V.download })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a saving link that cannot be had says the file failed', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('gone')));
    show('https://files.example/p1');
    fireEvent.click(screen.getByRole('button', { name: V.download }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe(t.lessonFiles.fileFailed);
  });
});
