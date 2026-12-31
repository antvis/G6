import type { Fullscreen, Graph } from '@/src';
import { createGraph } from '@@/utils';

describe('plugin fullscreen', () => {
  let graph: Graph;
  let container: HTMLElement;
  let current: Element | null;
  const exitFullscreen = jest.fn();
  const onEnter = jest.fn();
  const onExit = jest.fn();

  function change(element: Element | null) {
    current = element;
    document.dispatchEvent(new Event('fullscreenchange'));
  }

  beforeEach(async () => {
    current = null;
    Object.defineProperties(document, {
      fullscreenElement: { configurable: true, get: () => current },
      fullscreenEnabled: { configurable: true, value: true },
      exitFullscreen: { configurable: true, value: exitFullscreen },
    });
    graph = createGraph({
      plugins: [{ type: 'fullscreen', key: 'fs', onEnter, onExit }],
    });
    await graph.render();
    container = graph.getCanvas().getContainer()!;
  });

  afterEach(() => {
    if (!graph.destroyed) graph.destroy();
    Reflect.deleteProperty(document, 'fullscreenElement');
    Reflect.deleteProperty(document, 'fullscreenEnabled');
    Reflect.deleteProperty(document, 'exitFullscreen');
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('only resizes and calls callbacks when its own container enters or exits', () => {
    const size = graph.getSize();
    const setSize = jest.spyOn(graph, 'setSize');
    jest.spyOn(graph, 'render').mockResolvedValue();
    const other = document.createElement('div');
    change(other);
    change(null);
    expect(setSize).not.toHaveBeenCalled();
    expect(onEnter).not.toHaveBeenCalled();
    expect(onExit).not.toHaveBeenCalled();

    change(container);
    change(container);
    expect(onEnter).toHaveBeenCalledTimes(1);
    change(other);
    change(null);
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(setSize).toHaveBeenCalledTimes(2);
    expect(setSize).toHaveBeenLastCalledWith(...size);
  });

  it('does not exit another element on exit or teardown', () => {
    current = document.createElement('div');
    graph.getPluginInstance<Fullscreen>('fs').exit();
    graph.destroy();
    expect(exitFullscreen).not.toHaveBeenCalled();
  });

  it('uses the owning container for keyboard shortcuts after an update', () => {
    const request = jest.fn().mockResolvedValue(undefined);
    container.requestFullscreen = request;
    graph.updatePlugin({ key: 'fs', trigger: { request: ['f'], exit: ['x'] } });
    graph.emit('keydown', { key: 'f' });
    expect(request).toHaveBeenCalledTimes(1);
    graph.emit('keyup', { key: 'f' });

    current = container;
    graph.emit('keydown', { key: 'x' });
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  });
});
