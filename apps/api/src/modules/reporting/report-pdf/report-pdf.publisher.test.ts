import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { fakeSettings } from '@/common/settings/settings.fakes';
import type { StorageService } from '@/common/storage/storage.service';
import type { PdfRenderer } from './render/pdf-renderer';
import { sampleSource } from './report-pdf.fakes';
import { ReportPdfPublisher } from './report-pdf.publisher';
import { ReportPdfSettings } from './report-pdf.settings';
import type { ReportPdfSource, ReportRow } from './report-pdf.source';

const NOW = new Date('2026-09-29T15:12:00Z');

const sample = (report: Partial<ReportRow>) => {
  const source = sampleSource();
  return { ...source, report: { ...source.report, ...report } };
};

function setup(found = true, store = fakeSettings(), report = {}) {
  const source = {
    load: vi.fn<(id: string, now: Date) => Promise<ReturnType<typeof sampleSource> | null>>(
      async () => (found ? sample(report) : null),
    ),
  };
  const renderer = {
    render: vi.fn<(html: string, footer?: string) => Promise<Uint8Array>>(
      async () => new Uint8Array([37, 80, 68, 70]),
    ),
    close: vi.fn(async () => undefined),
  };
  const storage = { upload: vi.fn(async (r: { path: string }) => r.path) };
  const publisher = new ReportPdfPublisher(
    source as unknown as ReportPdfSource,
    renderer as unknown as PdfRenderer,
    storage as unknown as StorageService,
  );
  // The settings arrive by property injection (the constructor stays at three parameters).
  const links = {
    feedbackUrl: 'https://api.example/r/Ab12Cd34Ef',
    feedbackToken: 'tok.sig',
    origin: 'https://app.example',
  };
  const feedback = { links: vi.fn(async () => links) };
  const templates = { approved: vi.fn(async () => new Set<string>()) };
  Object.assign(publisher, { settings: new ReportPdfSettings(store), feedback, templates });
  return { publisher, renderer, storage, source, feedback };
}

describe('ReportPdfPublisher — render and store one report', () => {
  it('renders the report HTML and overwrites reports/{student_id}/{lesson_id}.pdf', async () => {
    const { publisher, renderer, storage, source } = setup();
    const out = await publisher.publish('r1', NOW);
    // The clock reaches the source, so the next lesson is read after now, never one already past.
    expect(source.load).toHaveBeenCalledWith('r1', NOW);
    const html = renderer.render.mock.calls[0]?.[0] ?? '';
    expect(html).toContain('سلمى عبد الرحمن');
    expect(html).toContain('@font-face');
    // Used only when the report runs past one page: code and the lesson's local date, ASCII.
    expect(renderer.render.mock.calls[0]?.[1]).toMatch(/^AB-\d{4} \| \d{4}-\d{2}-\d{2}$/);
    expect(storage.upload).toHaveBeenCalledWith({
      bucket: 'reports',
      path: 's1/l1.pdf',
      body: new Uint8Array([37, 80, 68, 70]),
      contentType: 'application/pdf',
    });
    expect(out.path).toBe('s1/l1.pdf');
    // No link template approved: the family's report_ready (session_report_pdf) only.
    expect(out.messages).toHaveLength(1);
    expect(out.messages[0]).toMatchObject({
      template_key: 'report_ready',
      dedup_key: 'report_ready:r1',
      // session_report_pdf's {{4}}: the family's feedback link (shortened).
      template_params: { '4': 'https://api.example/r/Ab12Cd34Ef', document: { path: 's1/l1.pdf' } },
    });
  });

  it('print stores nothing; store uploads what was printed and says what to send', async () => {
    const { publisher, storage, source } = setup();
    const printed = await publisher.print('r1', NOW);
    expect(storage.upload).not.toHaveBeenCalled();
    const out = await publisher.store(printed);
    expect(source.load).toHaveBeenCalledTimes(1);
    expect(storage.upload).toHaveBeenCalledTimes(1);
    expect(out).toMatchObject({ path: 's1/l1.pdf', messages: [{ dedup_key: 'report_ready:r1' }] });
  });

  it('a quiet report (a restored copy) is stored like any other, and there is nothing to send', async () => {
    const { publisher, storage } = setup(true, fakeSettings(), { paper_quiet: true });
    const out = await publisher.publish('r1', NOW);
    expect(out).toEqual({ path: 's1/l1.pdf', messages: [] });
    expect(storage.upload).toHaveBeenCalledTimes(1);
  });

  it('a turn that was cut while it read the report opens no browser for it', async () => {
    const { publisher, renderer, feedback } = setup();
    const turn = new AbortController();
    feedback.links.mockImplementationOnce(async () => {
      turn.abort(new Error('too long'));
      return { feedbackUrl: '', feedbackToken: '', origin: 'https://app.example' };
    });
    await expect(publisher.print('r1', NOW, turn.signal)).rejects.toThrow('too long');
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('the upload can be cut off with the turn it belongs to', async () => {
    const { publisher, storage } = setup();
    const { signal } = new AbortController();
    await publisher.store(await publisher.print('r1', NOW), signal);
    expect(storage.upload).toHaveBeenCalledWith(expect.objectContaining({ signal }));
  });

  it('a report deleted since the claim is an error (the job marks it failed, a no-op)', async () => {
    const { publisher, storage } = setup(false);
    await expect(publisher.publish('r1', NOW)).rejects.toThrow('report not found');
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it('the footer prints the site from academy_contact and the number from academy_whatsapp_e164', async () => {
    const store = fakeSettings({ academy_contact: { site: 'example.org' }, academy_whatsapp_e164: '+201001234567' });
    const { publisher, renderer } = setup(true, store);
    await publisher.publish('r1', NOW);
    const html = renderer.render.mock.calls[0]?.[0] ?? '';
    expect(html).toContain('example.org');
    expect(html).toContain('+20 10 0123 4567');
  });

  it('a failed settings read is logged and the built-in contact is printed; the PDF is still made', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const store = fakeSettings();
    vi.mocked(store.all).mockRejectedValue(new Error('db down'));
    const { publisher, renderer, storage } = setup(true, store);
    await publisher.publish('r1', NOW);
    expect(renderer.render.mock.calls[0]?.[0]).toContain('+966 53 690 0446');
    expect(storage.upload).toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('db down'));
    warn.mockRestore();
  });

  it('close frees the browser', async () => {
    const { publisher, renderer } = setup();
    await publisher.close();
    expect(renderer.close).toHaveBeenCalled();
  });
});
