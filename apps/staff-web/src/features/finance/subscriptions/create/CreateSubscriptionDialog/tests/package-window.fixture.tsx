import type { SubscriptionView } from '@ab/money';
import { quotedFor, soldPackage } from '@ab/money/testing';
import type { MockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { z } from 'zod';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { moneyText, packageName } from '@/features/finance/subscriptions/format';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { dateLabel } from '@/features/teaching/schedule';
import { wire as onTheWay } from '@/test/wire';

const sent = z.looseObject({ clientRequestId: z.uuid() });
const priced = z.object({ afterDiscount: z.number(), discount: z.number() });
const noop = () => undefined;
const never = () => new Promise<never>(() => undefined);

/** The new package window in one app, and a server that makes one package of an id. */
export function packageWindow(mockApi: MockCall) {
  const client = appClient();
  const server = {
    made: new Map<string, SubscriptionView>(),
    ids: new Array<string>(),
    /** Packages are made and never answered. */
    lost: false,
    /** Answers wait for it. */
    gate: Promise.resolve(),
    /** The price of what is picked never comes. */
    unpriced: false,
  };
  const quote = priced.parse(WEEKLY.price_source);
  mockApi.reset();
  mockApi.onWrite(({ path, body }) => {
    if (path !== '/subscriptions') {
      return server.unpriced ? never() : { ...WEEKLY.price_source, ...quotedFor(body, quote) };
    }
    const { clientRequestId: id } = sent.parse(body);
    server.ids.push(id);
    const pkg = server.made.get(id) ?? { ...WEEKLY, ...soldPackage(body, WEEKLY) };
    server.made.set(id, pkg);
    if (server.lost) throw new TypeError('no answer');
    return server.gate.then(() => pkg);
  });

  const open = () => {
    const onSaved = vi.fn();
    const { unmount } = render(
      <QueryClientProvider client={client}>
        <CreateSubscriptionDialog student={WEEKLY.student} onClose={vi.fn()} onSaved={onSaved} />
      </QueryClientProvider>,
    );
    const dialog = within(screen.getByRole('dialog'));
    const box = (name: string) => dialog.getByLabelText<HTMLInputElement>(name);
    const write = (name: string, value: string) =>
      fireEvent.change(box(name), { target: { value } });
    const press = async (lost = false) => {
      server.lost = lost;
      const before = server.ids.length;
      fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
      await vi.waitFor(() => expect(server.ids).toHaveLength(before + 1));
    };
    /** The one line that is shown. */
    const told = async (line: string) =>
      vi.waitFor(() => expect(dialog.getByRole('alert').textContent).toBe(line));
    const lose = async () => {
      await press(true);
      await told(t.subscriptions.mobile.offline);
    };
    /** The save has no answer until the returned function lets it come. */
    const hold = async () => {
      const wire = onTheWay<undefined>();
      server.gate = wire.promise.then(noop);
      await press();
      return () => wire.resolve(undefined);
    };
    return { dialog, box, write, press, told, lose, hold, onSaved, leave: unmount };
  };
  return { server, open };
}

/** What the window says of the package that an earlier try made. */
export function madeEarlier({ made }: { made: ReadonlyMap<string, SubscriptionView> }) {
  const [pkg = WEEKLY] = made.values();
  const minutes = z.enum(['45', '60']).parse(String(pkg.duration));
  return t.subscriptions.madeEarlier
    .replace('{package}', packageName(pkg))
    .replace('{duration}', t.pricing.durations[minutes])
    .replace('{price}', moneyText(pkg.price, pkg.currency))
    .replace('{day}', dateLabel(pkg.starts_on));
}
