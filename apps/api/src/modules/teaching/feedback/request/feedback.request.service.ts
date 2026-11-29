import { feedbackEligible, type FeedbackRequest, type FeedbackRequestResult } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { conflict, httpError, notFound } from '@/common/http/errors';
import { FEEDBACK_CONFIG, type FeedbackConfig } from '@/modules/teaching/feedback/feedback.config';
import { FeedbackRepo } from '@/modules/teaching/feedback/feedback.repo';
import type { FeedbackRow, RequestContext } from '@/modules/teaching/feedback/feedback.types';
import { FEEDBACK_TEMPLATE, FeedbackSender } from './feedback.sender';
import { hashToken, signToken } from '@/modules/teaching/feedback/public/feedback.token';
import { issueLink } from '@/modules/teaching/feedback/links/feedback.links';

interface RequestInput {
  lessonId: string;
  body: FeedbackRequest;
  actorId: string;
}
interface LiveLinkInput {
  existing: FeedbackRow | null;
  secret: string;
  now: Date;
  pair: { lessonId: string; studentId: string };
}
interface Link {
  row: FeedbackRow;
  token: string;
  exp: number;
}

/** The unanswered row's link while it lives, rebuilt (same HMAC); null when expired or changed. */
function liveLink(o: LiveLinkInput): Link | null {
  const row = o.existing;
  if (!row || Date.parse(row.expires_at) <= o.now.getTime()) return null;
  const exp = Math.floor(Date.parse(row.expires_at) / 1000);
  const token = signToken(o.secret, { ...o.pair, exp });
  return hashToken(token) === row.token_hash ? { row, token, exp } : null;
}

/** Explicit admin send, never a job; dedup key carries link expiry so a re-press replays. */
@Injectable()
export class FeedbackRequestService {
  constructor(
    private readonly queries: FeedbackRepo,
    private readonly sender: FeedbackSender,
    @Inject(FEEDBACK_CONFIG) private readonly config: FeedbackConfig,
  ) {}

  async request(input: RequestInput, now = new Date()): Promise<FeedbackRequestResult> {
    const { lessonId, body } = input;
    if (!this.config.secret) throw httpError(503, 'not_configured');
    await this.sender.assertApproved();
    const ctx = await this.queries.requestContext(lessonId, body.studentId);
    if (!ctx) throw notFound('student_not_in_lesson');
    if (!feedbackEligible(ctx.lessonStatus, ctx.attendance)) throw conflict('lesson_not_eligible');
    const resend = body.resend === true;
    const link = await this.link({ lessonId, ctx, resend, secret: this.config.secret }, now);
    const sent = await this.sender.send({
      phone_e164: ctx.guardian.phone,
      guardian_id: ctx.guardian.id,
      lesson_id: lessonId,
      template_params: { '1': ctx.student.name, '2': ctx.teacher.name, button: link.token },
      dedup_key: `${FEEDBACK_TEMPLATE}:${lessonId}:${body.studentId}:${link.exp}`,
      expires_at: link.row.expires_at,
      created_by: input.actorId,
    });
    return {
      requested_at: link.row.requested_at,
      expires_at: link.row.expires_at,
      replayed: sent.replayed,
      message_status: sent.view.status,
    };
  }

  /** The live link of an unanswered row is rebuilt (same HMAC), else a new one replaces it. */
  private async link(
    input: { lessonId: string; ctx: RequestContext; resend: boolean; secret: string },
    now: Date,
  ): Promise<Link> {
    const { lessonId, ctx, secret } = input;
    const existing = await this.queries.find(lessonId, ctx.student.id);
    if (existing?.submitted_at) throw conflict('already_submitted');
    const pair = { lessonId, studentId: ctx.student.id };
    const kept = input.resend ? null : liveLink({ existing, secret, now, pair });
    if (kept) return kept;
    const made = await issueLink(this.queries, { secret, pair, ctx }, now);
    if (!made) throw conflict('already_submitted');
    return made;
  }
}
