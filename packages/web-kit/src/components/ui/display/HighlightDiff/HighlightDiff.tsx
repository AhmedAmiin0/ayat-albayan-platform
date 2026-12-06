import { diffSegments } from '@ab/core';
import { Fragment } from 'react';
import type { HighlightDiffProps } from './HighlightDiff.types';

/** R-STU-03: the diff letter is a plain span so Arabic joining survives; wrap it in flex. */
export function HighlightDiff({ text, against }: HighlightDiffProps) {
  return (
    <span>
      {diffSegments(text, against).map((s, i) =>
        s.diff ? (
          <span
            key={i}
            data-diff=""
            className="text-act underline decoration-act decoration-2 underline-offset-[7px] [text-decoration-skip-ink:none]"
          >
            {s.text}
          </span>
        ) : (
          <Fragment key={i}>{s.text}</Fragment>
        ),
      )}
    </span>
  );
}
