import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { lessonFile } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { ViewerBody } from '@ab/web-kit/portal/recordings/viewer/ViewerBody';

const url = 'https://files.example/x';

describe('ViewerBody', () => {
  it('a picture draws the image under its title', () => {
    render(<ViewerBody file={lessonFile()} url={url} />);
    expect(screen.getByRole<HTMLImageElement>('img', { name: 'ورقة الواجب' }).src).toBe(url);
  });

  it('a PDF opens in the browser reader titled by the file', () => {
    const file = lessonFile({ title: 'خطة الحفظ', mime: 'application/pdf', media: 'pdf' });
    render(<ViewerBody file={file} url={url} />);
    const frame = screen.getByTitle<HTMLIFrameElement>(
      t.familyFiles.pdfFrame.replace('{title}', 'خطة الحفظ'),
    );
    expect(frame.src).toBe(url);
  });

  it('a file of a later type draws nothing here; the viewer keeps its download button', () => {
    const file = lessonFile({ title: null, mime: 'video/mp4', media: 'file' });
    const { container } = render(<ViewerBody file={file} url={url} />);
    expect(container.innerHTML).toBe('');
  });

  it('a voice note draws nothing here', () => {
    const file = lessonFile({ kind: 'voice_note', title: null, mime: 'audio/mp4', media: 'audio' });
    const { container } = render(<ViewerBody file={file} url={url} />);
    expect(container.innerHTML).toBe('');
  });
});
