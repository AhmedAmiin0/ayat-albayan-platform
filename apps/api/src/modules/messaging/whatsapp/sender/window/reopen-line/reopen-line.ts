import { errorMessage } from '@ab/core';
import { Injectable, Logger } from '@nestjs/common';
import { activeNumberId } from '@/common/configuration/integrations/numbers-overlay';
import { lastLine } from './last-line';
import { LineTemplates } from './line-templates';
import { ReopenLineRepo } from './reopen-line.repo';
import type { MovedReopen, ReopenAsk } from './reopen-line.types';

const last4 = (phone: string): string => `…${phone.slice(-4)}`;

function moved(): MovedReopen {
  const numberId = activeNumberId('notifications');
  return { line: 'notifications', ...(numberId ? { number_id: numberId } : {}) };
}

/**
 * The number a closed chat reopens from (docs/23c decision 6): the notifications number when the
 * person last wrote there and that number's own account holds the template approved; else null,
 * and the reopen leaves from the chat number as before. A teacher's text stays on chat, and so
 * does any reopen while a teacher's held text waits for a chat answer. Never throws.
 */
@Injectable()
export class ReopenLine {
  private readonly log = new Logger('ReopenLine');

  constructor(
    private readonly repo: ReopenLineRepo,
    private readonly templates: LineTemplates,
  ) {}

  async from(ask: ReopenAsk): Promise<MovedReopen | null> {
    try {
      return (await this.moves(ask)) ? moved() : null;
    } catch (e) {
      this.log.warn(`reopen number not read for ${last4(ask.phone)}: ${errorMessage(e)}`);
      return null;
    }
  }

  private async moves(ask: ReopenAsk): Promise<boolean> {
    if (ask.teacher) return false;
    const inbounds = (await this.repo.inbounds([ask.phone])).get(ask.phone);
    const onNotifications = inbounds !== undefined && lastLine(inbounds) === 'notifications';
    return (
      onNotifications &&
      !(await this.repo.teacherWaiting(ask.phone)) &&
      this.templates.approved('notifications', ask.template)
    );
  }
}
