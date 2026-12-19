/**
 * A row of a long list (the gated inbox's chats): off screen it skips layout and paint, so a list
 * paged on and on stays light to scroll; the size keeps the scrollbar steady until it is drawn.
 */
export const lazyRow = '[content-visibility:auto] [contain-intrinsic-size:auto_76px]';
