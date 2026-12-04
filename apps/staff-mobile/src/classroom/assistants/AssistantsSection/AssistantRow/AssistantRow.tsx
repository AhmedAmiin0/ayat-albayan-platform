import { t, Button, ListRow } from '@ab/mobile-kit';
import type { AssistantRowProps } from '@/classroom/assistants/AssistantsSection/AssistantsSection.types';

const A = t.classroom.assistants;

export function AssistantRow({ assistant: a, onRemove, busy }: AssistantRowProps) {
  const trailing = onRemove ? (
    <Button
      variant="danger"
      label={A.remove}
      accessibilityLabel={`${A.remove} ${a.full_name}`}
      disabled={busy}
      onPress={() => onRemove(a.profile_id)}
    />
  ) : undefined;
  return <ListRow title={a.full_name} trailing={trailing} />;
}
