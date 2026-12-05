import type { TemplateParamsInput, TemplateView, ThreadLesson } from '@ab/shared';
import { useState } from 'react';
import { Modal } from 'react-native';
import { t, Button, Screen, ScreenHeader } from '@ab/mobile-kit';
import { TemplateForm } from './TemplateForm';
import { TemplateList, templateName } from './TemplateList';
import type { Outgoing } from '@/inbox/thread/hooks/use-thread';
import { reopenAllowed } from '@/inbox/composer/reopen/reopen-choices';
import { useApprovedTemplates } from '@/core/lib/query/use-approved-templates';

interface TemplatePickerProps {
  visible: boolean;
  /** The guardian's or teacher's next open lessons: a time is picked, never typed (rule 6). */
  lessons: readonly ThreadLesson[];
  /** The thread's display name, for contact_name (null on a new chat). */
  contactName?: string | null;
  /** A teacher's thread: only teacher templates, and only there. */
  teacher: boolean;
  onClose: () => void;
  onSend: (out: Outgoing) => void;
  /** Chat-line templates only, opened on the academy's. */
  reopen?: { preferred: string | undefined; values?: TemplateParamsInput | undefined };
}

export function TemplatePicker(props: TemplatePickerProps) {
  const templates = useApprovedTemplates(props.visible);
  const reopen = props.reopen;
  const choices = (rows: readonly TemplateView[] | undefined) =>
    reopenAllowed(rows, props.teacher, reopen?.preferred);
  // The reopen sheet opens on the preselected template's form (mounted when tapped).
  const [chosen, setChosen] = useState(() => (reopen ? choices(templates.data).initial : null));
  const close = () => {
    setChosen(null);
    props.onClose();
  };
  return (
    <Modal
      visible={props.visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={close}
    >
      <Screen sheet>
        <ScreenHeader
          title={chosen ? templateName(chosen) : t.inbox.composer.chooseTemplate}
          trailing={<Button variant="ghost" label={t.common.close} onPress={close} />}
        />
        {chosen ? (
          <TemplateForm
            template={chosen}
            lessons={props.lessons}
            contactName={props.contactName}
            initial={chosen.key === reopen?.preferred ? reopen.values : undefined}
            onBack={() => setChosen(null)}
            onSend={(out) => {
              setChosen(null);
              props.onSend(out);
            }}
          />
        ) : (
          <TemplateList
            templates={templates}
            teacher={props.teacher}
            onPick={setChosen}
            only={reopen ? (rows) => choices(rows).list : undefined}
          />
        )}
      </Screen>
    </Modal>
  );
}
