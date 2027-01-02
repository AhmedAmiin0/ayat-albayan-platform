import { localizedName, type Locale } from '@ab/core';
import type { PaperKindNames } from './paper-kinds.schemas';

export const paperKindName = ({ name_ar, name_en }: PaperKindNames, locale: Locale): string =>
  localizedName({ ar: name_ar, en: name_en }, locale);
