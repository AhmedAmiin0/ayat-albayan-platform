import type { GenderRuleView } from '@ab/settings';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootWith, ROLE_ADMIN, ROLE_USERS } from '@/common/auth/auth.fakes';
import { featureRoot } from '@/common/infra/test-root';
import { GenderRuleModule } from '@/modules/teaching/scheduling/gender-rule';
import { GenderRuleService } from '@/modules/teaching/scheduling/gender-rule/gender-rule.service';

const URL = '/settings/gender-rule';
const VIEW: GenderRuleView = {
  ...{ on: true, changed: null, may_change: true, second: null, girls_with_man: 3 },
};

describe('GET and PUT /settings/gender-rule through the real guards (R-OPEN)', () => {
  let app: NestFastifyApplication;
  let rule: GenderRuleService;

  beforeAll(async () => {
    const root = Test.createTestingModule({ imports: [featureRoot(GenderRuleModule)] });
    app = await bootWith(root, ROLE_USERS);
    rule = app.get(GenderRuleService);
  });
  afterAll(() => app.close());
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(rule, 'view').mockResolvedValue(VIEW);
    vi.spyOn(rule, 'save').mockResolvedValue(VIEW);
  });

  const call = (method: 'GET' | 'PUT', token: string | null, payload?: object) =>
    app.inject({
      ...{ method, url: URL, payload },
      headers: token ? { authorization: `Bearer ${token}` } : {},
    });

  it('the office reads the page and saves as the person who is signed in', async () => {
    expect((await call('GET', 'admin')).json()).toEqual(VIEW);
    const saved = await call('PUT', 'admin', { on: false, seen: true, confirmed: true });
    expect([saved.statusCode, saved.json()]).toEqual([200, VIEW]);
    const sent = { on: false, seen: true, confirmed: true };
    expect(rule.save).toHaveBeenCalledWith(sent, ROLE_ADMIN);
  });

  it.each([
    [null, 401],
    ['teacher', 403],
    ['sales', 403],
  ])('%s neither reads nor saves it: %i', async (token, status) => {
    expect((await call('GET', token)).statusCode).toBe(status);
    expect((await call('PUT', token, { on: false, seen: true })).statusCode).toBe(status);
    expect(rule.view).not.toHaveBeenCalled();
    expect(rule.save).not.toHaveBeenCalled();
  });

  it.each([{}, { on: 'no', seen: true }, { on: false }])('a bad body %o is 400', async (body) => {
    expect((await call('PUT', 'admin', body)).statusCode).toBe(400);
    expect(rule.save).not.toHaveBeenCalled();
  });
});
