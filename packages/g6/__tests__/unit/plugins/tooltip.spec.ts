import type { Tooltip } from '@/src';
import { CanvasEvent, Graph, NodeEvent } from '@/src';
import { pluginTooltipAsync, pluginTooltipEnable } from '@@/demos';
import { createDemoGraph } from '@@/utils';

const createEnterableTooltipGraph = async (options: {
  trigger: 'hover' | 'click';
  enterable: boolean;
  onOpenChange?: (open: boolean) => void;
}) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const graph = new Graph({
    container,
    width: 500,
    height: 500,
    animation: false,
    data: {
      nodes: [
        { id: 'node1', style: { x: 100, y: 100 } },
        { id: 'node2', style: { x: 250, y: 100 } },
      ],
    },
    plugins: [
      {
        key: 'tooltip',
        type: 'tooltip',
        trigger: options.trigger,
        enterable: options.enterable,
        onOpenChange: options.onOpenChange ?? jest.fn(),
        getContent: async () => '<button id="tooltip-action">Action</button>',
      },
    ],
  });
  await graph.render();
  return { graph, container };
};

const mockTooltipRect = (el: HTMLElement, rect = { x: 110, y: 110, width: 120, height: 60 }) => {
  jest.spyOn(el, 'getBoundingClientRect').mockReturnValue({
    ...rect,
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
    toJSON: () => rect,
  });
};

