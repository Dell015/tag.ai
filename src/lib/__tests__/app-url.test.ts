import { describe, expect, it } from 'vitest';
import { cleanAddress } from '../app-url';

describe('the address of the app', () => {
  it('never ends in a slash, so links do not get two', () => {
    expect(`${cleanAddress('https://tag.test/')}/help`).toBe('https://tag.test/help');
    expect(cleanAddress(' https://tag.test// ')).toBe('https://tag.test');
    expect(cleanAddress('https://tag.test')).toBe('https://tag.test');
  });
  it('is empty when it is not set', () => { expect(cleanAddress(undefined)).toBe(''); });
});
