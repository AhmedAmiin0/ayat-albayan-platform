import { Pressable } from 'react-native';
import { t, type, useTheme, AppText, PresenceLabel } from '@ab/mobile-kit';
import type { ChatNamesProps } from './ChatNames.types';

/** The name, the optional subtitle and the presence line; tappable when the title opens details.
 * Hugs the chevron at the inline start. */
export function ChatNames({ title, subtitle, status, onTitlePress }: ChatNamesProps) {
  const { color } = useTheme();
  return (
    <Pressable
      testID="chat-names"
      disabled={!onTitlePress}
      onPress={onTitlePress}
      accessibilityRole={onTitlePress ? 'button' : undefined}
      accessibilityHint={onTitlePress ? t.inbox.studentDetails : undefined}
      style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}
    >
      <AppText
        testID="chat-title"
        accessibilityRole="header"
        numberOfLines={1}
        ellipsizeMode="tail"
        style={{
          fontFamily: type.display,
          fontSize: type.size.h4,
          lineHeight: type.lineHeight(type.size.h4, true),
          color: color.ink,
        }}
      >
        {title}
      </AppText>
      {subtitle ? (
        <AppText
          testID="chat-subtitle"
          numberOfLines={1}
          ellipsizeMode="tail"
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size['2xs'],
            lineHeight: type.lineHeight(type.size['2xs']),
            color: color.ink2,
            fontVariant: ['tabular-nums'],
          }}
        >
          {subtitle}
        </AppText>
      ) : null}
      <PresenceLabel testID="chat-status" text={status ?? ''} />
    </Pressable>
  );
}
