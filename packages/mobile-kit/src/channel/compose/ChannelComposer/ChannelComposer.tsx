import { View } from 'react-native';
import { ComposerBar } from '../../../chat-ui/composer/ComposerBar';
import { EmojiGrid } from '../../../chat-ui/emoji/EmojiGrid';
import { shape } from '../../../theme';
import { AttachSheet } from '../AttachSheet';
import { ComposerAbove } from '../ComposerAbove';
import { ComposerAction } from '../ComposerAction';
import { ComposerPill } from '../ComposerPill';
import type { ChannelComposerProps } from './ChannelComposer.types';
import { useChannelComposer } from './use-channel-composer';

export function ChannelComposer(p: ChannelComposerProps) {
  const { sheet, openSheet, closeSheet, box, files, voice, emoji } = useChannelComposer(p);
  return (
    <>
      <ComposerBar
        size={shape.control.comfort}
        above={
          <ComposerAbove
            problem={box.note ?? files.error}
            uploading={files.uploading}
            recording={voice.on}
            replyTo={p.replyTo}
            onCancelReply={p.onReplyDone}
          />
        }
        pill={
          <ComposerPill
            input={emoji.input}
            text={box.text}
            onText={box.setText}
            onSelection={box.setSelection}
            emoji={emoji.open}
            onEmoji={emoji.toggle}
            onFocus={emoji.close}
            recording={voice.on}
            recordedMs={voice.ms}
            onCancelRecording={voice.cancel}
            onAttach={openSheet}
          />
        }
        action={<ComposerAction box={box} voice={voice} />}
      />
      {emoji.open ? (
        <View testID="channel-emoji" style={{ height: 240, paddingTop: 8 }}>
          <EmojiGrid onPick={box.insert} />
        </View>
      ) : null}
      <AttachSheet open={sheet} sources={files.sources} onClose={closeSheet} />
    </>
  );
}
