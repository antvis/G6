import type { Graph } from '@/src';
import { CanvasEvent, CommonEvent } from '@/src';
import { behaviorBrushSelect } from '@@/demos';
import { createDemoGraph } from '@@/utils';

describe('behavior brush select', () => {
  let graph: Graph;

  beforeAll(async () => {
    graph = await createDemoGraph(behaviorBrushSelect, { animation: false });
  });

  it('brush select', async () => {
    await expect(graph).toMatchSnapshot(__filename);

    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 100, y: 100 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-select-clear');

    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-1');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-1');

    graph.emit(CanvasEvent.CLICK);

    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-1');

    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 300, y: 300 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-2');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 300, y: 300 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-2');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-2');

    graph.setBehaviors([
      { type: 'brush-select', trigger: 'drag', style: { fill: 'green', lineWidth: 2, stroke: 'blue' } },
    ]);

    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-3');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-3');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-3');

    graph.setBehaviors([{ type: 'brush-select', trigger: 'shift' }]);

    graph.emit(CommonEvent.KEY_DOWN, { key: 'Shift' });
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-4');

    graph.emit(CommonEvent.KEY_UP, { key: 'Shift' });
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-4');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-4');

    graph.setBehaviors([{ type: 'brush-select', state: 'active', trigger: 'shift', immediately: true }]);
    graph.emit(CommonEvent.KEY_DOWN, { key: 'Shift' });
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-5');

    graph.emit(CommonEvent.KEY_UP, { key: 'Shift' });
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-5');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-5');

    graph.setBehaviors([{ type: 'brush-select', mode: 'union', trigger: 'drag' }]);
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-mode-union');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-mode-union');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-mode-union');

    graph.setBehaviors([{ type: 'brush-select', mode: 'diff' }]);
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-mode-diff');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-mode-diff');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-mode-diff');

    graph.setBehaviors([{ type: 'brush-select', mode: 'intersect' }]);
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-mode-intersect');

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 400, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selected-mode-intersect');

    graph.emit(CanvasEvent.CLICK);
    await expect(graph).toMatchSnapshot(__filename, 'brush-clear-mode-intersect');

    // zoom to test line width
    graph.zoomTo(5);
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 100, y: 100 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 250, y: 400 } });

    await expect(graph).toMatchSnapshot(__filename, 'brush-selecting-zoom');
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 250, y: 400 } });
  });

  afterAll(() => {
    graph.destroy();
  });
});

describe('brush selection of edges', () => {
  let graph: Graph;

  beforeEach(async () => {
    graph = await createDemoGraph(behaviorBrushSelect, { animation: false });
  });

  afterEach(() => graph.destroy());

  function brush(x: number, y: number, endX: number, endY: number) {
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x, y }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: endX, y: endY } });
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: endX, y: endY } });
  }

  it('does not select edges when brushing empty space around the origin', () => {
    brush(-20, -20, 20, 20);
    expect(graph.getElementDataByState('edge', 'selected')).toHaveLength(0);
  });

  it('checks both endpoints even when only edges are selectable', () => {
    graph.updateBehavior({ key: 'brush-select', enableElements: ['edge'] });
    brush(100, 150, 300, 275);
    expect(graph.getElementDataByState('edge', 'selected').map((edge) => edge.id)).toEqual(['edge1']);
    expect(graph.getElementDataByState('node', 'selected')).toHaveLength(0);
  });

  it('keeps a hidden edge out when both of its endpoints are selected', async () => {
    await graph.hideElement('edge1', false);
    brush(100, 150, 300, 275);
    expect(graph.getElementState('node1')).toContain('selected');
    expect(graph.getElementState('node2')).toContain('selected');
    expect(graph.getElementState('edge1')).not.toContain('selected');
  });
});
