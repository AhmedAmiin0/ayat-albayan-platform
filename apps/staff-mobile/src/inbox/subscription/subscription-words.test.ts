import { subscriptionStatusStyle } from '@ab/money';
import { t, isolate, ltr, money } from '@ab/mobile-kit';
import { partPaidLine } from '@/core/lib/money/format';
import { child, CHILD_ID, family, leadOnly, sub, usedUp } from './people-fixtures';
import { badgeChip, childChip, dueLine, packageText, subscribeAction } from './subscription-words';

const s = t.inbox.subscription;
const PHONE = '+966552147730';

test('lessons left from two open packages: the count of packages, never one package name (DATA-2)', () => {
  const two = sub({ open_packages: 2, lessons_total: 16, lessons_used: 14 });
  expect(packageText(two)).toBe(`${s.openPackages.replace('{n}', '2')} · بقيت حلقتان`);
});

test('a refund is named beside the paid state, the status untouched (DATA-2)', () => {
  const refunded = s.refunded.replace('{amount}', money(120, 'SAR'));
  const full = sub({ status: 'active', refunded_amount: 120 });
  expect(dueLine(full)).toBe(`${s.due.replace('{amount}', money(120, 'SAR'))} · ${refunded}`);
  expect(dueLine(sub({ due_amount: 0, refunded_amount: 120 }))).toBe(refunded);
});

test('the badge chip: shape from the shared map, the word from ar.json', () => {
  expect(badgeChip('subscribed')).toEqual({
    ...subscriptionStatusStyle.active,
    label: s.badge.subscribed,
  });
  expect(badgeChip('expired')).toEqual({ ...subscriptionStatusStyle.expired, label: s.badge.expired });
  expect(badgeChip('none')).toEqual({ tone: 'neutral', glyph: 'hollow', label: s.badge.none });
});

test('a child: the package and what is left, the due on its own, a chip only when it needs the admin', () => {
  expect(packageText(sub())).toBe(`${t.enums.packageSize['8']} · بقيت حلقتان`);
  expect(packageText(sub({ package_size: null }))).toBe(`${t.pricing.packages.custom.name} · بقيت حلقتان`);
  expect(packageText(usedUp)).toBe(t.enums.packageSize['8']);
  expect(packageText(null)).toBe(t.subscriptions.empty);
  expect(dueLine(sub())).toBe(s.due.replace('{amount}', money(120, 'SAR')));
  expect(dueLine(sub({ due_amount: 0 }))).toBeNull();
  // A partial payment shows what was paid of the price.
  expect(dueLine(sub({ price: 81, paid_amount: 80, due_amount: 1 }))).toBe(
    partPaidLine({ paid: 80, price: 81, currency: 'SAR' }),
  );
  expect(childChip(sub())).toEqual({
    ...subscriptionStatusStyle.unpaid,
    label: t.enums.subscriptionStatus.unpaid,
  });
  expect(childChip(sub({ status: 'paused', due_amount: 0 }))?.label).toBe(
    t.enums.subscriptionStatus.paused,
  );
  // Paid in full and used up stays unpaid in the DB until renewed, but must not read as unpaid.
  expect(childChip(sub({ status: 'unpaid', due_amount: 0, lessons_remaining: 0 }))).toBeNull();
  expect(childChip(null)).toBeNull();
});

test('a guardian: the one child whose package ended gets «جدّد الاشتراك», the name in its spoken name', () => {
  const running = child({ id: 'other', name: 'سارة' });
  expect(
    subscribeAction({ people: family([running, child({ subscription: usedUp })]), phone: PHONE }),
  ).toEqual({
    label: s.renew,
    accessibilityLabel: `${s.renew} — يوسف`,
    href: { pathname: '/inbox/subscribe', params: { studentId: CHILD_ID, phone: PHONE, renew: '1' } },
  });
  expect(subscribeAction({ people: family([running]), phone: PHONE })).toEqual({
    label: t.subscriptions.new,
    accessibilityLabel: `${t.subscriptions.new} — سارة`,
    href: { pathname: '/inbox/subscribe', params: { studentId: 'other', phone: PHONE } },
  });
});

test('several children qualify: «لأيّ طالب؟» rows, each with its code and its own new / renew', () => {
  // The API allows duplicate child names, so the code tells them apart; both bidi-isolated.
  const twin = child({ id: 'c2', code: 'AB-0184', subscription: null });
  const action = subscribeAction({
    people: family([twin, child({ subscription: usedUp })]),
    phone: PHONE,
  });
  expect(action).toEqual({
    label: t.subscriptions.new,
    targets: [
      { label: `${isolate('يوسف')} · ${ltr('AB-0184')} — ${t.subscriptions.new}`, href: { pathname: '/inbox/subscribe', params: { studentId: 'c2', phone: PHONE } } },
      { label: `${isolate('يوسف')} · ${ltr('AB-0183')} — ${s.renew}`, href: { pathname: '/inbox/subscribe', params: { studentId: CHILD_ID, phone: PHONE, renew: '1' } } },
    ],
  });
  // Every one of them renews: the pill says so.
  const ended = [child({ id: 'c2', subscription: usedUp }), child({ subscription: usedUp })];
  expect(subscribeAction({ people: family(ended), phone: PHONE })?.label).toBe(s.renew);
});

test('a guardian with a child that never had a package: «اشتراك جديد»; a trial does not count', () => {
  const trial = child({ subscription: sub({ status: 'trial', package_size: 'trial' }) });
  for (const c of [child({ subscription: null }), trial]) {
    expect(subscribeAction({ people: family([c]), phone: PHONE })?.label).toBe(t.subscriptions.new);
  }
  expect(subscribeAction({ people: family([]), phone: PHONE })).toBeNull();
});

test('a lead without a guardian: «اشترك» opens the booking wizard with its package step', () => {
  const thread = { lead_name: 'هدى سالم', display_name: 'Huda' };
  expect(subscribeAction({ people: leadOnly, phone: PHONE, thread })).toEqual({
    label: s.subscribe,
    href: {
      pathname: '/inbox/book',
      params: { leadId: leadOnly.lead?.id, phone: PHONE, mode: 'subscribe', name: 'هدى سالم' },
    },
  });
  expect(subscribeAction({ people: leadOnly, phone: PHONE, thread: null })).toEqual({
    label: s.subscribe,
    href: { pathname: '/inbox/book', params: { leadId: leadOnly.lead?.id, phone: PHONE, mode: 'subscribe' } },
  });
});

test('nobody on file (a teacher, an unknown number): no button', () => {
  const nobody = { guardian: null, lead: null, students: [] };
  expect(subscribeAction({ people: nobody, phone: PHONE })).toBeNull();
});

test('a lost lead gets no «اشترك»', () => {
  expect(subscribeAction({ people: { ...leadOnly, lead: { id: 'a1', status: 'lost' } }, phone: PHONE })).toBeNull();
});
