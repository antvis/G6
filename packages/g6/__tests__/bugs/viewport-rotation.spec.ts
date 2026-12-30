import type { Graph, GraphOptions, Point } from '@/src';
import { createGraph } from '@@/utils';

// https://github.com/antvis/G6/issues/7578
describe('bug: viewport-rotation', () => {
  let graph: Graph;

  const create = async (options: Partial<GraphOptions>) => {
    graph = createGraph({
      data: {
        nodes: [
          { id: 'node-1', style: { x: 100, y: 100 } },
          { id: 'node-2', style: { x: 700, y: 100 } },
          { id: 'node-3', style: { x: 400, y: 300 } },
        ],
      },
      node: { style: { size: 20 } },
      ...options,
    });
    await graph.render();
  };

  // content box in the viewport, the canvas size is 500 * 500
  const getContentBox = () => {
    // @ts-expect-error context is private
    const { min, max } = graph.context.canvas.getBounds();
    const corners = [min, [max[0], min[1]], max, [min[0], max[1]]].map((p) => graph.getViewportByCanvas(p as Point));
    const xs = corners.map(([x]) => x);
    const ys = corners.map(([, y]) => y);
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  };

  // rotation used by the coordinate conversion
  const getConvertedRotation = () => {
    const [x1, y1] = graph.getViewportByCanvas([0, 0]);
    const [x2, y2] = graph.getViewportByCanvas([100, 0]);
    return (Math.atan2(y1 - y2, x2 - x1) * 180) / Math.PI;
  };

  afterEach(() => {
    graph.destroy();
  });

  it.each([0, 45, 90, 180, 270])('autoFit view with rotation %s', async (rotation) => {
    // left 40, top 20
    await create({ rotation, autoFit: 'view', padding: [20, 0, 0, 40] });

    const { left, right, top, bottom } = getContentBox();
    expect((left + right) / 2).toBeCloseTo(270, 1);
    expect((top + bottom) / 2).toBeCloseTo(260, 1);
    // the limiting side fills the padded viewport
    const ratio = Math.max((right - left) / 460, (bottom - top) / 480);
    expect(ratio).toBeCloseTo(1, 2);
  });

  it.each([0, 45, 90, 180, 270])('fitCenter and focusElement with rotation %s', async (rotation) => {
    await create({ rotation, autoFit: 'center' });

    const { left, right, top, bottom } = getContentBox();
    expect((left + right) / 2).toBeCloseTo(250, 1);
    expect((top + bottom) / 2).toBeCloseTo(250, 1);

    await graph.focusElement('node-2');
    const [x, y] = graph.getViewportByCanvas([700, 100]);
    expect(x).toBeCloseTo(250, 1);
    expect(y).toBeCloseTo(250, 1);
  });

  it.each([0, 45, 90, 180, -90])('zoom at a point with rotation %s', async (rotation) => {
    await create({ rotation });

    const origin: Point = [120, 80];
    const target = graph.getCanvasByViewport(origin);

    for (const zoom of [2, 0.5]) {
      await graph.zoomTo(zoom, false, origin);

      expect(graph.getZoom()).toBe(zoom);
      const [x, y] = graph.getViewportByCanvas(target);
      expect(x).toBeCloseTo(120, 1);
      expect(y).toBeCloseTo(80, 1);
      // the coordinate conversion should keep the rotation
      expect(Math.cos(((getConvertedRotation() - rotation) * Math.PI) / 180)).toBeCloseTo(1, 4);
    }
  });
});
