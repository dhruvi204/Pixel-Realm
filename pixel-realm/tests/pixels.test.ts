import { describe, expect, it } from 'vitest';
import { SIZE, decode, encode, line } from '../src/lib/pixels';

describe('pixels', () => {
  it('round-trips encode/decode', () => {
    const p = new Uint8Array(SIZE * SIZE); p[5] = 15; p[100] = 3;
    expect(decode(encode(p))).toEqual(p);
  });
  it('bresenham line hits endpoints', () => {
    const pts: string[] = []; line(0, 0, 3, 2, (x, y) => pts.push(`${x},${y}`));
    expect(pts[0]).toBe('0,0'); expect(pts.at(-1)).toBe('3,2');
  });
});
