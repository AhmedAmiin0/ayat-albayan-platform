import { View } from 'react-native';
import type { CrmWriteProps } from './CrmWrite.types';
import { NoteComposer } from './NoteComposer';
import { useCrmWrite } from './use-crm-write';

/** Reply or internal note under the chat; nothing in a preview (read only). */
export function CrmWrite({ thread, children }: CrmWriteProps) {
  const write = useCrmWrite({ thread });
  if (write.readOnly) return null;
  return (
    <>
      {/* Hidden, not unmounted: a half-written note and its mentions wait for the tab. */}
      {write.tabs ? (
        <View style={write.noting ? undefined : { display: 'none' }}>
          <NoteComposer id={write.id} tabs={write.tabs} />
        </View>
      ) : null}
      {write.noting ? null : children(write.tabs)}
    </>
  );
}
