import { ApiError } from '@ab/mobile-kit';
import {
  bankChoice,
  linkChoice,
} from '@/sales-subscribe/components/SalesSubscribeForm/pay-choices';

const save = (over: { isPending?: boolean; isSuccess?: boolean } = {}) => ({
  isPending: false,
  isSuccess: false,
  error: null,
  reset: jest.fn(),
  ...over,
});
const custom = (ok = true) => ({ on: false, setOn: jest.fn(), ok });
const pay = (over: { pending?: boolean; priced?: boolean } = {}) => ({
  custom: true,
  setCustom: jest.fn(),
  create: { isPending: over.pending ?? false },
  priced: (over.priced ?? true) ? {} : undefined,
  error: null,
  reset: jest.fn(),
});

describe('bankChoice', () => {
  it('is ready once priced with a valid custom amount', () => {
    expect(bankChoice({ save: save(), custom: custom(), ready: true }).disabled).toBe(false);
  });

  it('is disabled before the quote or with a bad custom amount', () => {
    expect(bankChoice({ save: save(), custom: custom(), ready: false }).disabled).toBe(true);
    expect(bankChoice({ save: save(), custom: custom(false), ready: true }).disabled).toBe(true);
  });

  it('keeps the button busy after a save, while the label stops saving', () => {
    const c = bankChoice({ save: save({ isSuccess: true }), custom: custom(), ready: true });
    expect(c.buttonBusy).toBe(true);
    expect(c.busy).toBe(false);
  });

  it('drives the pill from the custom amount', () => {
    const cu = custom();
    expect(bankChoice({ save: save(), custom: cu, ready: true }).pill).toEqual({
      on: false,
      onChange: cu.setOn,
    });
  });
});

describe('linkChoice', () => {
  it('follows the link price and its pending state', () => {
    const c = linkChoice({ pay: pay({ pending: true, priced: false }) });
    expect(c).toMatchObject({ busy: true, buttonBusy: true, disabled: true });
    expect(c.pill.on).toBe(true);
  });

  it('falls back to the sales words for an error the link does not know', () => {
    const err = new ApiError(500, { code: 'unknown_code' });
    expect(linkChoice({ pay: pay() }).errorText(err)).toBe(
      bankChoice({
        save: save(),
        custom: custom(),
        ready: true,
      }).errorText(err),
    );
  });
});
