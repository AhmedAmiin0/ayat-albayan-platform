import { AppText, Button, ButtonRow, InsetGroup, ListRow, type, useTheme } from '@ab/mobile-kit';
import { ContactChip } from '@/inbox/leads/crm/contacts/parts/ContactChip';
import type { ActionRowsProps } from './ActionRows.types';

/** Tags, fields, choices and saved views: a row each, with the buttons the viewer may use. */
export function ActionRows({ rows, testID }: ActionRowsProps) {
  const { color } = useTheme();
  return (
    <InsetGroup>
      {rows.map((row) => (
        <ListRow
          key={row.key}
          title={row.title}
          subtitle={row.subtitle}
          meta={row.meta}
          tags={
            row.detail === undefined ? undefined : (
              <AppText style={{ flexShrink: 1, fontSize: type.size.sm, color: color.ink2 }}>
                {row.detail}
              </AppText>
            )
          }
          leading={
            row.chip ? <ContactChip label={row.chip.label} tone={row.chip.tone} /> : undefined
          }
          trailing={
            row.actions.length === 0 ? undefined : (
              <ButtonRow testID={testID}>
                {row.actions.map((a) => (
                  <Button
                    key={a.key}
                    label={a.label}
                    accessibilityLabel={a.spoken}
                    onPress={a.onPress}
                    variant={a.variant}
                  />
                ))}
              </ButtonRow>
            )
          }
        />
      ))}
    </InsetGroup>
  );
}
