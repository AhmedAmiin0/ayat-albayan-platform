import { describe, expect, it } from 'vitest';
import {
  chatContentOf,
  firstNameOf,
} from '@/modules/messaging/numbers/crm/automations/job/chat-content';

describe('the message an automation step sends (campaigns plan rule 2)', () => {
  it('takes the first word of the name; a name with 7 digits or more is no name', () => {
    expect(firstNameOf('  سالم   العتيبي ')).toBe('سالم');
    expect(firstNameOf('+966 500 0012')).toBeNull();
    expect(firstNameOf('٠٥٠٠٠٠٠١٢٣')).toBeNull();
    expect(firstNameOf(null)).toBeNull();
  });

  it('fills a template with the first name, else its fallback, and fixed texts', () => {
    const message = {
      kind: 'template' as const,
      template_key: 'offer',
      params: {
        '1': { kind: 'first_name' as const, fallback: 'أخي الكريم' },
        '2': { kind: 'text' as const, value: 'دورة التجويد' },
      },
    };
    expect(chatContentOf(message, 'سالم العتيبي')).toEqual({
      kind: 'template',
      key: 'offer',
      params: { '1': 'سالم', '2': 'دورة التجويد' },
    });
    expect(chatContentOf(message, '0500000123')).toMatchObject({ params: { '1': 'أخي الكريم' } });
  });

  it('sends a text, or a text with buttons', () => {
    expect(chatContentOf({ kind: 'text', text: 'أهلًا' }, null)).toEqual({
      kind: 'text',
      body: 'أهلًا',
    });
    expect(chatContentOf({ kind: 'buttons', text: 'نعم؟', buttons: ['نعم'] }, null)).toEqual({
      kind: 'buttons',
      body: 'نعم؟',
      buttons: ['نعم'],
    });
  });
});
