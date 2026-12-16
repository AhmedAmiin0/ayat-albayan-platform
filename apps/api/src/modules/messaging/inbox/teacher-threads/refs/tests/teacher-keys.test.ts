import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { staffInput, teacherInput } from '@/modules/messaging/inbox/teacher-threads/refs';

const refs = new ThreadRefs('test-thread-ref-secret-0123456789abcdef');
const PHONE = '+966501234567';
const OTHER = '+966559999999';
const keys = refs.keys([PHONE]);

describe('teacherInput: a teacher names a chat only by its ref (docs/71 Part 2)', () => {
  it('the :phone ref and every forward target become the scope phone', () => {
    const input = {
      params: { phone: refs.ref(PHONE), messageId: 'm1' },
      body: { messageId: 'm1', targets: [refs.ref(PHONE)], clientRequestId: 'c1' },
    };
    expect(teacherInput(input, keys)).toEqual({
      params: { phone: PHONE, messageId: 'm1' },
      body: { messageId: 'm1', targets: [PHONE], clientRequestId: 'c1' },
    });
  });

  it('no thread key at all: params and body stay as they are (a GET has no body)', () => {
    const input = { params: {}, body: undefined };
    expect(teacherInput(input, keys)).toEqual(input);
  });

  it.each([
    ['a raw phone', PHONE],
    ['a ref outside the scope', refs.ref(OTHER)],
    ['junk', 'abc'],
  ])('403 not_your_thread for %s in :phone', (_name, phone) => {
    expect(() => teacherInput({ params: { phone }, body: undefined }, keys)).toThrow(
      'not_your_thread',
    );
  });

  it('403 not_your_thread for a raw phone among the forward targets', () => {
    const body = { targets: [refs.ref(PHONE), OTHER] };
    expect(() => teacherInput({ params: {}, body }, keys)).toThrow('not_your_thread');
  });

  it('a target ref outside the scope stays a ref: the send path skips that target alone', () => {
    const body = { targets: [refs.ref(PHONE), refs.ref(OTHER)] };
    expect(teacherInput({ params: {}, body }, keys).body).toEqual({
      targets: [PHONE, refs.ref(OTHER)],
    });
  });
});

describe('staffInput: staff keep phones; a ref is 400 invalid_phone', () => {
  it('phones pass unchanged', () => {
    const input = { params: { phone: PHONE }, body: { targets: [OTHER] } };
    expect(staffInput(input)).toEqual(input);
  });

  it('a ref in :phone or in the targets is 400 invalid_phone', () => {
    const ref = refs.ref(PHONE);
    expect(() => staffInput({ params: { phone: ref }, body: undefined })).toThrow('invalid_phone');
    expect(() => staffInput({ params: {}, body: { targets: [ref] } })).toThrow('invalid_phone');
  });
});
