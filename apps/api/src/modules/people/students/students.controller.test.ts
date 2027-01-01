import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import { DB } from '@/common/db/db.module';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { featureRoot } from '@/common/infra/test-root';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { family, studentRow } from '@/modules/people/students/testing/students.rows';
import { StudentsModule } from './students.module';

const results: Record<string, FakeResult[]> = {};
const fake = fakeDb(results);
const verify: TokenVerifier = async (token) => ({ id: 'u1', email: null, role: token === 'admin' ? 'admin' : 'teacher' });
const G = { id: 'g1', name: 'ام جود', phone_e164: '+966501234567' };
const BODY = {
  name: 'سهيله',
  tz: 'Asia/Riyadh',
  guardian: { name: 'ام جود', phone_e164: '0501234567', tz: 'Asia/Riyadh', notes: '' },
};

describe('StudentsController (R-STU-02, R-STU-03)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [featureRoot(StudentsModule)],
    })
      .overrideProvider(DB)
      .useValue(fake.db)
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(systemResolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verify)
      .overrideProvider(SettingsService)
      .useValue(fakeSettings({ meeting_link_auto: true, gender_rule: true }))
      .compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());
  beforeEach(() => {
    for (const k of Object.keys(results)) results[k] = [];
  });

  const send = (opts: { method: 'GET' | 'POST' | 'PATCH'; url: string; payload?: object; token?: string }) =>
    app.inject({ ...opts, headers: { authorization: `Bearer ${opts.token ?? 'admin'}` } });

  it('teachers get 403', async () => {
    expect((await send({ method: 'GET', url: '/students', token: 'teacher' })).statusCode).toBe(403);
  });

  it('profile: no Meet link when the academy default holds lessons in our classroom', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const meet = { meeting_link: 'https://meet.google.com/abc', meeting_mode: null };
    const teacher = { id: 't1', display_name_ar: 'أبرار', display_name_en: null, ...meet };
    const guardian = { ...family, students: [] };
    results.students = [{ data: { ...studentRow(id), guardian, teacher } }];
    const res = await send({ method: 'GET', url: `/students/${id}` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ meeting_link: null, platform_classroom: true });
  });

  it('list: forwards the filters; junk filters → 400 (R-STU-01)', async () => {
    results.v_student_list = [{ data: [], count: 0 }];
    const girl = { id: 's1', code: 'AB-0183', teacher: { display_name_ar: 'أبرار' } };
    results.students = [{ data: [girl] }, { data: [] }, { data: [] }];
    const ok = await send({ method: 'GET', url: '/students?status=trial,active&teacher=none&package=unpaid&weekly=yes&woman=needed' });
    expect([ok.statusCode, ok.json().girls_with_man]).toEqual([200, 1]);
    const lists = fake.calls.filter((c) => c.table === 'v_student_list' && c.method === 'in').map((c) => c.args);
    expect(lists).toEqual([['status', ['trial', 'active']], ['code', ['AB-0183']]]);
    expect(fake.argsOf('v_student_list', 'is')).toEqual(['teacher_id', null]);
    const bad = await send({ method: 'GET', url: '/students?package=free' });
    expect(bad.statusCode).toBe(400);
  });

  it('teacher-options: a girl’s list holds women only while the rule is on (R-OPEN-02)', async () => {
    const teacher = { display_name_ar: 'أبرار', display_name_en: null, programs: ['quran'], status: 'active' };
    results.teachers = [{ data: [{ ...teacher, id: 't1', gender: 'female' }, { ...teacher, id: 't2', gender: 'male' }] }];
    const res = await send({ method: 'GET', url: '/students/teacher-options?studentGender=female' });
    expect([res.statusCode, res.json().map((o: { id: string }) => o.id)]).toEqual([200, ['t1']]);
  });

  it('status-counts returns a count per status', async () => {
    const n = [1, 2, 4, 3, 5, 6, 0, 0];
    results['v_student_list'] = n.map((count) => ({ count }));
    const res = await send({ method: 'GET', url: '/students/status-counts?teacher=none&woman=needed' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      new: 1,
      trial: 2,
      pending_subscription: 4,
      active: 3,
      pending_renewal: 5,
      expired: 6,
      paused: 0,
      churned: 0,
    });
  });

  it('rejects a handle instead of a phone with 400 (R-STU-02)', async () => {
    const res = await send({ method: 'POST', url: '/students', payload: { ...BODY, guardian: { ...BODY.guardian, phone_e164: '@ahmed' } } });
    expect(res.statusCode).toBe(400);
    expect(res.json().issues).toEqual([
      { path: 'guardian.phone_e164', message: 'not_a_number', code: 'custom' },
    ]);
  });

  it('same phone in another format + similar name → 409 with candidates', async () => {
    const SUHAILA = { id: 's1', code: 'AB-0183', name: 'سهيلة', status: 'trial' };
    results['guardians'] = [{ data: G }, { data: { ...G, students: [SUHAILA] } }];
    const res = await send({ method: 'POST', url: '/students', payload: BODY });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ message: 'duplicate_student', candidates: [SUHAILA] });
    expect(fake.argsOf('guardians', 'eq')).toEqual(['phone_e164', '+966501234567']);
  });

  it('force: true creates (201)', async () => {
    results['guardians'] = [{ data: G }];
    results['students'] = [{ data: { id: 's2', name: 'سهيله' } }];
    const res = await send({ method: 'POST', url: '/students', payload: { ...BODY, force: true } });
    expect(res.statusCode).toBe(201);
  });

  it('PATCH with a stale expected_status → 409 status_changed (R-STU-05)', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    results['students'] = [{ data: { id, status: 'pending_renewal' } }, { data: null }];
    const res = await send({ method: 'PATCH', url: `/students/${id}`, payload: { status: 'paused', expected_status: 'active' } });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'status_changed', message: 'status_changed' });
    const bad = await send({ method: 'PATCH', url: `/students/${id}`, payload: { expected_status: 'gone' } });
    expect(bad.statusCode).toBe(400);
  });

  it('merge validates the ids and returns the merge id', async () => {
    const bad = await send({ method: 'POST', url: '/students/not-a-uuid/merge', payload: {} });
    expect(bad.statusCode).toBe(400);
    results['rpc:merge_students'] = [{ data: 'm1' }];
    for (const t of ['students', 'schedule_rule_students', 'lesson_students']) results[t] = [{ data: [] }];
    const kept = '11111111-1111-4111-8111-111111111111';
    const merged = '22222222-2222-4222-8222-222222222222';
    const res = await send({ method: 'POST', url: `/students/${kept}/merge`, payload: { merged_id: merged } });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ merge_id: 'm1' });
  });
});
