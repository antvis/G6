import type { Graph, History } from '@/src';
import { HistoryEvent } from '@/src';
import { createGraph } from '@@/utils';

describe('history.undoAndCancel', () => {
  let graph: Graph;
  let history: History;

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

  it('removes an added node and edge without recording a redo', async () => {
    graph.addData({ nodes: [{ id: 'c' }], edges: [{ id: 'ac', source: 'a', target: 'c' }] });
    await graph.draw();

    history.undoAndCancel();

    expect(graph.getNodeData().map((node) => node.id)).toEqual(['a', 'b']);
    expect(graph.getEdgeData()).toEqual([]);
    expect(history.canUndo()).toBe(false);
    expect(history.canRedo()).toBe(false);
  });

  it('restores deleted data', async () => {
    graph.removeNodeData(['a']);
    await graph.draw();

    history.undoAndCancel();

    expect(graph.getNodeData('a').data?.label).toBe('original');
    expect(history.canRedo()).toBe(false);
  });

  it('reverts only the last edit and clears pending redos before notifying listeners', async () => {
    for (const label of ['first', 'second', 'third']) {
      graph.updateNodeData([{ id: 'a', data: { label } }]);
      await graph.draw();
    }
    history.undo();
    expect(history.canRedo()).toBe(true);
    const canceled = jest.fn(() => [graph.getNodeData('a').data?.label, history.canRedo()]);
    history.on(HistoryEvent.CANCEL, canceled);

    history.undoAndCancel();

    expect(canceled).toHaveBeenCalledTimes(1);
    expect(canceled).toHaveReturnedWith(['first', false]);
    history.undo();
    expect(graph.getNodeData('a').data?.label).toBe('original');
  });
});
