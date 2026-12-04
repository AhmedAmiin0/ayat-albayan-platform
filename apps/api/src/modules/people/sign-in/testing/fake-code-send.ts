import type { CodeSend } from '@/modules/messaging/whatsapp';

/** The WhatsApp side: every code that would have gone out, by phone. */
export class FakeCodeSend {
  readonly sent: { phone: string; code: string }[] = [];
  open = true;

  async available(): Promise<boolean> {
    return this.open;
  }

  async send(input: {
    phone: string;
    code: string;
  }): Promise<{ status: 'sent' } | { status: 'unavailable' }> {
    if (!this.open) return { status: 'unavailable' };
    this.sent.push(input);
    return { status: 'sent' };
  }

  lastTo(phone: string): string {
    const hit = [...this.sent].reverse().find((s) => s.phone === phone);
    if (!hit) throw new Error(`no code sent to ${phone}`);
    return hit.code;
  }

  asPort(): CodeSend {
    return this as unknown as CodeSend;
  }
}
