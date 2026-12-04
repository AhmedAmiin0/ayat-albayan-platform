import { View } from 'react-native';
import { ErrorLine } from '@ab/mobile-kit';
import { ClosedRow } from '@/inbox/threads-list/ClosedRow';
import { QuoteSheet } from '@/inbox/composer/quote/QuoteSheet';
import { GateNote } from '@/inbox/thread/components/GateNote';
import { SavedReplyPicker } from '@/inbox/saved-replies/components/SavedReplyPicker';
import { TemplatePicker } from '@/inbox/composer/TemplatePicker';
import { ReopenSlot } from '@/inbox/composer/reopen';
import type { ComposerProps } from './Composer.types';
import { OpenPanel } from './OpenPanel';
import { useComposer } from './use-composer';

/** Within 24 h of the last message anything goes; after it only a template, unless Kapso. */
export function Composer(props: ComposerProps) {
  const c = useComposer(props);
  return (
    <View style={{ gap: 4, paddingBottom: 8 }}>
      {c.lines.map((line) => (
        <ErrorLine key={line} message={line} />
      ))}
      <GateNote />
      <ReopenSlot {...c.reopen} />
      {c.may ? <OpenPanel {...c.panel} /> : <ClosedRow {...c.closed} />}
      {c.sheet ? <SavedReplyPicker {...c.sheet} /> : null}
      {c.quote ? <QuoteSheet {...c.quote} /> : null}
      <TemplatePicker {...c.picker} />
    </View>
  );
}
