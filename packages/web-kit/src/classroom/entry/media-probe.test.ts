import { describe, expect, it } from 'vitest';
import { constraintsOf, troubleOf } from './media-probe';

describe('constraintsOf', () => {
  it('asks for any device of its kind, and for exactly the picked one', () => {
    expect(constraintsOf('mic', undefined)).toEqual({ audio: true });
    expect(constraintsOf('cam', undefined)).toEqual({ video: true });
    expect(constraintsOf('cam', 'back')).toEqual({ video: { deviceId: { exact: 'back' } } });
  });
});

describe('troubleOf', () => {
  it('is null while the device is fine, and names the fault with its device', () => {
    expect(troubleOf('cam', { status: 'starting' })).toBeNull();
    expect(troubleOf('cam', { status: 'off' })).toBeNull();
    expect(troubleOf('cam', { status: 'busy' })).toEqual({ device: 'cam', kind: 'busy' });
    expect(troubleOf('mic', { status: 'denied' })).toEqual({ device: 'mic', kind: 'denied' });
  });
});
