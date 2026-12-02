import { t } from '@ab/mobile-kit';
import { fileLabel } from '@/teacher/report/components/AttachmentsField';

const mb = (n: string) => t.reports.sizeMb.replace('{n}', n);

describe('fileLabel', () => {
  it('names a PDF, a recording and an image by their mime', () => {
    expect(fileLabel({ mime: 'application/pdf', size: 1_048_576 })).toBe(
      `${t.reports.fileKind.pdf} · ${mb('1.0')}`,
    );
    expect(fileLabel({ mime: 'audio/mpeg', size: 2_097_152 })).toBe(
      `${t.reports.fileKind.audio} · ${mb('2.0')}`,
    );
    expect(fileLabel({ mime: 'image/jpeg', size: 524_288 })).toBe(
      `${t.reports.fileKind.image} · ${mb('0.5')}`,
    );
  });

  it('never shows less than 0.1 MB', () => {
    expect(fileLabel({ mime: 'image/png', size: 10 })).toBe(
      `${t.reports.fileKind.image} · ${mb('0.1')}`,
    );
  });
});
