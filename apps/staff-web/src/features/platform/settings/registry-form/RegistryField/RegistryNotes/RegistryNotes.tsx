import { RowNotes } from '@/features/platform/settings/registry-form/RowNotes';
import type { RegistryNotesProps } from './RegistryNotes.types';
import { useRegistryNotes } from './use-registry-notes';

export function RegistryNotes(props: RegistryNotesProps) {
  const meta = useRegistryNotes(props);
  return <RowNotes dirty={props.state.dirty(props.settingKey)} meta={meta} />;
}
