import { normalizeArabic } from '@ab/core';
import { z } from 'zod';
import {
  crmImportTargetKindSchema,
  type CrmImportTarget,
  type CrmImportTargetKind,
} from '../contracts';
import type { CrmFieldLike } from './import-rows.types';

const guessedSchema = crmImportTargetKindSchema.exclude(['ignore', 'field']);
type Guessed = z.infer<typeof guessedSchema>;

/** A header matches when it starts or ends with one of these, folded like the header. */
const SYNONYMS = z
  .record(guessedSchema, z.array(z.string()).readonly())
  .readonly()
  .decode({
    name: ['name', 'الاسم', 'اسم'],
    phone: ['phone', 'mobile', 'whatsapp', 'number', 'رقم', 'جوال', 'موبايل', 'هاتف', 'واتساب'],
    instagram: ['instagram', 'insta', 'انستغرام', 'انستقرام', 'انستجرام', 'انستا'],
    messenger: ['facebook', 'messenger', 'fb', 'فيسبوك', 'فيس بوك', 'ماسنجر', 'مسنجر'],
    tags: ['tags', 'tag', 'labels', 'label', 'الوسوم', 'وسوم', 'وسم', 'تصنيف'],
    note: ['notes', 'note', 'comments', 'ملاحظات', 'ملاحظة'],
  });

/** A handle channel named in a header («Instagram number») says more than «number». */
const PRIORITY = [
  'instagram',
  'messenger',
  'phone',
  'tags',
  'note',
  'name',
] as const satisfies readonly Guessed[];

const fold = (text: string): string => normalizeArabic(text).replace(/[\s_\-.:/#]+/g, '');

const FOLDED = PRIORITY.map((kind) => [kind, SYNONYMS[kind].map(fold)] as const);

const names = (header: string, synonyms: readonly string[]): boolean =>
  synonyms.some((s) => header.startsWith(s) || header.endsWith(s));

/** The wizard's first mapping: a custom field by its name, else a built-in once, else ignore. */
export function guessTargets(
  header: readonly string[],
  fields: readonly Pick<CrmFieldLike, 'id' | 'name'>[],
): CrmImportTarget[] {
  const used = new Set<CrmImportTargetKind>();
  return header.map((cell): CrmImportTarget => {
    const folded = fold(cell);
    const field = fields.find((f) => fold(f.name) === folded);
    if (field !== undefined) return { kind: 'field', field_id: field.id };
    const hit = FOLDED.find(([kind, synonyms]) => !used.has(kind) && names(folded, synonyms));
    const kind = hit?.[0] ?? 'ignore';
    used.add(kind);
    return { kind };
  });
}
