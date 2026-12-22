import { View } from 'react-native';
import { AppText, Button, Note, space, t, type, useTheme } from '@ab/mobile-kit';
import { PickSheet } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import type { BulkBarProps } from './BulkBar.types';
import { SkippedSheet } from './SkippedSheet';
import { useBulkBar } from './use-bulk-bar';

/** The picked count with its clear, the actions the viewer holds keys for, then the result. */
export function BulkBar(props: BulkBarProps) {
  const { color } = useTheme();
  const bar = useBulkBar(props);
  return (
    <View testID="contacts-bulk" style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}>
        <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>{bar.countText}</AppText>
        <Button label={bar.shownLabel} onPress={props.onToggleShown} variant="ghost" />
        <Button label={t.crm.contacts.phone.bulk.clear} onPress={props.onClear} variant="ghost" />
        <Button label={t.common.cancel} onPress={props.onCancel} variant="ghost" />
      </View>
      {bar.capText ? <Note>{bar.capText}</Note> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
        {bar.actions.map((a) => (
          <Button
            key={a.kind}
            label={a.label}
            onPress={() => bar.show(a.kind)}
            variant="secondary"
          />
        ))}
      </View>
      {bar.result.head === null ? null : (
        <View
          style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}
        >
          <Note>{bar.result.head}</Note>
          {bar.result.open === null ? null : (
            <Button label={bar.result.open} onPress={bar.openSkipped} variant="ghost" />
          )}
        </View>
      )}
      <SkippedSheet open={bar.skippedOpen} lines={bar.result.skipped} onClose={bar.closeSkipped} />
      <PickSheet
        key={bar.open ?? 'closed'}
        open={bar.open !== null}
        title={bar.sheet.title}
        testID="contacts-bulk-sheet"
        choices={bar.sheet.choices}
        read={bar.sheet.read}
        confirm={t.crm.contacts.phone.bulk.apply}
        notes={bar.sheet.notes}
        error={bar.error}
        busy={bar.busy}
        onConfirm={bar.confirm}
        onClose={bar.close}
      />
    </View>
  );
}
