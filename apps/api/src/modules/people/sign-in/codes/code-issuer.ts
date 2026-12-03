import { Inject, Injectable, Logger } from '@nestjs/common';
import { CodeSend } from '@/modules/messaging/whatsapp';
import {
  CODE_STORE,
  type CodePurpose,
  type CodeStore,
  type LiveCode,
  type Subject,
} from '@/modules/people/sign-in/sign-in.ports';
import { SignInSettings } from '@/modules/people/sign-in/sign-in.settings';
import { expiryOf, hashCode, newCode, sameHash } from './code-crypto';
import { GLOBAL_FAILED_PER_HOUR, phoneMayCheck, phoneMaySend, SignInLimits } from './code-limits';

/**
 * A code to issue: the phone is always one ON FILE for the subject, never a number the caller
 * typed.
 */
export interface CodeTarget {
  purpose: CodePurpose;
  subject: Subject;
  phone: string;
}

/** With `phone`, only a code sent to that number counts (a family has several numbers). */
interface CodeCheck {
  subject: Subject;
  purposes: readonly CodePurpose[];
  code: string;
  phone?: string;
}

/**
 * Issues and checks the WhatsApp codes (docs/30 §3): HMAC only, TTL and attempts from the settings,
 * single use, the per-phone limits from login_codes. Callers run issue() after answering 202.
 */
@Injectable()
export class CodeIssuer {
  private readonly log = new Logger(CodeIssuer.name);
  /**
   * One issue at a time per phone on this instance, so parallel requests cannot pass the count
   * together.
   */
  private readonly queues = new Map<string, Promise<boolean>>();
  constructor(
    @Inject(CODE_STORE) private readonly store: CodeStore,
    private readonly send: CodeSend,
    private readonly settings: SignInSettings,
    /**
     * The per-phone send buckets shared by every API copy (docs/09), taken only once this issuer
     * would send (a refused issue spends none).
     */
    private readonly limits: SignInLimits,
  ) {}

  /** Codes can go out now: the flag, the pepper, the approved template and the open send gate. */
  async available(): Promise<boolean> {
    if (!this.settings.config.pepper || !(await this.settings.read()).family_login_enabled)
      return false;
    return this.send.available();
  }

  /** The report page's codes: the pepper and the send, not the family flag. */
  async sendable(): Promise<boolean> {
    return Boolean(this.settings.config.pepper) && this.send.available();
  }

  /**
   * false = not sent (unavailable, or the phone is over its limits). Never throws for a send
   * failure.
   */
  issue(target: CodeTarget): Promise<boolean> {
    const before = this.queues.get(target.phone) ?? Promise.resolve(true);
    const next = before.catch(() => false).then(() => this.issueNow(target, new Date()));
    this.queues.set(target.phone, next);
    void next
      .finally(() => this.queues.get(target.phone) === next && this.queues.delete(target.phone))
      .catch(() => undefined);
    return next;
  }

  private async issueNow(target: CodeTarget, now: Date): Promise<boolean> {
    const pepper = this.settings.config.pepper;
    if (!pepper || !(await this.maySend(target.phone, now))) return false;
    const values = await this.settings.read();
    const code = newCode();
    const id = await this.store.insert({
      purpose: target.purpose,
      subject: target.subject,
      phone: target.phone,
      hash: hashCode(pepper, { purpose: target.purpose, subject: target.subject, code }),
      maxAttempts: values.login_code_max_attempts,
      expiresAt: expiryOf(now, values.login_code_ttl_minutes),
    });
    const result = await this.send.send({ phone: target.phone, code });
    const failure = result.status === 'failed' ? result.error : 'unavailable';
    await this.store.delivered(id, result.status === 'sent' ? null : failure);
    if (result.status !== 'sent') this.log.warn(`login code ${id} not sent: ${result.status}`);
    return result.status === 'sent';
  }

  /**
   * true once for the newest live code of the subject (purposes given): each try is counted in SQL
   * before the constant-time compare, and a match is spent by compare-and-set (no replay, no race).
   */
  async check(input: CodeCheck, now = new Date()): Promise<boolean> {
    const pepper = this.settings.config.pepper;
    if (!pepper) return false;
    const row = await this.latest(input);
    if (!row || !(await this.mayCheck(row.phone, now))) return false;
    const hash = hashCode(pepper, {
      purpose: row.purpose,
      subject: input.subject,
      code: input.code,
    });
    return (await this.takeMatching(row.id, hash)) && this.store.spend(row.id);
  }

  private async takeMatching(id: string, hash: string): Promise<boolean> {
    const stored = await this.store.take(id);
    return stored !== null && sameHash(stored, hash);
  }

  private async maySend(phone: string, now: Date): Promise<boolean> {
    if (!(await this.calm(now))) return false;
    if (!phoneMaySend(await this.store.phoneStats(phone, now))) return false;
    return this.limits.maySend(phone, now.getTime());
  }

  private async mayCheck(phone: string, now: Date): Promise<boolean> {
    return (await this.calm(now)) && phoneMayCheck(await this.store.phoneStats(phone, now));
  }

  /** The subject's newest code, while it went to the number checked (when one is given). */
  private async latest(input: CodeCheck): Promise<LiveCode | null> {
    const row = await this.store.latest(input.subject, input.purposes);
    return input.phone === undefined || row?.phone === input.phone ? row : null;
  }

  /**
   * false while the site-wide breaker is tripped (logged: the admin should know someone is
   * guessing).
   */
  private async calm(now: Date): Promise<boolean> {
    if ((await this.store.failedLastHour(now)) < GLOBAL_FAILED_PER_HOUR) return true;
    this.log.warn('login codes paused: too many wrong codes in the last hour');
    return false;
  }
}
