import type { WindowBar } from '@ab/client-core';
import type { MessageStatus } from '@ab/catalog';
import { View } from 'react-native';
import { t, Button, AppText, shape, space, type, useTheme } from '@ab/mobile-kit';

type ClosedBar = Exclude<WindowBar, 'open'>;

interface ReopenBarProps {
  bar: ClosedBar;
  /** The live reopen template's tick («sent»). */
  tick: MessageStatus | null;
  /** Staff may still type (a Kapso chat line): the text is held until the reply. */
  held: boolean;
  canReopen: boolean;
  onReopen: () => void;
  /** Shown only with a draft and academy_message usable. */
  onCarry?: (() => void) | null;
}

const R = t.inbox.reopenBar;

/** What the row shows: short beside the reopen button; a reader hears the whole sentence. */
const SHOWN: Record<ClosedBar, string> = {
  reopen: R.closedShort,
  sent: R.sent,
  none_allowed: t.inbox.composer.noAllowedHelp,
};
const SPOKEN: Record<ClosedBar, string> = { ...SHOWN, reopen: R.closed };

const tickLine = (tick: MessageStatus | null): string | null =>
  tick ? R.status.replace('{status}', t.enums.messageStatus[tick]) : null;

/** Shown when the 24 h window has closed: one row, its words and the reopen button inline. */
export function ReopenBar(props: ReopenBarProps) {
  const { bar, tick, held, canReopen, onReopen, onCarry } = props;
  const { color } = useTheme();
  const small = { fontFamily: type.ui[500], fontSize: type.size['2xs'], color: color.ink };
  const sent = bar === 'sent';
  const lines = [sent ? tickLine(tick) : null, sent && held ? R.held : null];
  return (
    <View
      testID="reopen-bar"
      style={{
        gap: space[1],
        padding: space[2],
        borderRadius: shape.radius.md,
        backgroundColor: color.goldWash,
      }}
    >
      <View
        testID="reopen-row"
        style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}
      >
        <AppText accessibilityLabel={SPOKEN[bar]} style={{ ...small, flex: 1 }}>
          {SHOWN[bar]}
        </AppText>
        {bar === 'reopen' && canReopen ? <Button label={R.action} onPress={onReopen} /> : null}
      </View>
      {lines.map((line) =>
        line ? (
          <AppText key={line} accessibilityLabel={line} style={small}>
            {line}
          </AppText>
        ) : null,
      )}
      {onCarry ? <Button variant="secondary" label={R.carry} onPress={onCarry} /> : null}
    </View>
  );
}
