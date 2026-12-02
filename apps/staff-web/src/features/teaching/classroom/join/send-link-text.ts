import { t } from '@ab/web-kit';

/** With two or more students each button names whose family it sends to. */
export const sendLinkLabel = (name: string, named: boolean): string =>
  named
    ? `${t.classroom.sendLink} ${t.classroom.sendLinkTo.replace('{name}', name)}`
    : t.classroom.sendLink;

/** A replayed send (the link went out before) says it was sent again; nothing sent yet is null. */
export function sentLinkText(sent: { replayed?: boolean | undefined } | undefined): string | null {
  if (!sent) return null;
  return sent.replayed ? t.classroom.linkResent : t.classroom.linkSent;
}
