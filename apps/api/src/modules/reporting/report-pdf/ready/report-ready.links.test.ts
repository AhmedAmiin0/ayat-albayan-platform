import { linkRowOf } from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ShortLinks } from '@/modules/platform/short-links';
import { ReportFeedbackLink } from '@/modules/reporting/report-pdf/feedback-link';
import { sampleSource } from '@/modules/reporting/report-pdf/report-pdf.fakes';
import { readyMessages } from './report-ready-choice';

// docs/72 Part 6: the report page and the feedback page the family gets, built with the
// production origins, are customer rows of the links table (the family app's).
const NOW = new Date('2026-09-29T15:12:00Z');
const PAIR = { lessonId: 'l1', studentId: 's1' };
const LINK = { token: 'tok.sig', expiresAt: new Date('2026-10-13T15:12:00Z') };

function setup(link: typeof LINK | null = LINK) {
  vi.stubEnv('WEB_ORIGIN', 'https://app.ayatalbayan.com,https://family.ayatalbayan.com');
  const feedback = { forLesson: vi.fn(async () => link) };
  const short = {
    forTarget: vi.fn<(t: { url: string }) => Promise<string>>(
      async () => 'https://api.ayatalbayan.com/r/Ab12Cd34Ef',
    ),
  };
  return { short, links: new ReportFeedbackLink(feedback, short as unknown as ShortLinks) };
}

describe('the report message links against the links table', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('the long feedback link is the customer /feedback/, its short link the shared /r/', async () => {
    const { short, links } = setup();
    const { feedbackUrl } = await links.links(PAIR, NOW);
    expect(linkRowOf(short.forTarget.mock.lastCall?.[0].url ?? '')).toMatchObject({
      audience: 'customer',
      prefix: '/feedback/',
    });
    expect(linkRowOf(feedbackUrl)).toMatchObject({ audience: 'shared', prefix: '/r/' });
  });

  it('report_ready_v2 names the customer /report/ page the family app opens', async () => {
    const made = await setup().links.links(PAIR, NOW);
    const approved = new Set(['report_ready_v2']);
    const source = sampleSource();
    const input = { ...made, source, now: NOW, pdfPath: 'p.pdf', minutes: 30, approved };
    const [family] = readyMessages(input);
    const page = family?.template_params['4'] ?? '';
    expect(linkRowOf(page)).toMatchObject({ audience: 'customer', app: 'family', claimed: true });
    expect(page.endsWith(source.report.public_id)).toBe(true);
  });

  it('no feedback link: the bare web address goes, which no row covers', async () => {
    const { feedbackUrl } = await setup(null).links.links(PAIR, NOW);
    expect(feedbackUrl).toBe('https://app.ayatalbayan.com');
    expect(linkRowOf(feedbackUrl)).toBeNull();
  });
});
