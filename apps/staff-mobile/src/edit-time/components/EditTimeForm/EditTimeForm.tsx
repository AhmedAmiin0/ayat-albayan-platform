import { View } from 'react-native';
import { ConflictNotice } from '@/booking';
import { t, ErrorLine } from '@ab/mobile-kit';
import { EditTimeDone } from '@/edit-time/components/EditTimeDone';
import { EditTimeHeader } from '@/edit-time/components/EditTimeHeader';
import { EditTimeEditor } from './EditTimeEditor';
import type { EditTimeFormProps } from './EditTimeForm.types';
import { useEditTimeForm } from './use-edit-time-form';

/** Edit time (R-SCH-11): an API clash replaces the form; booking over a clash stays on the web. */
export function EditTimeForm({ lesson, onClose }: EditTimeFormProps) {
  const { edit, mode, tz, failure, editor } = useEditTimeForm(lesson);
  if (edit.data) return <EditTimeDone done={edit.data} tz={tz} onClose={onClose} />;
  if (mode === null) return <ErrorLine message={t.editTime.error.time_edit_not_allowed} />;
  const clash = failure?.kind === 'conflict' ? failure : null;
  return (
    <View style={{ gap: 16 }}>
      <EditTimeHeader lesson={lesson} mode={mode} tz={tz} />
      {clash ? (
        <ConflictNotice lines={clash.lines} onChangeSlot={() => editor.change({ picked: null })} />
      ) : (
        <EditTimeEditor {...editor} mode={mode} tz={tz} failure={failure} />
      )}
    </View>
  );
}
