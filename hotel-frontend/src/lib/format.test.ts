import { afterEach, describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { formatDuration, lower, maskIdentity } from './format';

describe('maskIdentity', () => {
  it('keeps only the last digits visible', () => {
    expect(maskIdentity('12345678901')).toBe('*******8901');
    expect(maskIdentity('12345678901', 2)).toBe('*********01');
  });

  it('leaves short values and empty input alone', () => {
    expect(maskIdentity('123')).toBe('123');
    expect(maskIdentity('')).toBe('-');
  });
});

describe('lower', () => {
  afterEach(() => i18n.changeLanguage('en'));

  it('uses Turkish casing rules when the UI is in Turkish', async () => {
    await i18n.changeLanguage('tr');
    expect(lower('IŞIK İZMİR')).toBe('ışık izmir');
  });

  it('uses default casing otherwise', () => {
    expect(lower('ISTANBUL')).toBe('istanbul');
  });
});

describe('formatDuration', () => {
  it('splits hours and minutes', () => {
    expect(formatDuration(45)).toMatch(/^45 \S+$/);
    expect(formatDuration(90)).toMatch(/^1 \S+ 30 \S+$/);
    expect(formatDuration(120)).toMatch(/^2 \S+$/);
  });
});
