import { ChatComposer, ErrorLine, t } from '@ab/mobile-kit';
import { EmojiSheet } from '@/inbox/composer/emoji/EmojiSheet';
import { RecordingBar } from '@/inbox/composer/voice/RecordingBar';
import { VoiceNoteLine } from '@/inbox/composer/voice/VoiceNoteLine';
import type { ComposerRowProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { ComposerTools } from '@/inbox/composer/ComposerBox/ComposerTools';
import { ReplyFromNote } from '@/inbox/composer/ComposerBox/ReplyFromNote';
import { RoundSlot } from '@/inbox/composer/ComposerBox/RoundSlot';
import { WindowHint } from '@/inbox/composer/ComposerBox/WindowHint';
import { useComposerRow } from './use-composer-row';

/** The kit composer filled for one chat: its text, tools, round button and window hint. */
export function ComposerRow(props: ComposerRowProps) {
  const row = useComposerRow(props);
  return (
    <>
      <ChatComposer
        text={row.text}
        tools={<ComposerTools p={props.p} onEmoji={row.emoji.show} />}
        action={<RoundSlot {...row.round} />}
        send={row.send}
        fullTitle={row.fullTitle}
        tabs={props.p.tabs}
        hint={<WindowHint thread={props.p.thread} />}
        above={
          <>
            <ReplyFromNote thread={props.p.thread} />
            {row.tooLong ? <ErrorLine message={t.inbox.composer.tooLong} /> : null}
            {row.note ? <VoiceNoteLine note={row.note} /> : null}
          </>
        }
        replace={row.recording ? <RecordingBar voice={row.recording} /> : undefined}
      />
      <EmojiSheet
        visible={row.emoji.open}
        onPick={row.emoji.pick}
        onClose={row.emoji.close}
        media={row.media}
      />
    </>
  );
}
