import { describe, expect, it } from 'vitest';
import {
  assistantDetailSearchOf,
  assistantDetailTabSearch,
} from '@/features/people/assistants/AssistantDetailPage';

describe('assistant page ?tab= (UX-R2-18)', () => {
  it('reads a known tab and drops anything else to the default', () => {
    expect(assistantDetailTabSearch.parse({ tab: 'statements' })).toEqual({ tab: 'statements' });
    expect(assistantDetailTabSearch.parse({ tab: 'list' })).toEqual({ tab: undefined });
  });

  it('the terms tab is the default and leaves ?tab= out', () => {
    expect(assistantDetailSearchOf('terms')).toEqual({ tab: undefined });
    expect(assistantDetailSearchOf('commissions')).toEqual({ tab: 'commissions' });
  });
});
