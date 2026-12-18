import { useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useTheme } from '../../../theme';
import { COMPOSER_MAX_SHARE, composerBox } from './chat-composer.style';
import type { ChatComposerProps } from './ChatComposer.types';

export function useChatComposer(props: ChatComposerProps) {
  const { color } = useTheme();
  const { height } = useWindowDimensions();
  const [full, setFull] = useState(false);
  return {
    full,
    box: composerBox(color),
    maxHeight: Math.round(height * COMPOSER_MAX_SHARE),
    openFull: () => setFull(true),
    closeFull: () => setFull(false),
    fullSend: {
      disabled: props.send.disabled,
      onSend: () => {
        props.send.onSend();
        setFull(false);
      },
    },
  };
}
