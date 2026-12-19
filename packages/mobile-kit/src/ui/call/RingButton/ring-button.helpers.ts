import { t } from '../../../lib/i18n/i18n';
import type { RingButtonProps, RingButtonWords } from './RingButton.types';

/** The button's words come straight from the face; the outcome line names whom it rang. */
export function ringButtonWords({ view, name }: RingButtonProps): RingButtonWords {
  const words = t.lessonCall.button;
  const label = words[view.label];
  return {
    label,
    spoken: [label, name].join(t.common.listSeparator),
    status: view.status ? words[view.status].replace('{name}', name) : null,
  };
}
