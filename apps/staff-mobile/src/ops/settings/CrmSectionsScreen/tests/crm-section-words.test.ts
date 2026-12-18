import { ApiError } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import {
  crmErrorText,
  crmStateWord,
  crmSummary,
} from '@/ops/settings/CrmSectionsScreen/crm-section-words';
import { aCrmSectionsView } from './crm-sections.testing';

const W = t.crmSections;

test('the summary: none on, then n of the total', () => {
  expect(crmSummary(aCrmSectionsView())).toBe(W.summaryNone);
  expect(crmSummary(aCrmSectionsView(['inbox', 'ai']))).toBe(
    W.summarySome.replace('{count}', '2').replace('{total}', '10'),
  );
});

test('the state word: locked wins, then on, then off', () => {
  expect(crmStateWord({ section: 'instagram', on: true, locked: true })).toBe(W.states.locked);
  expect(crmStateWord({ section: 'inbox', on: true, locked: false })).toBe(W.states.on);
  expect(crmStateWord({ section: 'inbox', on: false, locked: false })).toBe(W.states.off);
});

test('a known refusal in its words, anything else the generic one', () => {
  const refused = new ApiError(409, { code: 'crm_channel_not_connected' });
  expect(crmErrorText(refused)).toBe(W.errors.crm_channel_not_connected);
  expect(crmErrorText(new Error('network'))).toBe(W.saveError);
});
