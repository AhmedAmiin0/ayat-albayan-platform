import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { student } from '@/features/sales/sales-money/sales-money-fixture';
import {
  canPayOnline,
  startError,
  stepParts,
  stepView,
  submitDisabled,
  submitLabel,
} from './subscribe-view';

const bank = {
  studentId: 's1',
  online: false,
  savePending: false,
  linkReady: false,
  linkPending: false,
};
const card = { ...bank, online: true, linkReady: true };
const idle = { isPending: false, isError: false };

describe('canPayOnline', () => {
  it('needs card payments on and a picked child of hers', () => {
    expect(canPayOnline(true, student())).toBe(true);
    expect(canPayOnline(true, { ...student(), mine: false })).toBe(false);
    expect(canPayOnline(true, undefined)).toBe(false);
    expect(canPayOnline(false, student())).toBe(false);
  });
});

describe('submitDisabled', () => {
  it('blocks with no student, a pending bank save or a card link not ready', () => {
    expect(submitDisabled(bank)).toBe(false);
    expect(submitDisabled({ ...bank, studentId: '' })).toBe(true);
    expect(submitDisabled({ ...bank, savePending: true })).toBe(true);
    expect(submitDisabled(card)).toBe(false);
    expect(submitDisabled({ ...card, linkReady: false })).toBe(true);
    expect(submitDisabled({ ...card, savePending: true })).toBe(false);
  });
});

describe('submitLabel', () => {
  it('names the bank save and the card link, busy while each is pending', () => {
    expect(submitLabel(bank)).toBe(t.salesMoney.saveSubscription);
    expect(submitLabel({ ...bank, savePending: true })).toBe(t.salesMoney.saving);
    expect(submitLabel(card)).toBe(t.paymentLinks.create);
    expect(submitLabel({ ...card, linkPending: true })).toBe(t.paymentLinks.creating);
    expect(submitLabel({ ...card, savePending: true })).toBe(t.paymentLinks.create);
  });
});

describe('stepParts', () => {
  const base = {
    studentId: 's1',
    online: false,
    canOnline: true,
    saveError: true,
    linkError: true,
  };

  it('shows the quote and the save error for a bank transfer', () => {
    expect(stepParts(base)).toEqual({
      methods: true,
      quote: true,
      link: false,
      teacher: true,
      saveError: true,
      linkError: false,
    });
  });

  it('shows the card fields and the link error online', () => {
    const parts = stepParts({ ...base, online: true });
    expect(parts).toMatchObject({ quote: false, link: true, saveError: false, linkError: true });
  });

  it('hides the quote, link and teacher until a student is picked', () => {
    const parts = stepParts({ ...base, studentId: '', canOnline: false });
    expect(parts).toMatchObject({ methods: false, quote: false, link: false, teacher: false });
  });
});

describe('startError', () => {
  it('is none when the start fields pass, else the problem text', () => {
    expect(startError({ ok: true, body: {} })).toBeNull();
    const code = 'start_date_past';
    expect(startError({ ok: false, code })).toBe(t.salesMoney.error[code]);
  });
});

describe('stepView', () => {
  it('derives the button, the parts and the child name', () => {
    const pay = { ready: true, create: idle };
    const view = stepView({
      studentId: 's1',
      online: true,
      canOnline: true,
      child: student(),
      save: idle,
      pay,
    });
    expect(view).toMatchObject({ disabled: false, label: t.paymentLinks.create });
    expect(view.parts.link).toBe(true);
    expect(view.childName).toBe(student().name);
  });

  it('has an empty child name with no child', () => {
    const pay = { ready: false, create: idle };
    const view = stepView({
      studentId: '',
      online: false,
      canOnline: false,
      child: undefined,
      save: idle,
      pay,
    });
    expect(view).toMatchObject({ disabled: true, childName: '' });
  });
});
