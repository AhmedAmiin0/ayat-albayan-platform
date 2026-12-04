import { useState } from 'react';
import type { TemplatePickerInput } from './Composer.types';

export function useTemplatePicker(input: TemplatePickerInput) {
  const [picking, setPicking] = useState(false);
  // A new chat opens on its allowed templates, until closed or one is sent.
  const [dismissed, setDismissed] = useState(false);
  const close = () => {
    setPicking(false);
    setDismissed(true);
  };
  return {
    pick: () => setPicking(true),
    props: {
      visible: picking || (input.fresh && !dismissed),
      lessons: input.lessons,
      contactName: input.contactName,
      teacher: input.teacher,
      onClose: close,
      onSend: (out: Parameters<TemplatePickerInput['sendTemplate']>[0]) => {
        close();
        input.sendTemplate(out);
      },
    },
  };
}
