import { describe, expect, it } from 'vitest';
import { rowDragOffset } from './useDragReorder';

describe('rowDragOffset', () => {
  it('returns 0 when not dragging', () => {
    expect(rowDragOffset(0, null)).toBe(0);
    expect(rowDragOffset(2, null)).toBe(0);
  });

  it('shifts siblings up when dragging an earlier row down', () => {
    const drag = { from: 1, to: 3, deltaY: 112, itemHeight: 56 };
    expect(rowDragOffset(0, drag)).toBe(0);
    expect(rowDragOffset(1, drag)).toBe(112);
    expect(rowDragOffset(2, drag)).toBe(-56);
    expect(rowDragOffset(3, drag)).toBe(-56);
    expect(rowDragOffset(4, drag)).toBe(0);
  });

  it('shifts siblings down when dragging a later row up', () => {
    const drag = { from: 3, to: 1, deltaY: -108, itemHeight: 54 };
    expect(rowDragOffset(0, drag)).toBe(0);
    expect(rowDragOffset(1, drag)).toBe(54);
    expect(rowDragOffset(2, drag)).toBe(54);
    expect(rowDragOffset(3, drag)).toBe(-108);
    expect(rowDragOffset(4, drag)).toBe(0);
  });
});
