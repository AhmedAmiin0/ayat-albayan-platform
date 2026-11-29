import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import { answeringCall } from '../../../core/http/testing/answering-call';
import { jobApplicantCalls } from '../job-applicants-api';

const ID = 'a1111111-1111-4111-8111-111111111111';
const PATH = `/job-applicants/${ID}`;
const APPLICANT = {
  id: ID,
  phone_e164: '+201001234567',
  name: 'منى',
  status: 'new',
  cv_url: null,
  recitation_url: null,
  notes: null,
  from_lead_id: null,
  created_by: null,
  created_at: '2026-11-27T03:00:00+00:00',
  updated_at: '2026-11-27T03:00:00+00:00',
};

describe('job applicant calls', () => {
  it('reads one page with its sort and filters', async () => {
    const page = { items: [APPLICANT], total: 1, page: 2, pageSize: 25 };
    const api = answeringCall(page);
    const query = { page: 2, pageSize: 25, sort: 'name', dir: 'desc', cv: 'yes' } as const;
    await expect(jobApplicantCalls(api.call).list(query)).resolves.toEqual(page);
    expect(api.reads()).toEqual([
      { method: 'GET', path: '/job-applicants?page=2&pageSize=25&sort=name&dir=desc&cv=yes' },
    ]);
  });

  it('reads, creates and edits an applicant on the paths of today', async () => {
    const api = answeringCall(APPLICANT);
    const calls = jobApplicantCalls(api.call);
    await expect(calls.get(ID)).resolves.toEqual(APPLICANT);
    expect(api.reads()).toEqual([{ method: 'GET', path: PATH }]);
    await calls.create({ phone_e164: '+201001234567' });
    await calls.update({ id: ID, body: { notes: 'جيد' } });
    await calls.changeStatus({ id: ID, status: 'reviewing' });
    expect(api.writes()).toEqual([
      { method: 'POST', path: '/job-applicants', body: { phone_e164: '+201001234567' } },
      { method: 'PATCH', path: PATH, body: { notes: 'جيد' } },
      { method: 'PATCH', path: `${PATH}/status`, body: { status: 'reviewing' } },
    ]);
  });

  it('deletes an applicant with no body', async () => {
    const api = answeringCall(undefined);
    await jobApplicantCalls(api.call).remove(ID);
    expect(api.writes()).toEqual([{ method: 'DELETE', path: PATH }]);
  });

  it('throws bad_response for an applicant outside the pipeline', async () => {
    const api = answeringCall({ ...APPLICANT, status: 'contacted' });
    const failure = await jobApplicantCalls(api.call)
      .get(ID)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});
