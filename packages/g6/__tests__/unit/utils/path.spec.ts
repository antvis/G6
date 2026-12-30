import { getClosedSpline, parsePath, pathToPoints } from '@/src/utils/path';
import type { PathArray } from '@antv/util';

describe('path', () => {
  const EMPTY_PATH: PathArray = [
    ['M', 0, 0],
    ['L', 0, 0],
  ];

  it('parsePath', () => {
    expect(parsePath('M 0 0 L 0 0')).toEqual([
      ['M', 0, 0],
      ['L', 0, 0],
    ]);
    expect(parsePath('M 0 0 L 0 0 Z')).toEqual([['M', 0, 0], ['L', 0, 0], ['Z']]);
    // Arc
    expect(parsePath('M 0 0 A 1 1 0 0 0 0 0')).toEqual([
      ['M', 0, 0],
      ['A', 1, 1, 0, 0, 0, 0, 0],
    ]);
    // Q
    expect(parsePath('M 0 0 Q 1 1 0 0')).toEqual([
      ['M', 0, 0],
      ['Q', 1, 1, 0, 0],
    ]);
  });

  it('parses compact commands and implicit line segments', () => {
    expect(parsePath('M10,20 30-40L.5.25Z')).toEqual([['M', 10, 20], ['L', 30, -40], ['L', 0.5, 0.25], ['Z']]);
    expect(pathToPoints('M1,2L3,4Z')).toEqual([
      [1, 2, 0],
      [3, 4, 0],
      [1, 2, 0],
    ]);
  });

  it('preserves relative commands, exponent signs and newline separators', () => {
    expect(parsePath('m1e-2\n2E+2 3 4z')).toEqual([['m', 0.01, 200], ['l', 3, 4], ['z']]);
  });

  it('pathToPoints', () => {
    expect(pathToPoints('M 0 0 L 0 0')).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(pathToPoints('M 0 0 L 0 0 Z')).toEqual([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(pathToPoints('M 0 0 A 1 1 0 0 0 0 0')).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(pathToPoints('M 0 0 A 1 1 0 0 0 1 1')).toEqual([
      [0, 0, 0],
      [1, 1, 0],
    ]);
    expect(pathToPoints('M 0 0 Q 1 1 0 0')).toEqual([
      [0, 0, 0],
      [1, 1, 0],
      [0, 0, 0],
    ]);
  });

  it('getClosedSpline', () => {
    expect(getClosedSpline([])).toEqual(EMPTY_PATH);
    expect(
      getClosedSpline([
        [0, 0],
        [6, 6],
      ]),
    ).toEqual([
      ['M', 6, 6],
      ['C', 6, 6, 0, 0, 0, 0],
      ['C', 0, 0, 6, 6, 6, 6],
      ['C', 6, 6, 0, 0, 0, 0],
    ]);
  });
});
