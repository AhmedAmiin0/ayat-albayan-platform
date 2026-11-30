import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { reportPageCalls } from '../report-page-api';

const PUBLIC_ID = 'b'.repeat(32);
const REPORT_ID = '6f1c2b0e-8a4d-4c1e-9b7a-3d2e1f0a9b8c';

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('report page calls', () => {
  it('opens a link by its public id on the path of today', async () => {
    const { client, request } = clientAnswering({});
    const asked = reportPageCalls(client).byPublicId({ publicId: PUBLIC_ID });
    await expect(asked).rejects.toBeInstanceOf(ApiError);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/report-pages/${PUBLIC_ID}` }),
    );
  });

  it('opens a list row by its report uuid on the path of today', async () => {
    const { client, request } = clientAnswering({});
    await expect(reportPageCalls(client).byReportId({ id: REPORT_ID })).rejects.toMatchObject({
      body: { code: 'bad_response' },
    });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: `/report-pages/by-report/${REPORT_ID}` }),
    );
  });
});
