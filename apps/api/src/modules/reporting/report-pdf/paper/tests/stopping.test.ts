import { FastifyAdapter } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { requestOf } from '@/common/jobs/work';
import { WorkJob } from '@/common/jobs/work/jobs';
import { WorkTakers } from '@/common/jobs/work/takers';
import { type Way, WAYS } from '@/common/jobs/work/testing/ways';
import { FakeWorkStore } from '@/common/jobs/work/testing/work-store.fake';
import { WORK_DELIVERY, WORK_KINDS } from '@/common/jobs/work/work.tokens';
import { reportPaper } from '@/modules/reporting/report-pdf/paper/report-paper.work';
import {
  newWorld,
  PAYLOAD,
  paperProcess,
} from '@/modules/reporting/report-pdf/paper/testing/report-paper.world';
import { PdfRenderer } from '@/modules/reporting/report-pdf/render/pdf-renderer';

const PRINT_MS = 100;
const launch = vi.hoisted(() => vi.fn());
vi.mock('playwright-core', () => ({ chromium: { launch } }));

/** Prints in PRINT_MS; closing it cuts what is being printed, as Chromium does. */
function slowBrowser() {
  const cuts: (() => void)[] = [];
  const pdf = () =>
    new Promise<Uint8Array>((resolve, reject) => {
      cuts.push(() => reject(new Error('Target page, context or browser has been closed')));
      setTimeout(() => resolve(new Uint8Array([37])), PRINT_MS);
    });
  const page = { setContent: vi.fn(), evaluate: vi.fn(), pdf };
  const context = { newPage: () => Promise.resolve(page), close: () => Promise.resolve() };
  const close = vi.fn(() => {
    for (const cut of cuts) cut();
    return Promise.resolve();
  });
  return { newContext: () => Promise.resolve(context), on: vi.fn(), close };
}

async function app(store: FakeWorkStore, way: Way) {
  const w = newWorld();
  const { taker, publisher } = paperProcess(w);
  const module = await Test.createTestingModule({
    providers: [
      PdfRenderer,
      WorkJob,
      { provide: WORK_KINDS, useValue: [reportPaper.kind] },
      WorkTakers,
      { provide: WORK_DELIVERY, useValue: way.make({ store }) },
    ],
  }).compile();
  const nest = module.createNestApplication(new FastifyAdapter(), { logger: false });
  publisher.print.mockImplementation(async () => {
    await nest.get(PdfRenderer).render('<p>report</p>');
    return { text: 'first' };
  });
  nest.get(WorkTakers).register(taker);
  await nest.init();
  return { w, nest };
}

afterEach(() => vi.unstubAllEnvs());

describe.each(WAYS)(
  'report.paper, $name: the process is told to stop in the middle of a print',
  (way) => {
    beforeEach(() => vi.stubEnv('APP_ROLE', way.role));

    it('the paper in hand is finished, no try is used, and only then the browser goes', async () => {
      const browser = slowBrowser();
      launch.mockResolvedValue(browser);
      const store = new FakeWorkStore(() => Date.now());
      await store.add([requestOf(reportPaper, PAYLOAD)]);
      const { w, nest } = await app(store, way);
      void nest.get(WorkJob).kick();
      await vi.waitFor(() => expect(launch).toHaveBeenCalled());
      await nest.close();
      expect(store.rows[0]).toMatchObject({ state: 'done', tries: 1, code: null });
      expect(w.row.status).toBe('ready');
      expect(browser.close).toHaveBeenCalledTimes(1);
    });
  },
);
