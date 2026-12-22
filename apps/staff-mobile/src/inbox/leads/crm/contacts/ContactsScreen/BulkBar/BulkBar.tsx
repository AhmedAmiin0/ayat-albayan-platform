import { View } from 'react-native';
import { AppText, Button, ErrorLine, Note, space, t, type, useTheme } from '@ab/mobile-kit';
import { PickSheet } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import type { BulkBarProps } from './BulkBar.types';
import { useBulkBar } from './use-bulk-bar';

/** The picked count and the actions the viewer holds keys for; then the done and skipped. */
export function BulkBar(props: BulkBarProps) {
  const { color } = useTheme();
  const bar = useBulkBar(props);
  return (
    <View testID="contacts-bulk" style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}>
        <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {t.crm.contacts.phone.bulk.picked.replace('{n}', String(bar.count))}
        </AppText>
        {bar.actions.map((a) => (
          <Button
            key={a.kind}
            label={a.label}
            onPress={() => bar.show(a.kind)}
            variant="secondary"
          />
        ))}
        <Button label={t.common.cancel} onPress={props.onCancel} variant="ghost" />
      </View>
      {bar.lines.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
      {bar.error ? <ErrorLine message={bar.error} /> : null}
      <PickSheet
        key={bar.open ?? 'closed'}
        open={bar.open !== null}
        title={bar.title}
        testID="contacts-bulk-sheet"
        choices={bar.open === null ? [] : bar.choices[bar.open]}
        confirm={t.crm.contacts.phone.bulk.apply}
        note={bar.open === 'merge' ? t.crm.contacts.phone.bulk.mergeNote : undefined}
        busy={bar.busy}
        onConfirm={bar.confirm}
        onClose={bar.close}
      />
    </View>
  );
}
