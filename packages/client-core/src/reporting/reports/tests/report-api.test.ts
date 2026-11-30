import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { reportCalls } from '../report-api';

const ID = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';

describe('report calls', () => {
  it('reads a report on the path of today and refuses a bad answer', async () => {
    const api = answeringCall({});
    await expect(reportCalls(api.call).get({ id: ID })).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
    expect(api.reads()).toEqual([{ method: 'GET', path: `/reports/${ID}` }]);
  });

  it('autosaves and sends both forms on the paths of today', async () => {
    const api = answeringCall({});
    const calls = reportCalls(api.call);
    await calls.draft({ id: ID }, { notes: 'x' }).catch(() => null);
    await calls.submit({ id: ID }, { expectedVersion: 1 }).catch(() => null);
    await calls.draftV2({ id: ID }, { notes: 'x' }).catch(() => null);
    await calls.submitV2({ id: ID }, { expectedVersion: 1, program: 'quran' }).catch(() => null);
    const asked = api.writes().map((sent) => `${sent.method} ${sent.path}`);
    expect(asked).toEqual([
      `PUT /reports/${ID}/draft`,
      `POST /reports/${ID}/submit`,
      `PUT /reports/${ID}/v2/draft`,
      `POST /reports/${ID}/v2/submit`,
    ]);
  });

  it('asks for the pdf link and its retry on the paths of today', async () => {
    const link = { url: 'https://files.test/r.pdf', expires_at: '2026-11-20T18:00:00Z' };
    const api = answeringCall(link);
    await expect(reportCalls(api.call).pdf({ id: ID })).resolves.toEqual(link);
    await reportCalls(api.call)
      .retryPdf({ id: ID })
      .catch(() => null);
    expect(api.reads()).toEqual([{ method: 'GET', path: `/reports/${ID}/pdf` }]);
    expect(api.writes()[0]).toMatchObject({ method: 'POST', path: `/reports/${ID}/pdf/retry` });
  });

  it('opens the lesson report form on the path of today and refuses a bad answer', async () => {
    const api = answeringCall({ entries: [] });
    await expect(reportCalls(api.call).form({ id: ID })).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
    expect(api.reads()).toEqual([{ method: 'GET', path: `/lessons/${ID}/report-form` }]);
  });
});
