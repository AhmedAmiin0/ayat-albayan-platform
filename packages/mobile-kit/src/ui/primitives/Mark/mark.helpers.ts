/// <reference types="../../../../assets/images.d.ts" />
import { t } from '../../../lib/i18n/i18n';
import markLarge from '../../../../assets/brand/mark.png';
import markSmall from '../../../../assets/brand/mark-small.png';

// Logo mark (docs/07 §11): the academy's own emblem, the open Mushaf on its green rahle inside the
// gold eight-point star, exported transparent by docs/design/brand/tools/build.mjs. It keeps its
// own ivory, so it reads in both themes. 32pt or less shows the Mushaf crop (the star is illegible
// there).
const SMALL_MARK_MAX = 32;

const LABELLED = {
  accessible: true,
  accessibilityRole: 'image',
  accessibilityLabel: t.app.brand,
} as const;
const DECORATIVE = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;

export const markImage = (size: number) => {
  const small = size <= SMALL_MARK_MAX;
  return {
    source: small ? markSmall : markLarge,
    testID: small ? 'mark-small' : 'mark-large',
  };
};

export const markA11y = (labelled: boolean) => (labelled ? LABELLED : DECORATIVE);
