import { type CrmAnswerHandOverReason, searchFold } from '@ab/shared';
import type { AnswerTurn } from '@/modules/messaging/numbers/crm/ai/answer';
import { questionOf } from '@/modules/messaging/numbers/crm/ai/draft/outgoing';

type OwnReason = Exclude<
  CrmAnswerHandOverReason,
  'no_knowledge' | 'provider_declined' | 'unchecked_claim'
>;

/**
 * Folded words (searchFold: ة→ه, ى→ي, hamza forms → ا) that make a person the better writer.
 * Matched inside words, so a clitic (والدفع, بالإلغاء) still counts; a false hit only hands over.
 */
const WORDS: readonly (readonly [OwnReason, readonly string[]])[] = [
  [
    'asks_for_person',
    [
      'موظف',
      'شخص حقيقي',
      'انسان',
      'مسوول',
      'المدير',
      'اتكلم مع',
      'اتحدث مع',
      'اتصلوا بي',
      'real person',
      'human',
      'agent',
      'representative',
    ],
  ],
  [
    'payment',
    [
      'ادفع',
      'الدفع',
      'دفعت',
      'تحويل',
      'حواله',
      'فاتوره',
      'بطاقه',
      'حساب بنكي',
      'pay',
      'invoice',
      'transfer',
    ],
  ],
  [
    'cancel',
    ['الغاء', 'الغي', 'استرجاع', 'استرداد', 'ارجاع المبلغ', 'cancel', 'refund', 'unsubscribe'],
  ],
  ['complaint', ['شكوي', 'اشتكي', 'غير راض', 'زعلان', 'سيي', 'complain', 'disappointed']],
  [
    'child_welfare',
    [
      'مريض',
      'مرض',
      'صحه',
      'مستشفي',
      'دواء',
      'تنمر',
      'يضرب',
      'سلوك',
      'sick',
      'health',
      'hospital',
      'medicine',
      'bully',
      'behavio',
    ],
  ],
];

/** Decided in our code before any call: the client's words since the academy last wrote. */
export function handOverReason(turns: readonly AnswerTurn[]): OwnReason | null {
  const words = searchFold(questionOf(turns));
  if (words === '') return null;
  return WORDS.find(([, list]) => list.some((w) => words.includes(w)))?.[0] ?? null;
}
