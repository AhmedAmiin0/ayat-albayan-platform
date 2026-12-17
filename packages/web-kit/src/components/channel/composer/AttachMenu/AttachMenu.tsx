import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { escapeCloses } from '@ab/web-kit/components/channel/composer/use-composer';
import type { AttachMenuProps } from './AttachMenu.types';
import { m } from './attach-menu.helpers';
import { Source } from './Source';

export function AttachMenu({ onFile, onClose }: AttachMenuProps) {
  const onKeyDown = escapeCloses(onClose);
  return (
    <div
      role="group"
      aria-label={m.attach}
      className="absolute bottom-full z-30 mb-2 grid w-72 max-w-[calc(100vw-2rem)] animate-pop-in gap-3 rounded-md border border-rule bg-card p-4 shadow-pop end-0"
    >
      <p className="text-sm font-bold">{m.attach}</p>
      <div className="grid grid-cols-2 gap-2">
        <Source
          accept="image/jpeg,image/png"
          label={m.photo}
          glyph={<ChatGlyph name="photo" className="size-6" />}
          onFile={onFile}
          onKeyDown={onKeyDown}
        />
        <Source
          accept="application/pdf"
          label={m.pdf}
          glyph={<ChatGlyph name="page" className="size-6" />}
          onFile={onFile}
          onKeyDown={onKeyDown}
        />
      </div>
      <p className="flex items-center gap-1.5 text-2xs text-ink-3">
        <ChatGlyph name="info" className="size-3.5" />
        {m.hint}
      </p>
    </div>
  );
}
