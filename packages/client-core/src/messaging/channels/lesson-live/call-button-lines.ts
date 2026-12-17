import type { CallButtonContext, CallButtonLines, CallButtonState } from './lesson-live.types';

type Kind = CallButtonState['kind'];
type Of<K extends Kind> = Extract<CallButtonState, { kind: K }>;
type Strategy = { [K in Kind]: (state: Of<K>, ctx: CallButtonContext) => CallButtonLines };

const off = (ctx: CallButtonContext, note: string | null): CallButtonLines => ({
  enabled: false,
  label: ctx.words.call,
  note,
  lessonId: null,
});

const disabledNote = (state: Of<'disabled'>, ctx: CallButtonContext): string =>
  state.reason === 'no_lesson'
    ? ctx.words.noLesson
    : ctx.words.nextLesson.replace('{time}', ctx.timeText(state.startsAt));

const LINES: Strategy = {
  loading: (_state, ctx) => off(ctx, null),
  disabled: (state, ctx) => off(ctx, disabledNote(state, ctx)),
  enabled: (state, ctx) => ({
    enabled: true,
    label: ctx.words.call,
    note: ctx.words.openUntil.replace('{time}', ctx.timeText(state.endsAt)),
    lessonId: state.lessonId,
  }),
};

const run = <K extends Kind>(kind: K, state: Of<K>, ctx: CallButtonContext) =>
  LINES[kind](state, ctx);

/**
 * The call button's words (docs/72 Part 7 item 3): «call» inside the lesson window, else disabled
 * with the next lesson's time; no direct ringing calls, the call is the lesson room.
 */
export const callButtonLines = (state: CallButtonState, ctx: CallButtonContext): CallButtonLines =>
  run(state.kind, state, ctx);

const noop = (): void => undefined;

/** The button's press: opens the lesson it names; a disabled one names none and does nothing. */
export const callPress = (
  lines: CallButtonLines,
  onCall: (lessonId: string) => void,
): (() => void) => {
  const lessonId = lines.lessonId;
  return lessonId === null ? noop : (): void => onCall(lessonId);
};
