import { reportPageViewSchema } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import { pageFacts, pageRow, PUBLIC_ID, REPORT_ID, user } from './report-page.fakes';
import type { ReportPageRepo } from './report-page.repo';
import { ReportPageService } from './report-page.service';
import { ReportReaders } from './report-readers';

function setup(row = pageRow(), facts = pageFacts()) {
  const repo = {
    report: vi.fn(async () => row),
    facts: vi.fn(async () => facts),
    owns: vi.fn(async (profileId: string) => profileId === 'owner'),
  };
  const storage = {
    signedDownloads: vi.fn(
      async () =>
        new Map([
          ['r/a.pdf', 'https://files.example/a'],
          ['r/b.png', 'https://files.example/b'],
        ]),
    ),
    signedDownload: vi.fn(async () => ({
      url: 'https://files.example/report.pdf',
      expires_at: '',
    })),
  };
  const r = repo as unknown as ReportPageRepo;
  const service = new ReportPageService(
    r,
    new ReportReaders(r),
    storage as unknown as StorageService,
  );
  return { service, repo, storage };
}

describe('ReportPageService.signedIn — the live page for a reader', () => {
  it('the saved report, its files in upload order with signed URLs, and the PDF', async () => {
    const { service, repo, storage } = setup();
    const view = await service.signedIn({ by: 'public', value: PUBLIC_ID }, user('sales', 'owner'));
    expect(repo.report).toHaveBeenCalledWith({ by: 'public', value: PUBLIC_ID });
    expect(view).toMatchObject({
      public_id: PUBLIC_ID,
      student: { name: 'سهيلة' },
      teacher: { name: 'أبرار' },
      tz: 'Asia/Riyadh',
    });
    expect(view.attachments.map((f) => f.url)).toEqual([
      'https://files.example/a',
      'https://files.example/b',
    ]);
    expect(view.pdf).toEqual({ url: 'https://files.example/report.pdf' });
    expect(storage.signedDownload).toHaveBeenCalledWith(
      expect.objectContaining({ bucket: 'reports', path: 's1/l1.pdf', download: 'lesson-2-سهيلة.pdf' }),
    );
    expect(view.report).toMatchObject({
      form_version: 2,
      attendance: 'on_time',
      grade_overall: 'excellent',
    });
    // The clients parse it with the shared schema (rule 12).
    expect(reportPageViewSchema.parse(view)).toEqual(view);
    expect(JSON.stringify(view)).not.toMatch(/storage_path|pdf_error|r\/a\.pdf/);
  });

  it('another assistant (not the owner) gets 404, as an unknown report', async () => {
    const { service } = setup();
    await expect(
      service.signedIn({ by: 'id', value: REPORT_ID }, user('sales', 'other')),
    ).rejects.toMatchObject({
      response: { code: 'report_not_found' },
    });
  });

  it('a draft or an unknown key: 404 (the repo reads submitted reports only)', async () => {
    const { service, repo } = setup();
    repo.report.mockResolvedValueOnce(null as never);
    await expect(
      service.signedIn({ by: 'public', value: PUBLIC_ID }, user('admin')),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('the PDF still rendering (an edit): the page shows the saved report, no PDF link', async () => {
    const { service, storage } = setup(pageRow({ pdf_status: 'pending' }));
    const view = await service.signedIn({ by: 'public', value: PUBLIC_ID }, user('admin'));
    expect(view.pdf).toBeNull();
    expect(storage.signedDownload).not.toHaveBeenCalled();
  });
});

describe('ReportPageService: the lesson number', () => {
  const slotOf = async (facts: ReturnType<typeof pageFacts>) => {
    const view = await setup(pageRow(), facts).service.signedIn(
      { by: 'public', value: PUBLIC_ID },
      user('admin'),
    );
    return view.lesson.slot;
  };

  it("the lesson's place in its package, as the PDF prints it", async () => {
    expect(await slotOf(pageFacts())).toEqual({ position: 2, total: 8 });
  });

  it('counts on into the next package', async () => {
    const start = { startsOn: '2026-11-01', createdAt: '2026-11-01T08:00:00Z' };
    const packages = [...pageFacts().packages, { id: 'p2', lessonsTotal: 12, ...start }];
    expect(await slotOf(pageFacts({ packageN: 10, packages }))).toEqual({ position: 2, total: 12 });
  });

  it('a lesson outside a package has none', async () => {
    expect(await slotOf(pageFacts({ packageN: null }))).toBeNull();
  });
});

describe('ReportPageService answers', () => {
  it('a page whose signed file link is not a url is 500 response_invalid', async () => {
    const { service, storage } = setup();
    storage.signedDownloads.mockResolvedValueOnce(new Map([['r/a.pdf', 'r/a.pdf']]));
    await expect(
      service.signedIn({ by: 'public', value: PUBLIC_ID }, user('admin')),
    ).rejects.toMatchObject({ message: 'response_invalid' });
  });
});

describe('ReportPageService: the PDF download name', () => {
  const savedAs = async (facts: ReturnType<typeof pageFacts>, name: string) => {
    const { service, storage } = setup(pageRow(), facts);
    await service.signedIn({ by: 'public', value: PUBLIC_ID }, user('admin'));
    expect(storage.signedDownload).toHaveBeenCalledWith(
      expect.objectContaining({ download: name }),
    );
  };

  it('a trial lesson: lesson-trial-{student}', async () => {
    const lesson = { ...pageFacts().lesson, rule: { package: 'trial' as const } };
    await savedAs(pageFacts({ lesson }), 'lesson-trial-سهيلة.pdf');
  });

  it('no package slot: the lesson date in the student zone', async () => {
    await savedAs(pageFacts({ packageN: null }), 'lesson-2026-10-04-سهيلة.pdf');
  });
});
