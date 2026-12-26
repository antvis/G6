import type { Graph, History } from '@/src';
import { CanvasEvent, HistoryEvent, NodeEvent } from '@/src';
import { createGraph } from '@@/utils';

describe('history redo stack', () => {
  let graph: Graph;
  let history: History;

  const setLabel = async (label: string) => {
    graph.updateNodeData([{ id: 'a', data: { label } }]);
    await graph.draw();
  };
  const getLabel = () => graph.getNodeData('a').data?.label;

  beforeEach(async () => {
    graph = createGraph({
      animation: false,
      plugins: [{ type: 'history', key: 'history' }],
      data: { nodes: [{ id: 'a', data: { label: 'original' } }, { id: 'b' }] },
    });
    await graph.render();
    history = graph.getPluginInstance<History>('history');
    history.clear();
  });

  afterEach(() => graph.destroy());

  it('drops the undone commands when a new change is made', async () => {
    await setLabel('first');
    history.undo();
    const canRedo: boolean[] = [];
    history.on(HistoryEvent.CHANGE, () => canRedo.push(history.canRedo()));

    await setLabel('second');

    expect(canRedo).toEqual([false]);
    history.redo();
    expect(getLabel()).toBe('second');
    history.undo();
    expect(getLabel()).toBe('original');
  });

  it('does not add a node twice', async () => {
    const addNode = async () => {
      graph.addNodeData([{ id: 'c' }]);
      await graph.draw();
    };
    await addNode();
    history.undo();
    await addNode();

    expect(() => history.redo()).not.toThrow();
    expect(graph.getNodeData().map((node) => node.id)).toEqual(['a', 'b', 'c']);
  });

  it('keeps the other undone commands after a redo', async () => {
    await setLabel('first');
    await setLabel('second');
    history.undo();
    history.undo();

    history.redo();
    expect(getLabel()).toBe('first');
    history.redo();
    expect(getLabel()).toBe('second');
  });

  it('keeps the undone commands when beforeAddCommand rejects the new one', async () => {
    await setLabel('first');
    history.undo();

    graph.updatePlugin({ key: 'history', beforeAddCommand: () => false });
    graph.updateNodeData([{ id: 'b', data: { label: 'ignored' } }]);
    await graph.draw();

    expect(history.canRedo()).toBe(true);
  });

  it('keeps the undone commands when the creation of an edge is canceled', async () => {
    graph.setBehaviors([{ type: 'create-edge', trigger: 'click' }]);
    await setLabel('first');
    history.undo();

    graph.emit(NodeEvent.CLICK, { target: { id: 'a' }, targetType: 'node' });
    graph.emit(CanvasEvent.CLICK, { target: {}, targetType: 'canvas' });
    await new Promise((resolve) => setTimeout(resolve));

    history.redo();
    expect(getLabel()).toBe('first');
  });
});
