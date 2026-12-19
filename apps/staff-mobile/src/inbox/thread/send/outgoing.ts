import {
  correctionBody,
  normaliseTemplateParams,
  type MessageQuote,
  type MessageView,
  type TemplateParamsInput,
  type ThreadTemplate,
  type ThreadText,
} from '@ab/shared';
import bundled from '@ab/shared/i18n/ar.json';
import { t, locale } from '@ab/mobile-kit';
import type { PinKind } from './pinned-send';

/**
 * What the composer sends: session text, or an approved template with its params (H3 / H4). Any
 * registry key: a producer's, or a chat starter imported from Meta.
 */
export type Outgoing =
  | { kind: 'text'; text: string; replyTo?: MessageQuote; correctsId?: string }
  | {
      kind: 'template';
      key: ThreadTemplate['key'];
      params: TemplateParamsInput;
      preview: string;
      lessonId?: string;
      reopen?: true;
    };

/** One send of useSendMessage. */
export interface SendInput {
  out: Outgoing;
  /** The provisional row's id and the clientRequestId (rule 8: a retry returns the first row). */
  id: string;
  /** Which sender owns an id pinned after no answer. */
  pin?: PinKind;
  /** A long reply's first part: the whole reply, which the box gets back if this part fails. */
  whole?: string;
}

/** How a send ended: its row (a 2xx), its error, its id. */
export interface SendDone {
  row: MessageView | undefined;
  error: unknown;
  id: string;
}

/** What the send carries: its text, or a template's preview. */
export const carried = (out: Outgoing): string => (out.kind === 'text' ? out.text : out.preview);

/**
 * The Arabic prefixes the API may put before a correction (it adds Arabic whatever the app's
 * language): the admins' wording (this run's override-merged `t`, when it is the Arabic one), then
 * the bundled default, which the API strips too.
 */
export const correctionPrefixes = (): [string, string] => {
  const fallback = bundled.inbox.correction.prefix;
  return [locale === 'ar' ? t.inbox.correction.prefix : fallback, fallback];
};

/** What the API's row will say: a correction after its prefix; else the text. */
export function echoed(out: Outgoing): string {
  const [prefix, fallback] = correctionPrefixes();
  const fixes = out.kind === 'text' && out.correctsId;
  return fixes ? correctionBody(prefix, out.text, [fallback]) : carried(out);
}

type TextOut = Extract<Outgoing, { kind: 'text' }>;
type TemplateOut = Extract<Outgoing, { kind: 'template' }>;

/** The POST body of a text send; the API adds the prefix and the reply to the original. */
export function textBody(out: TextOut, id: string): ThreadText {
  const reply = out.replyTo ? { replyToMessageId: out.replyTo.id } : {};
  const corrects = out.correctsId ? { correctsId: out.correctsId } : {};
  return { text: out.text, clientRequestId: id, ...reply, ...corrects };
}

/** The POST body of a template send; Meta 132018: no newline, tab or run of spaces in a value. */
export function templateBody(out: TemplateOut, id: string): ThreadTemplate {
  const lesson = out.lessonId ? { lessonId: out.lessonId } : {};
  const reopen = out.reopen ? { reopen: true } : {};
  const params = normaliseTemplateParams(out.params);
  return { key: out.key, params, clientRequestId: id, ...lesson, ...reopen };
}

/** The POST body of a text or template send, with its clientRequestId. */
export const sendBody = ({ out, id }: SendInput): ThreadText | ThreadTemplate =>
  out.kind === 'text' ? textBody(out, id) : templateBody(out, id);
