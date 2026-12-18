import { apiErrorCode } from '@ab/client-core';
import { crmSectionErrorSchema, crmSectionsOn, type CrmSectionsView } from '@ab/shared';
import { t } from '@ab/web-kit';

const C = t.crmSections;

/** The banner's first words: none on yet, or how many of all. */
export function sectionsSummary(view: CrmSectionsView): string {
  const { on, total } = crmSectionsOn(view);
  if (on === 0) return C.summaryNone;
  return C.summarySome.replace('{count}', String(on)).replace('{total}', String(total));
}

/** A refused save in words: the 409 reason by name, anything else the generic sentence. */
export function sectionErrorText(error: unknown): string {
  const code = crmSectionErrorSchema.safeParse(apiErrorCode(error)).data;
  return code ? C.errors[code] : C.saveError;
}
