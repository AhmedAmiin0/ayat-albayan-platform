import { Icon, IconButton, t } from '@ab/web-kit';

/** A blocked reply names why in its title; the composer shows the notice itself. */
export function ReplyButton({ blocked, onReply }: { blocked: string | null; onReply: () => void }) {
  return (
    <IconButton
      label={t.inbox.reply.action}
      aria-disabled={blocked ? true : undefined}
      // No hidden copy of the notice: the composer shows it once (e2e reads it by text).
      aria-description={blocked ?? undefined}
      title={blocked ?? t.inbox.reply.action}
      onClick={blocked ? undefined : onReply}
      className="rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-45 pointer-coarse:hidden"
    >
      <Icon name="reply" />
    </IconButton>
  );
}
