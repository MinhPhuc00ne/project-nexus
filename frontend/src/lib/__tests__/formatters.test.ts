import { describe, expect, it } from 'vitest';
import { formatShortCode, isUuid } from '../formatters';

describe('formatters', () => {
  describe('isUuid', () => {
    it('returns true for valid lowercase, uppercase, and padded UUID strings', () => {
      expect(isUuid('a1b2c3d4-e5f6-4789-abcd-0123456789ef')).toBe(true);
      expect(isUuid('  A1B2C3D4-E5F6-4789-ABCD-0123456789EF  ')).toBe(true);
    });

    it('returns false for non-UUID values, empty strings, and nullish inputs', () => {
      expect(isUuid('')).toBe(false);
      expect(isUuid('   ')).toBe(false);
      expect(isUuid(null)).toBe(false);
      expect(isUuid(undefined)).toBe(false);
      expect(isUuid('order-123')).toBe(false);
      expect(isUuid('g1b2c3d4-e5f6-4789-abcd-0123456789ef')).toBe(false);
    });
  });

  describe('formatShortCode', () => {
    it('formats UUIDs with default NX prefix and uppercase 6-character code', () => {
      expect(formatShortCode('a1b2c3d4-e5f6-4789-abcd-0123456789ef')).toBe('#NX-A1B2C3');
    });

    it('supports custom prefixes and strips leading hash or whitespace', () => {
      expect(formatShortCode('98f01234-e5f6-4789-abcd-0123456789ef', 'ord')).toBe('#ORD-98F012');
      expect(formatShortCode('98f01234-e5f6-4789-abcd-0123456789ef', '#auc')).toBe('#AUC-98F012');
      expect(formatShortCode('98f01234-e5f6-4789-abcd-0123456789ef', '##ord')).toBe('#ORD-98F012');
      expect(formatShortCode('98f01234-e5f6-4789-abcd-0123456789ef', '  #ref  ')).toBe(
        '#REF-98F012',
      );
    });

    it('pads short alphanumeric identifiers to 6 characters and strips symbols', () => {
      expect(formatShortCode('ab-9', 'tx')).toBe('#TX-000AB9');
      expect(formatShortCode('42', '')).toBe('#NX-000042');
    });

    it('returns empty string for nullish, empty, or punctuation-only inputs', () => {
      expect(formatShortCode('')).toBe('');
      expect(formatShortCode(null)).toBe('');
      expect(formatShortCode(undefined)).toBe('');
      expect(formatShortCode('---')).toBe('');
    });
  });
});
