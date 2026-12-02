import { describe, expect, it } from 'vitest';
import { errorCode, translateError } from './errors';

describe('translateError', () => {
  it('translates a known API error code', () => {
    expect(translateError({ code: 'room_occupied' }, 'fallback')).toBe('There is still a guest staying in this room.');
  });

  it('falls back to the caller-provided message for unknown codes', () => {
    expect(translateError({ code: 'something_new' }, 'Check-in failed.')).toBe('Check-in failed.');
  });

  it('treats non-API errors as generic', () => {
    expect(errorCode(new Error('boom'))).toBe('generic');
    expect(errorCode(null)).toBe('generic');
  });
});
