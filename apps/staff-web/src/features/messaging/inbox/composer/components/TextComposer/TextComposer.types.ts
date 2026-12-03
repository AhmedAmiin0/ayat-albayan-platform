import type { KeyboardEvent, ReactNode, RefObject, SubmitEvent } from 'react';
import type { ComposerExtras } from '@/features/messaging/inbox/composer/lib/composer-extras';
import type { Draft } from '@/features/messaging/inbox/composer/lib/draft-store';
import type { Sent } from '@/features/messaging/inbox/composer/lib/use-text-send';

export interface TextComposerProps {
  phone: string;
  /** Sits before the box (the template toggle). */
  leading?: ReactNode;
  extras?: ComposerExtras;
}

export interface TextComposerBox {
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
  placeholder: string;
}

export interface TextComposerState {
  area: RefObject<HTMLTextAreaElement | null>;
  errorId: string;
  text: string;
  error: string | null;
  box: TextComposerBox;
  blocked: boolean;
  pending: boolean;
  write: (next: string) => void;
  onSubmit: (e: SubmitEvent<HTMLFormElement>) => void;
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void;
}

export interface TextLinks {
  replyTo: string | undefined;
  correctsId: string | undefined;
  editSession: string | undefined;
}

export interface TextSubmitInput {
  phone: string;
  draft: Draft;
  /** Nothing to send, too long, or a send still pending. */
  blocked: boolean;
  links: TextLinks;
  extras: ComposerExtras | undefined;
  mutate: (sent: Sent) => void;
}
