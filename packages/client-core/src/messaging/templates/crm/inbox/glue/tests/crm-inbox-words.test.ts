import { ApiError } from '../../../../../../core/http';
import { describe, expect, it } from 'vitest';
import { crmAssignedText, crmTabWords, crmWriteErrorText } from '../crm-inbox-words';

const WORDS = {
  tabs: { all: 'الكل', unassigned: 'غير مسندة', mine: 'محادثاتي', students: 'محادثات طلابي' },
  actions: { assignedTo: 'مسندة إلى: {name}', assignedToMe: 'مسندة إليكِ' },
  screen: {
    claimTaken: 'استلم {name} المحادثة قبلك',
    claimTakenSomeone: 'استلم زميل المحادثة قبلك',
    statusRefused: 'لا يمكن',
    writeFailed: 'تعذّر',
  },
};
const HIND = { id: 'h', name: 'هند' };

describe('the crm inbox words', () => {
  it("names today's list as «all», and every tab", () => {
    expect(crmTabWords(WORDS.tabs)).toEqual({
      today: 'الكل',
      all: 'الكل',
      unassigned: 'غير مسندة',
      mine: 'محادثاتي',
      students: 'محادثات طلابي',
    });
  });

  it('the owner: me, a colleague by name, or nobody', () => {
    expect(crmAssignedText(WORDS, HIND, 'me')).toBe('مسندة إلى: هند');
    expect(crmAssignedText(WORDS, { id: 'me', name: 'أنا' }, 'me')).toBe('مسندة إليكِ');
    expect(crmAssignedText(WORDS, null, 'me')).toBe('غير مسندة');
  });

  it('a refused write: the claim winner, the status refusal, anything else', () => {
    const taken = new ApiError(409, { code: 'conversation_already_assigned' });
    expect(crmWriteErrorText(WORDS, taken, HIND)).toBe('استلم هند المحادثة قبلك');
    expect(crmWriteErrorText(WORDS, taken, null)).toBe('استلم زميل المحادثة قبلك');
    const refused = new ApiError(409, { code: 'status_change_refused' });
    expect(crmWriteErrorText(WORDS, refused, null)).toBe('لا يمكن');
    expect(crmWriteErrorText(WORDS, new Error('down'), null)).toBe('تعذّر');
  });
});
