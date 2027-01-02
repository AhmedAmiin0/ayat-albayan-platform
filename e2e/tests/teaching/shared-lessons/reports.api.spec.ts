import { expect, test } from '@playwright/test';
import { apiAs } from '../../../support/teaching/lesson-flow';
import { outcomeOf, sendReport } from '../../../support/teaching/seat-lessons';
import { runningFamilies } from '../../../support/teaching/shared-lessons';

// The reports of two families on one lesson of a package, against the real api and database.

const TAG = String(Date.now()).slice(-6);
const AWAY = { attendance: 'absent', chargeable: true };
const UNTOLD = { attendance: null, chargeable: true };

test.describe('a lesson of two families on a package', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test('the first child away: the other is untouched; then it came: held and paid', async ({
    request,
  }) => {
    const shared = await runningFamilies(`a${TAG}`);
    const { lesson, first, second } = shared;
    await sendReport(request, shared, { child: first, attendance: 'absent' });
    expect(await outcomeOf(lesson)).toEqual({
      status: 'scheduled',
      children: { [first]: AWAY, [second]: UNTOLD },
      pays: null,
    });
    await sendReport(request, shared, { child: second, attendance: 'on_time' });
    expect(await outcomeOf(lesson)).toEqual({
      status: 'completed',
      children: { [first]: AWAY, [second]: { attendance: 'on_time', chargeable: true } },
      pays: '70.00',
    });
  });

  test('«held» for the lesson after the first report: only the other child takes it', async ({
    request,
  }) => {
    const shared = await runningFamilies(`b${TAG}`);
    const { lesson, first, second, token } = shared;
    await sendReport(request, shared, { child: first, attendance: 'absent' });
    const call = apiAs(request, token);
    const pressed = await call('post', `/lessons/${lesson}/status`, { event: 'complete' });
    expect(pressed.ok(), await pressed.text()).toBe(true);
    expect(await outcomeOf(lesson)).toMatchObject({
      status: 'completed',
      children: { [first]: AWAY, [second]: { attendance: 'on_time' } },
    });
  });

  test('no answer names a guardian', async ({ request }) => {
    const shared = await runningFamilies(`c${TAG}`);
    const form = await apiAs(request, shared.token)('get', `/lessons/${shared.lesson}/report-form`);
    expect(form.ok()).toBe(true);
    expect(await form.text()).not.toContain('guardian_id');
  });
});
