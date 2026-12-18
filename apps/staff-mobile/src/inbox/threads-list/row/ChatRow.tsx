import type { ReactNode } from 'react';
import { Pressable, View, type TextStyle, type ViewStyle } from 'react-native';
import { AppText, useInset, type, useTheme } from '@ab/mobile-kit';

interface ChatRowProps {
  /** The avatar, centred on the row's height. */
  leading: ReactNode;
  /** The name, or the LTR-isolated phone when the contact has none. */
  title: string;
  /** The title is a phone: drawn left to right. */
  titleLtr: boolean;
  /** At the far end of line 1: the last message's time. */
  time: ReactNode;
  preview: ReactNode;
  /** At the far end of line 2: the unread count or the failed chip. */
  badge: ReactNode;
  /** Read after the row (the family's ring word); absent = none. */
  hint?: string;
  /** The compact list: 56pt rows instead of 76 (the board's density switch). */
  compact?: boolean;
  onPress: () => void;
}

const line: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 8 };

const DENSITY: Readonly<Record<'roomy' | 'compact', ViewStyle>> = {
  roomy: { minHeight: 76, gap: 12, paddingVertical: 12 },
  compact: { minHeight: 56, gap: 10, paddingVertical: 6 },
};

/** The pressable row's frame: its own fill and rule unless an inset group draws them. */
function useRowStyle(compact: boolean): (state: { pressed: boolean }) => ViewStyle[] {
  const { color } = useTheme();
  const inset = useInset();
  const row: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    ...DENSITY[compact ? 'compact' : 'roomy'],
    ...(inset
      ? null
      : { borderBottomWidth: 1, borderBottomColor: color.rule, backgroundColor: color.raised }),
  };
  const down: ViewStyle = { backgroundColor: color.sunk, opacity: 0.85 };
  return ({ pressed }) => (pressed ? [row, down] : [row]);
}

/** Line 1's name: 16sp semibold, one line, «…» at the end of its own reading direction. */
function RowTitle({ title, ltr }: { title: string; ltr: boolean }) {
  const { color } = useTheme();
  const style: TextStyle = {
    flex: 1,
    fontFamily: type.ui[600],
    fontSize: type.size.base,
    lineHeight: type.lineHeight(type.size.base),
    color: color.ink,
  };
  const phone: TextStyle = { writingDirection: 'ltr', fontVariant: ['tabular-nums'] };
  return (
    <AppText
      testID="chat-row-title"
      numberOfLines={1}
      ellipsizeMode="tail"
      style={ltr ? [style, phone] : style}
    >
      {title}
    </AppText>
  );
}

/** The name is its own bidi paragraph so a long Arabic name never mixes with the phone. */
export function ChatRow(p: ChatRowProps) {
  return (
    <Pressable
      testID="chat-row"
      accessibilityRole="button"
      accessibilityHint={p.hint}
      onPress={p.onPress}
      style={useRowStyle(p.compact === true)}
    >
      {p.leading}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={line}>
          <RowTitle title={p.title} ltr={p.titleLtr} />
          {p.time}
        </View>
        <View style={line}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            {p.preview}
          </View>
          {p.badge}
        </View>
      </View>
    </Pressable>
  );
}
