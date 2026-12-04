import { t, Button, ListRow } from '@ab/mobile-kit';
import type { AssistantRowProps } from '@/classroom/assistants/AssistantsSection/AssistantsSection.types';

export function AssistantRow({ assistant: a, onRemove, busy }: AssistantRowProps) {
  return (
    <ListRow
      title={a.full_name}
      trailing={
        onRemove ? (
          <Button
            variant="danger"
            label={t.classroom.assistants.remove}
            accessibilityLabel={`${t.classroom.assistants.remove} ${a.full_name}`}
            disabled={busy}
            onPress={() => onRemove(a.profile_id)}
          />
        ) : undefined
      }
    />
  );
}
