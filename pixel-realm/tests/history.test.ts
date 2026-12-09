import { describe, expect, it } from 'vitest';
import { History } from '../src/lib/history';
describe('History', () => {
  it('undo then redo returns the same stroke', () => {
    const h = new History(); const s: [number, number, number, number][] = [[1, 1, 0, 3]];
    h.push(s); expect(h.undo()).toBe(s); expect(h.redo()).toBe(s); expect(h.redo()).toBeUndefined();
  });
  it('new stroke clears redo', () => {
    const h = new History(); h.push([[1, 1, 0, 3]]); h.undo(); h.push([[2, 2, 0, 3]]); expect(h.redo()).toBeUndefined();
  });
});
