import type { StaffCandidates, StaffContract, StaffDepartments, StaffEnding } from '@ab/shared';
import type { StaffFile, StaffPage, StaffPaperKinds, StaffPapers } from '@ab/shared';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { USERS } from '../../support/core/users';
import { bellRung, dropFiles, teacherOfLogin, turnStaffFiles } from '../../support/people/hr-reads';
import { API, call, TAG, tokenOf } from '../../support/sales/assistant-api';

// Every read of the staff files through the real API and database, with the part on
// (R-HR-03, docs/83-hr.md §6). Everybody here is invented.

const NAME = `رنا تجربة ${TAG}`;
const DEPARTMENT = `قسم ${TAG}`;
const PDF = Buffer.from('%PDF-1.4\n%e2e\n');

test.describe.serial('the reads of the staff files (real API + database)', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let admin = '';
  let teacher = '';
  let person = '';
  let department = '';

  const ask = async <T>(
    request: APIRequestContext,
    how: { path: string; method?: 'GET' | 'POST' | 'PATCH'; body?: object; token?: string },
  ) => {
    const { method = 'GET', token = admin, ...rest } = how;
    const { status, body } = await call<T>(request, { token, method, ...rest });
    expect(status, `${method} ${how.path} ${JSON.stringify(body)}`).toBeLessThan(300);
    return body;
  };
  const listed = async (request: APIRequestContext, filters: Record<string, string>) => {
    const query = new URLSearchParams({ q: NAME, ...filters }).toString();
    const page = await ask<StaffPage>(request, { path: `/hr/staff?${query}` });
    return page.items.map(({ id }) => id);
  };

  test.beforeAll(async () => {
    admin = await tokenOf(USERS.admin.email, USERS.admin.password);
    teacher = await tokenOf(USERS.teacher.email, USERS.teacher.password);
    await turnStaffFiles(true);
  });
  test.afterAll(async () => {
    await turnStaffFiles(false);
    await dropFiles({ name: NAME, department: DEPARTMENT });
  });

  test('a person with a contract and a department is found by each filter', async ({ request }) => {
    const body = { own_name: NAME, job_title: 'تنسيق', lives_abroad: false };
    const made = await ask<StaffFile>(request, { method: 'POST', path: '/hr/staff', body });
    person = made.id;
    const contract = {
      ...{ kind: 'fixed', paid_by: 'month', from_day: '2026-01-01', until_day: '2031-12-31' },
      ...{ trial_until: null, notice_days: 30, registered_no: null, registered_on: null },
    };
    const path = `/hr/staff/${person}/contracts`;
    await ask<StaffContract>(request, { method: 'POST', path, body: contract });
    const named = { method: 'POST', path: '/hr/departments', body: { name: DEPARTMENT } } as const;
    department = (await ask<{ id: string }>(request, named)).id;
    const change = { version: made.version, department_id: department };
    await ask(request, { method: 'PATCH', path: `/hr/staff/${person}`, body: change });

    expect(await listed(request, {})).toEqual([person]);
    expect(await listed(request, { department })).toEqual([person]);
    expect(await listed(request, { department: 'none' })).toEqual([]);
    expect(await listed(request, { state: 'left' })).toEqual([]);
    expect(await listed(request, { state: 'away' })).toEqual([]);
    expect(await listed(request, { papers: 'missing' })).toEqual([person]);
    expect(await listed(request, { papers: 'complete' })).toEqual([]);
  });

  test('the file, the departments, the kinds and what is open answer', async ({ request }) => {
    const file = await ask<StaffFile>(request, { path: `/hr/staff/${person}` });
    expect(file).toMatchObject({ name: NAME, department: { id: department } });
    expect(file.contracts).toMatchObject([{ kind: 'fixed', paid_by: 'month', state: 'valid' }]);
    const { items } = await ask<StaffDepartments>(request, { path: '/hr/departments' });
    expect(items.find(({ id }) => id === department)).toMatchObject({ people: 1, leader: null });
    const kinds = await ask<StaffPaperKinds>(request, { path: '/hr/paper-kinds' });
    expect(kinds.items.map(({ key }) => key)).toContain('identity');
    const ending = await ask<StaffEnding>(request, { path: `/hr/staff/${person}/ending` });
    expect(ending).toEqual({ teacher_id: null, profile_id: null, open: [] });
    const papers = await ask<StaffPapers>(request, { path: `/hr/staff/${person}/papers` });
    expect(papers.papers).toEqual([]);
    expect(papers.kinds.some(({ missing }) => missing)).toBe(true);
  });

  test('a teacher without a file is a candidate, and then reads their own', async ({ request }) => {
    const { items } = await ask<StaffCandidates>(request, { path: '/hr/staff/candidates' });
    const teacher_id = await teacherOfLogin();
    expect(items.map((who) => who.teacher_id)).toContain(teacher_id);
    const unknown = await call(request, { token: teacher, method: 'GET', path: '/hr/me' });
    expect(unknown.status).toBe(404);
    const body = { people: [{ teacher_id }] };
    const added = { method: 'POST', path: '/hr/staff/import', body } as const;
    expect((await ask<{ added: string[] }>(request, added)).added).toHaveLength(1);
    await ask(request, { path: '/hr/me', token: teacher });
    const own = await ask<StaffPapers>(request, { path: '/hr/me/papers', token: teacher });
    expect(own.papers).toEqual([]);
  });

  test('a paper the person sends waits, and the bell of the office rings', async ({ request }) => {
    const { kinds } = await ask<StaffPapers>(request, { path: '/hr/me/papers', token: teacher });
    const kind_id = kinds.find(({ key }) => key === 'identity')?.id;
    const rung = await bellRung('staff_papers');
    const size = { mime: 'application/pdf', size: PDF.length };
    const slot = await ask<{ path: string; signed_url: string }>(request, {
      ...{ method: 'POST', path: '/hr/me/papers/upload-url', body: size, token: teacher },
    });
    const headers = { 'content-type': 'application/pdf' };
    const put = await request.fetch(slot.signed_url, { method: 'PUT', data: PDF, headers });
    expect(put.ok()).toBe(true);
    const sent = await ask<{ state: string }>(request, {
      ...{ method: 'POST', path: '/hr/me/papers', token: teacher },
      body: { kind_id, path: slot.path },
    });
    expect(sent.state).toBe('waiting');
    await expect.poll(() => bellRung('staff_papers')).toBeGreaterThan(rung);

    const page = await ask<StaffPage>(request, { path: '/hr/staff?papers=waiting' });
    expect(page.items.map(({ role }) => role)).toEqual(['teacher']);
    expect(page.counts.papers_waiting).toBe(1);
  });

  test('with the part off each of them is not there', async ({ request }) => {
    await turnStaffFiles(false);
    const paths = ['/hr/staff', `/hr/staff/${person}`, '/hr/departments', '/hr/paper-kinds'];
    for (const path of [...paths, '/hr/staff/candidates', '/hr/me', '/hr/me/papers']) {
      const res = await request.get(`${API}${path}`, {
        headers: { authorization: `Bearer ${admin}` },
      });
      expect([res.status(), (await res.json()).code], path).toEqual([404, 'hr_part_off']);
    }
  });
});
