import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aRenewalLink, aWorld, NOT_SENT, QUEUED } from './job.fakes';
import { aRow, NOW } from './renewal.builder';

const LINK_ROW = aRow({ state: 'link_sent', link_id: 'l1' });
const warned = vi.fn();

beforeEach(() => void vi.spyOn(Logger.prototype, 'warn').mockImplementation(warned));
afterEach(() => {
  vi.restoreAllMocks();
  warned.mockReset();
});

describe('a run over many rows', () => {
  it('one row’s error does not stop the others', async () => {
    const rows = [aRow({ subscription_id: 'broken' }), aRow()];
    const made = aWorld({ rows });
    made.sender.link.mockRejectedValueOnce(new Error('boom'));
    await made.job.runOnce(NOW);
    expect(made.sender.link).toHaveBeenCalledTimes(2);
    expect(warned).toHaveBeenCalledWith(expect.stringMatching(/broken.*boom/));
  });

  it('a row that cannot be read is left alone', async () => {
    const made = aWorld();
    made.cases.of.mockResolvedValue(new Map());
    await made.job.runOnce(NOW);
    expect(made.did).toEqual(['note true']);
  });

  it('a second run at once sends nothing twice', async () => {
    const made = aWorld();
    made.sender.link.mockImplementationOnce(() => {
      made.world.rows = [LINK_ROW];
      const sent = { ...NOT_SENT, link: QUEUED };
      made.world.cases = { finished: { link: aRenewalLink(), sent } };
      return Promise.resolve('queued');
    });
    await made.job.runOnce(NOW);
    await made.job.runOnce(NOW);
    expect(made.sender.link).toHaveBeenCalledTimes(1);
    expect(made.did).toEqual(['note true']);
  });
});
