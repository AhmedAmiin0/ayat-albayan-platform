import type { AuthUser } from '@/common/auth/verify-token';
import type { RuleBody } from '@/modules/messaging/notification-rules/rules-inputs.schemas';

export interface RuleWrite {
  key: string;
  body: unknown;
  actor: AuthUser;
}

export interface ParsedRuleWrite {
  key: string;
  parsed: RuleBody;
  actor: AuthUser;
}
