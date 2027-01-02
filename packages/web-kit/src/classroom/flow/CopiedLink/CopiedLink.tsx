import type { CopiedLinkProps } from './CopiedLink.types';

/**
 * What became of «copy the link». The line is there, empty, before the press: a screen reader
 * announces only what changes in it. Among a row of buttons it is a row of its own under them.
 */
export function CopiedLink({ note, byHand }: CopiedLinkProps) {
  return (
    <>
      <p role="status" className="order-last basis-full text-sm text-ink-2 empty:sr-only">
        {note}
      </p>
      {byHand && (
        <p dir="ltr" className="order-last basis-full select-all break-all text-sm text-ink">
          {byHand}
        </p>
      )}
    </>
  );
}
