import { describe, expect, it } from 'vitest';
import { aRenewalLink, aWorld, NOT_SENT, QUEUED } from './job.fakes';
import { aPackage, aRow, NOW, someFacts } from './renewal.builder';

const SENT = [aRow({ state: 'link_sent', link_id: 'l1' })];
const own = (over = {}) => aPackage({ id: 'own', paid: 0, ...over });
const next = aPackage({ id: 'next' });
const paused = someFacts({ paused: true });
const attached = aRenewalLink({ subscription_id: 'own' });

/** What one run does with a row whose link is out, after the note. */
async function closing(over: Parameters<typeof aWorld>[0], found: object) {
  const { job, did } = aWorld({ rows: SENT, ...over, cases: { finished: found } });
  await job.runOnce(NOW);
  return { did: did.slice(1) };
}

describe('closing a row: the link ends first', () => {
  it('ends the link, withdraws what is queued, tells, and closes, in that order', async () => {
    const sent = { ...NOT_SENT, link: QUEUED };
    const { did } = await closing({}, { facts: paused, link: aRenewalLink(), sent });
    const steps = [
      'end link l1 sales-1',
      'withdraw finished',
      'tell paused',
      'close finished paused',
    ];
    expect(did).toEqual(steps);
  });

  it('a paid link is left as it is', async () => {
    const facts = someFacts({ own: own({ paid: 120 }) });
    const { did } = await closing({}, { facts, link: aRenewalLink({ status: 'paid' }) });
    expect(did).toEqual(['close finished paid']);
  });

  it('paid by bank transfer: the open link is ended, so it is never paid twice', async () => {
    const facts = someFacts({ own: own({ paid: 120 }) });
    const { did } = await closing({}, { facts, link: attached });
    expect(did).toEqual(['end link l1 sales-1', 'close finished paid']);
  });

  it('busy: nothing is changed, the row stays for the next run', async () => {
    const { did } = await closing({ end: 'busy' }, { facts: paused, link: aRenewalLink() });
    expect(did).toEqual(['end link l1 sales-1']);
  });

  it('its unpaid package still stands: the assistant hears of that instead', async () => {
    const facts = someFacts({ paused: true, own: own() });
    const { did } = await closing({ end: 'package_stays' }, { facts, link: attached });
    expect(did).toEqual(['end link l1 sales-1', 'tell unpaid_package', 'close finished paused']);
  });

  it('a silent end is told too when its package stays', async () => {
    const facts = someFacts({ after: [next], own: own() });
    const { did } = await closing({ end: 'package_stays' }, { facts, link: attached });
    expect(did).toEqual(['end link l1 sales-1', 'tell unpaid_package', 'close finished renewed']);
  });

  it('its unpaid package was cancelled with it: the tasks of the finished one stand again', async () => {
    const facts = someFacts({ paused: true, own: own() });
    const { did } = await closing({}, { facts, link: attached });
    const steps = [
      'end link l1 sales-1',
      'tell paused',
      'reopen finished',
      'close finished paused',
    ];
    expect(did).toEqual(steps);
  });

  it('not when a later package took over', async () => {
    const facts = someFacts({ after: [next], own: own() });
    const { did } = await closing({}, { facts, link: attached });
    expect(did).toEqual(['end link l1 sales-1', 'close finished renewed']);
  });

  it('not when a part of it was paid', async () => {
    const facts = someFacts({ own: own({ paid: 50 }) });
    const { did } = await closing({}, { facts, link: attached });
    expect(did).toEqual(['end link l1 sales-1', 'tell part_paid', 'close finished part_paid']);
  });

  it('a link someone cancelled by hand closes in one run, its package gone before', async () => {
    const facts = someFacts({ own: own({ status: 'cancelled' }) });
    const link = aRenewalLink({ status: 'cancelled', subscription_id: 'own' });
    const { did } = await closing({}, { facts, link });
    expect(did).toEqual([
      'end link l1 sales-1',
      'reopen finished',
      'close finished link_cancelled',
    ]);
  });

  it('a waiting row has no link to end', async () => {
    const { did } = await closing({ rows: [aRow()] }, { facts: paused });
    expect(did).toEqual(['tell paused', 'close finished paused']);
  });

  it('a waiting row whose run stopped after the link was made ends that link', async () => {
    const { did } = await closing({ rows: [aRow()] }, { facts: paused, link: aRenewalLink() });
    expect(did).toEqual(['end link l1 sales-1', 'tell paused', 'close finished paused']);
  });
});

describe('the gap at «pay now»: a package that is not attached yet', () => {
  const facts = someFacts({ paused: true, own: own() });

  it('is attached, and nothing else is done with the row in that run', async () => {
    const { did } = await closing({}, { facts, link: aRenewalLink() });
    expect(did).toEqual(['attach l1 own']);
  });

  it.each([
    ['on a link that is not open', aRenewalLink({ status: 'cancelled' }), own()],
    ['when it is cancelled', aRenewalLink(), own({ status: 'cancelled' })],
  ])('not %s', async (_name, link, made) => {
    const { did } = await closing({}, { facts: { ...facts, own: made }, link });
    expect(did[0]).toBe('end link l1 sales-1');
  });
});
