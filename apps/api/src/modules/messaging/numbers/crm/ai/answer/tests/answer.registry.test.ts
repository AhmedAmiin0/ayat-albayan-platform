import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import type { SettingsService } from '@/common/settings/settings.service';
import { FakeAnswerAdapter } from '@/modules/messaging/numbers/crm/ai/answer/answer.fake.adapter';
import { AnswerRegistry } from '@/modules/messaging/numbers/crm/ai/answer/answer.registry';
import { AnswersSettings } from '@/modules/messaging/numbers/crm/ai/settings/answers.settings';

const store = { all: async () => SETTING_DEFAULTS } as unknown as SettingsService;
const settings = new AnswersSettings(store);

describe('AnswerRegistry', () => {
  it('picks the adapter the provider setting names', async () => {
    const fake = new FakeAnswerAdapter();
    expect(await new AnswerRegistry({ claude: fake }, settings).port()).toBe(fake);
  });
});

describe('FakeAnswerAdapter', () => {
  it('answers from the first offered text and remembers what it was asked', async () => {
    const fake = new FakeAnswerAdapter();
    const knowledge = [{ id: 'k1', title: 't', body: 'نعم' }];
    const signal = new AbortController().signal;
    const input = { instructions: 'i', knowledge, turns: [], maxTokens: 10, signal };
    expect(await fake.ask(input)).toMatchObject({ kind: 'answered', sourceIds: ['k1'] });
    expect(fake.calls).toEqual([input]);
  });
});
