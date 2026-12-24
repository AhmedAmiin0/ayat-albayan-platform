import { ChatGlyph, EmojiPanel, GrowingField, Icon, IconButton, cn, t } from '@ab/web-kit';
import type { ComposerBoxProps } from './ComposerBox.types';
import { BOX_CLASS, FIELD_AREA_CLASS } from './composer-box.helpers';
import { FullScreenEditor } from './FullScreenEditor';
import { SendButton } from './SendButton';
import { useComposerBox } from './use-composer-box';

/**
 * The reply box (docs/77 Task 9): the text on its own full-width row, scrolling past a cap, and
 * the tools under it: emoji, the chat's tools, the full-screen editor, then send at the end.
 */
export function ComposerBox(props: ComposerBoxProps) {
  const box = useComposerBox(props);
  return (
    <div className={cn(BOX_CLASS, props.invalid && 'border-danger')}>
      <div className={FIELD_AREA_CLASS}>
        <GrowingField {...props.field} ref={props.fieldRef} />
      </div>
      <div ref={box.tools} className="relative flex flex-wrap items-center gap-1 px-1 pb-1">
        {box.emoji && <EmojiPanel onPick={box.addEmoji} onClose={box.closeEmoji} />}
        <IconButton
          label={t.crm.inbox.composer.emoji}
          aria-expanded={box.emoji}
          onClick={box.toggleEmoji}
          className="rounded-full"
        >
          <ChatGlyph name="smile" />
        </IconButton>
        {props.tools}
        <IconButton label={t.crm.inbox.composer.expand} onClick={box.openFull}>
          <Icon name="expand" className="size-5" />
        </IconButton>
        <SendButton send={props.send} />
      </div>
      {box.full && (
        <FullScreenEditor
          field={props.field}
          formId={props.formId}
          send={props.send}
          onClose={box.closeFull}
        />
      )}
    </div>
  );
}