describe('plugin tooltip', () => {
  it('enable', async () => {
    const graph = await createDemoGraph(pluginTooltipEnable);
    const container = graph.getCanvas().getContainer()!;
    const el = container.querySelector('.tooltip') as HTMLDivElement;
    const plugin = graph.getPluginInstance<Tooltip>('tooltip');

    await plugin.showById('node3');
    expect(el.style.visibility).toBe('hidden');

    await plugin.showById('node1');
    expect(el.style.visibility).toBe('visible');

    graph.destroy();
  });

  it('get content null', async () => {
    const graph = await createDemoGraph(pluginTooltipEnable);
    const container = graph.getCanvas().getContainer()!;
    const el = container.querySelector('.tooltip') as HTMLDivElement;
    const plugin = graph.getPluginInstance<Tooltip>('tooltip');

    await plugin.showById('node2');
    expect(el.style.visibility).toBe('hidden');

    graph.destroy();
  });

  it('get content async', async () => {
    const graph = await createDemoGraph(pluginTooltipAsync);
    const container = graph.getCanvas().getContainer()!;
    const el = container.querySelector('.tooltip') as HTMLDivElement;
    const plugin = graph.getPluginInstance<Tooltip>('tooltip');

    await plugin.showById('node1');
    expect(el.style.visibility).toBe('visible');
    expect(el.innerHTML).toBe('get content async test');

    graph.destroy();
  });

  describe('enterable', () => {
    afterEach(() => {
      jest.useRealTimers();
      jest.restoreAllMocks();
    });

    it('keeps hover tooltip open when moving across the gap into the tooltip element', async () => {
      jest.useFakeTimers();
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'hover',
        enterable: true,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      const plugin = graph.getPluginInstance<Tooltip>('tooltip');
      mockTooltipRect(el);

      graph.emit(NodeEvent.POINTER_OVER, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      await Promise.resolve();
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).toHaveBeenLastCalledWith(true);

      // Moving off the node into the gap between node and tooltip must not immediately close it.
      graph.emit(CanvasEvent.POINTER_MOVE, { client: { x: 105, y: 105 } });
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBe('node1');

      // Entering the tooltip element cancels the scheduled hide and allows clicking inside it.
      el.dispatchEvent(new Event('pointerenter'));
      jest.advanceTimersByTime(300);
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBe('node1');

      const btn = el.querySelector('#tooltip-action') as HTMLButtonElement;
      const onBtnClick = jest.fn();
      btn.addEventListener('click', onBtnClick);
      btn.click();
      expect(onBtnClick).toHaveBeenCalledTimes(1);

      // Leaving the tooltip element hides it after the delay.
      el.dispatchEvent(new Event('pointerleave'));
      jest.advanceTimersByTime(300);
      expect(el.style.visibility).toBe('hidden');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBeNull();

      graph.destroy();
      container.remove();
    });

    it('hides enterable hover tooltip after delay when pointer leaves to empty canvas', async () => {
      jest.useFakeTimers();
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'hover',
        enterable: true,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      const plugin = graph.getPluginInstance<Tooltip>('tooltip');
      mockTooltipRect(el);

      graph.emit(NodeEvent.POINTER_OVER, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      await Promise.resolve();
      expect(el.style.visibility).toBe('visible');

      graph.emit(CanvasEvent.POINTER_MOVE, { client: { x: 400, y: 400 } });
      expect(el.style.visibility).toBe('visible');

      jest.advanceTimersByTime(300);
      expect(el.style.visibility).toBe('hidden');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBeNull();

      graph.destroy();
      container.remove();
    });

    it('cancels pending hide when moving back onto the current node', async () => {
      jest.useFakeTimers();
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'hover',
        enterable: true,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      mockTooltipRect(el);

      graph.emit(NodeEvent.POINTER_OVER, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      await Promise.resolve();

      graph.emit(CanvasEvent.POINTER_MOVE, { client: { x: 105, y: 105 } });
      graph.emit(NodeEvent.POINTER_MOVE, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      jest.advanceTimersByTime(300);

      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);

      graph.destroy();
      container.remove();
    });

    it('immediately hides non-enterable hover tooltip on canvas pointermove', async () => {
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'hover',
        enterable: false,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      const plugin = graph.getPluginInstance<Tooltip>('tooltip');
      mockTooltipRect(el);

      graph.emit(NodeEvent.POINTER_OVER, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      await Promise.resolve();
      expect(el.style.visibility).toBe('visible');

      graph.emit(CanvasEvent.POINTER_MOVE, { client: { x: 105, y: 105 } });
      expect(el.style.visibility).toBe('hidden');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBeNull();

      graph.destroy();
      container.remove();
    });

    it('keeps enterable click tooltip open when canvas:click occurs inside tooltip and hides outside', async () => {
      jest.useFakeTimers();
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'click',
        enterable: true,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      const plugin = graph.getPluginInstance<Tooltip>('tooltip');
      mockTooltipRect(el);

      graph.emit(NodeEvent.CLICK, { target: { id: 'node1' }, client: { x: 100, y: 100 } });
      await Promise.resolve();
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).toHaveBeenLastCalledWith(true);

      // Clicking inside the tooltip bounds must keep tooltip open and preserve plugin state.
      graph.emit(CanvasEvent.CLICK, { client: { x: 140, y: 130 } });
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBe('node1');

      // Leaving the tooltip in click mode must not auto-hide it.
      el.dispatchEvent(new Event('pointerenter'));
      el.dispatchEvent(new Event('pointerleave'));
      jest.advanceTimersByTime(300);
      expect(el.style.visibility).toBe('visible');
      expect(onOpenChange).not.toHaveBeenCalledWith(false);

      // Clicking outside the tooltip hides it immediately.
      graph.emit(CanvasEvent.CLICK, { client: { x: 400, y: 400 } });
      expect(el.style.visibility).toBe('hidden');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBeNull();

      graph.destroy();
      container.remove();
    });

    it('force hides enterable tooltip on external hide() even when tooltip covers (0, 0)', async () => {
      const onOpenChange = jest.fn();
      const { graph, container } = await createEnterableTooltipGraph({
        trigger: 'click',
        enterable: true,
        onOpenChange,
      });
      const el = container.querySelector('.tooltip') as HTMLDivElement;
      const plugin = graph.getPluginInstance<Tooltip>('tooltip');
      // Default jsdom rect is { x: 0, y: 0, width: 0, height: 0 }.

      await plugin.showById('node1');
      expect(el.style.visibility).toBe('visible');

      plugin.hide();
      expect(el.style.visibility).toBe('hidden');
      expect(onOpenChange).toHaveBeenLastCalledWith(false);
      // @ts-expect-error access private property
      expect(plugin.currentTarget).toBeNull();

      graph.destroy();
      container.remove();
    });
  });
});
