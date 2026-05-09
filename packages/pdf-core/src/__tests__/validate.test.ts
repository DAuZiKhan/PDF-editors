import { describe, expect, it } from 'vitest';
import { detectMime, parsePageSelection, scanPdf } from '../validate';
import { makeSamplePdf } from './fixtures';

describe('detectMime', () => {
  it('detects PDF', async () => {
    const pdf = await makeSamplePdf({ pages: 1, label: 'M' });
    expect(detectMime(pdf)).toBe('application/pdf');
  });

  it('detects PNG', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(detectMime(png)).toBe('image/png');
  });

  it('detects JPEG', () => {
    const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    expect(detectMime(jpg)).toBe('image/jpeg');
  });

  it('returns null for garbage', () => {
    expect(detectMime(Buffer.from([0, 1, 2, 3, 4]))).toBeNull();
  });
});

describe('parsePageSelection', () => {
  it('parses ranges and singletons', () => {
    expect(parsePageSelection('1,3-5,8', 10)).toEqual([1, 3, 4, 5, 8]);
  });

  it('rejects out-of-range pages', () => {
    expect(() => parsePageSelection('1,99', 10)).toThrow();
  });

  it('handles reversed ranges', () => {
    expect(parsePageSelection('5-2', 10)).toEqual([2, 3, 4, 5]);
  });
});

describe('scanPdf', () => {
  it('flags JavaScript actions', async () => {
    const pdf = await makeSamplePdf({ pages: 1, label: 'X' });
    const tampered = Buffer.concat([pdf, Buffer.from('\n/JS (alert(1))\n')]);
    const r = scanPdf(tampered);
    expect(r.ok).toBe(false);
    expect(r.blockers).toContain('embedded JavaScript');
  });

  it('passes a clean PDF', async () => {
    const pdf = await makeSamplePdf({ pages: 1, label: 'X' });
    expect(scanPdf(pdf).ok).toBe(true);
  });
});
