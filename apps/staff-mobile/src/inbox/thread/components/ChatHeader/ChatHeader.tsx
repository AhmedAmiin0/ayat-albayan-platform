import { View } from 'react-native';
import { BackButton } from '@ab/mobile-kit';
import { ChatSearchBar, useChatSearch } from '@/inbox/thread/search';
import type { ChatHeaderProps } from './ChatHeader.types';
import { ChatNames } from './ChatNames';

/** A logical row that RN mirrors, so back sits at the inline start in both languages. */
export function ChatHeader(props: ChatHeaderProps) {
  const { title, subtitle, status, onBack, avatar, trailing, onTitlePress } = props;
  const search = useChatSearch();
  if (search?.state.open) return <ChatSearchBar search={search} />;
  return (
    <View
      testID="chat-header"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        minHeight: 52,
        // The chevron's 44pt box reaches the screen's start edge.
        marginStart: -10,
      }}
    >
      <BackButton onPress={onBack} />
      {avatar}
      <ChatNames title={title} subtitle={subtitle} status={status} onTitlePress={onTitlePress} />
      {trailing}
    </View>
  );
}
