import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aRenewalLink, aWorld, NOT_SENT, QUEUED } from './job.fakes';
import { ago, aQuote, aRow, aText, NOW, someFacts, withLeft } from './renewal.builder';

const HELD = {
  ...NOT_SENT,
  link: { status: 'failed', error_code: '131049', error_text: null, expires_at: null },
} as const;
const LINK_ROW = aRow({ state: 'link_sent', link_id: 'l1' });
const warned = vi.fn();

beforeEach(() => void vi.spyOn(Logger.prototype, 'warn').mockImplementation(warned));
afterEach(() => {
  vi.restoreAllMocks();
  warned.mockReset();
});

async function runs(over: Parameters<typeof aWorld>[0], times = 1) {
  const made = aWorld(over);
  for (let i = 0; i < times; i += 1) await made.job.runOnce(NOW);
  return { ...made, did: made.did.slice(1) };
}

describe('the first message', () => {
  it('goes at the price of the finished package', async () => {
    const { did, sender, quotes } = await runs({});
    expect(did).toEqual(['send link']);
    expect(quotes.of).toHaveBeenCalledWith(someFacts().finished);
    expect(sender.link).toHaveBeenCalledWith(aRow(), someFacts(), aQuote());
  });

  it.each([
    ['another price', aQuote({ afterDiscount: 130 })],
    ['a refused quote', null],
  ])('%s: the assistant is told, and no link is made', async (_name, quote) => {
    expect((await runs({ quote })).did).toEqual(['tell price', 'close finished price']);
  });

  it('a link with other terms stands under its name: it ends, and the assistant is told', async () => {
    const cases = { finished: { link: aRenewalLink() } };
    const { did } = await runs({ sending: 'other_terms', cases });
    expect(did).toEqual(['send link', 'end link l1 sales-1', 'tell price', 'close finished price']);
  });

  it('the quote cannot be asked: the row waits, and after 48 h it is told', async () => {
    const quote = new Error('503');
    expect((await runs({ quote })).did).toEqual([]);
    expect(warned).toHaveBeenCalledWith(expect.stringContaining('503'));
    const rows = [aRow({ found_at: ago(48) })];
    const late = await runs({ quote, rows });
    expect(late.did).toEqual(['tell not_ready', 'close finished not_ready']);
  });

  it('a quote is asked only for a row that is about to be sent', async () => {
    const rows = [
      aRow({ found_at: ago(1) }),
      aRow({ subscription_id: 'left' }),
      { ...LINK_ROW, subscription_id: 'out' },
    ];
    const churned = { ...someFacts().student, status: 'churned' } as const;
    const cases = {
      left: { facts: someFacts({ student: churned }) },
      out: { link: aRenewalLink() },
    };
    const { quotes } = await runs({ rows, cases });
    expect(quotes.of).not.toHaveBeenCalled();
  });

  it.each([
    ['a template or the payments are not ready', ['link_template' as const]],
    ['that cannot be read', new Error('no templates')],
  ])('%s: nothing is queued, and after 48 h it is told', async (_name, problems) => {
    const { did, quotes } = await runs({ problems });
    expect(did).toEqual([]);
    expect(quotes.of).not.toHaveBeenCalled();
    const late = await runs({ problems, rows: [aRow({ found_at: ago(48) })] });
    expect(late.did).toEqual(['tell not_ready', 'close finished not_ready']);
  });

  it('the templates are read only while a row waits', async () => {
    const { templates } = await runs({
      rows: [LINK_ROW],
      cases: { finished: { link: aRenewalLink() } },
    });
    expect(templates.ready).not.toHaveBeenCalled();
  });
});

describe('the steps after it', () => {
  const out = (over: object) =>
    runs({ rows: [LINK_ROW], cases: { finished: { link: aRenewalLink(), sent: HELD, ...over } } });

  it('held back: the fallback', async () => {
    const { did, sender } = await out({});
    expect(did).toEqual(['send notice']);
    expect(sender.notice).toHaveBeenCalledWith(LINK_ROW, someFacts());
  });

  it('the family writes: the link goes there', async () => {
    const { did, sender } = await out({ answer: aText() });
    expect(did).toEqual(['send reply']);
    expect(sender.reply).toHaveBeenCalledWith(LINK_ROW, someFacts(), aText());
  });

  it('a voice note is told, and the row stays', async () => {
    expect((await out({ answer: { kind: 'voice' } })).did).toEqual(['tell sent_voice']);
  });

  it('the office sent the link by hand: back to waiting for the payment', async () => {
    const rows = [{ ...LINK_ROW, state: 'notice_sent' }];
    const sent = { ...HELD, link: { ...HELD.link, status: 'sent_manually' } } as const;
    const { did, rows: repo } = await runs({
      rows,
      cases: { finished: { link: aRenewalLink(), sent } },
    });
    expect(did).toEqual(['move']);
    const moved = { id: 'finished', from: 'notice_sent', to: 'link_sent' };
    expect(repo.move).toHaveBeenCalledWith(moved);
  });

  it.each([
    ['notice_sent', ['move']],
    ['link_sent', []],
  ])(
    'in %s, a person pasted its address in the chat: the link stays payable',
    async (state, did) => {
      const facts = someFacts({ staffWrote: true });
      const held = { link: aRenewalLink(), sent: HELD, isPassedOn: true, facts };
      const made = await runs({ rows: [{ ...LINK_ROW, state }], cases: { finished: held } });
      expect(made.did).toEqual(did);
      expect(made.links.close).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['still queued', QUEUED, ['end link l1 sales-1', 'withdraw finished', 'tell opted_out']],
    ['being sent', { ...QUEUED, error_code: 'sending' }, []],
  ])('the family asks to stop while the link’s message is %s', async (_name, message, did) => {
    const facts = someFacts({ optedOut: true });
    const made = await out({ facts, sent: { ...NOT_SENT, link: message } });
    expect(made.did.slice(0, 3)).toEqual(did);
  });

  it('a lesson came back before the first message: the row goes', async () => {
    const cases = { finished: { facts: someFacts({ finished: withLeft(1) }) } };
    expect((await runs({ cases })).did).toEqual(['forget finished']);
  });
});
