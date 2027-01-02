import { type DynamicModule, Global, Module } from '@nestjs/common';
import { moneyRoot } from '@/modules/finance/subscriptions/tests/money-root';
import { SendGate, TemplatesRepo } from '@/modules/messaging/whatsapp';

/** What the package renewal injects from the global WhatsApp module, as empty placeholders. */
const PLACEHOLDERS = [TemplatesRepo, SendGate];

@Global()
@Module({
  providers: PLACEHOLDERS.map((provide) => ({ provide, useValue: {} })),
  exports: PLACEHOLDERS,
})
class WhatsappPlaceholders {}

/** The money modules with Stripe mounted (FEATURE_STRIPE is read when this is called). */
export const stripeRoot = (): DynamicModule => ({
  module: WhatsappPlaceholders,
  imports: [moneyRoot()],
});
