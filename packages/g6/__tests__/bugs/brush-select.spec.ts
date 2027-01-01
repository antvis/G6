import { CommonEvent } from '@/src';
import { createGraph } from '@@/utils';

describe('BrushSelect clear states issue', () => {
  it('Should not clear states except selection state', async () => {
    const graph = createGraph({
      data: {
        nodes: [
          { id: 'node-1', style: { x: 250, y: 150 } },
          { id: 'node-3', style: { x: 250, y: 300 } },
        ],
        edges: [{ id: 'edge-1', source: 'node-1', target: 'node-3' }],
      },
      behaviors: ['brush-select'],
    });

    await graph.draw();
    graph.setElementState({ 'edge-1': ['selected', 'active', 'custom-state'] });

    const currentStates = graph.getElementState('edge-1');
    expect(currentStates).toEqual(['selected', 'active', 'custom-state']);

    await graph.emit('canvas:click');

    const newStates = graph.getElementState('edge-1');
    console.log(newStates);
    expect(newStates).toEqual(['active', 'custom-state']);
  });
});

describe('immediate brush selection', () => {
  it('restores the previous states of elements that leave the brush', async () => {
    const onSelect = jest.fn();
    const graph = createGraph({
      data: {
        nodes: [
          { id: 'a', style: { x: 100, y: 100 } },
          { id: 'b', style: { x: 200, y: 100 } },
          { id: 'c', style: { x: 300, y: 100 }, states: ['active', 'selected'] },
        ],
        edges: [{ id: 'ab', source: 'a', target: 'b' }],
      },
      behaviors: [{ type: 'brush-select', trigger: 'drag', immediately: true, onSelect }],
    });
    await graph.draw();

    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 50, y: 50 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 350, y: 150 } });
    expect(graph.getElementState('b')).toEqual(['selected']);
    expect(graph.getElementState('ab')).toEqual(['selected']);

    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 125, y: 150 } });
    expect(graph.getElementState('b')).toEqual([]);
    expect(graph.getElementState('ab')).toEqual([]);
    expect(graph.getElementState('c')).toEqual(['active', 'selected']);
    expect(onSelect).toHaveBeenLastCalledWith({ a: ['selected'] });

    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 125, y: 150 } });
    expect(graph.getElementState('a')).toEqual(['selected']);
    expect(graph.getElementState('b')).toEqual([]);

    // A new brush must preserve the selection committed by the first one.
    graph.emit(CommonEvent.POINTER_DOWN, { canvas: { x: 175, y: 50 }, targetType: 'canvas' });
    graph.emit(CommonEvent.POINTER_MOVE, { canvas: { x: 225, y: 150 } });
    graph.emit(CommonEvent.POINTER_UP, { canvas: { x: 225, y: 150 } });
    expect(graph.getElementState('a')).toEqual(['selected']);
    expect(graph.getElementState('b')).toEqual(['selected']);
    graph.destroy();
  });
});
