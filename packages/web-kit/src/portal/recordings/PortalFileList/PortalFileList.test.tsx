import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { lessonFile, signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { PortalFileList } from './PortalFileList';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;
const voice = lessonFile({
  id: 'f2',
  kind: 'voice_note',
  title: 'ملاحظة صوتية',
  mime: 'audio/mp4',
  media: 'audio',
});

const other = lessonFile({ id: 'f3', title: 'جدول', mime: 'text/csv', media: 'file' });

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
});

describe('PortalFileList', () => {
  it('renders nothing with no report and no files', () => {
    const { container } = renderPortal(
      <PortalFileList studentId="s1" reportId={null} files={[]} />,
    );
    expect(container.innerHTML).toBe('');
  });

  it('lists the report PDF first and counts it with the files', () => {
    renderPortal(<PortalFileList studentId="s1" reportId="r-L1" files={[lessonFile()]} />);
    expect(screen.getByRole('region', { name: F.title })).toBeTruthy();
    expect(screen.getByText(F.header.replace('{n}', '2'))).toBeTruthy();
    const items = screen.getAllByRole('listitem');
    expect(items[0]?.textContent).toContain(F.reportPdf);
    expect(items[1]?.textContent).toContain('ورقة الواجب');
  });

  it('counts only the files when the lesson has no sent report', () => {
    renderPortal(<PortalFileList studentId="s1" reportId={null} files={[lessonFile()]} />);
    expect(screen.getByText(F.header.replace('{n}', '1'))).toBeTruthy();
    expect(screen.queryByText(F.reportPdf)).toBeNull();
  });

  it('plays a voice note in place, with no open button', async () => {
    mockApi.onWrite(() => signed('https://files.example/n.m4a'));
    renderPortal(<PortalFileList studentId="s1" reportId={null} files={[voice]} />);
    expect(await screen.findByLabelText(F.kinds.voice_note, { selector: 'audio' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: new RegExp(F.open) })).toBeNull();
  });

  it('opens a picture in the page viewer', async () => {
    mockApi.onWrite(() => signed('https://files.example/p.png'));
    renderPortal(<PortalFileList studentId="s1" reportId={null} files={[lessonFile()]} />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `${F.open} · ورقة الواجب` }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('offers the download of a file the viewer cannot draw, and no open button', async () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { assign, href: 'http://localhost/' });
    mockApi.onWrite(() => signed('https://files.example/t.csv'));
    renderPortal(<PortalFileList studentId="s1" reportId={null} files={[other]} />);
    expect(screen.queryByRole('button', { name: new RegExp(F.open) })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: `${t.familyFiles.download} · جدول` }));
    await vi.waitFor(() => expect(assign).toHaveBeenCalledWith('https://files.example/t.csv'));
    vi.unstubAllGlobals();
  });
});
