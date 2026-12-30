import type { Contextmenu, IElementEvent } from '@/src';
import { NodeEvent } from '@/src';
import { pluginContextmenu } from '@@/demos';
import { createDemoGraph, sleep } from '@@/utils';

describe('plugin contextmenu', () => {
  it('ignores an older result and does not reopen after hide', async () => {
    const graph = await createDemoGraph(pluginContextmenu);
    const container = graph.getCanvas().getContainer()!;
    document.body.appendChild(container);
    try {
      const menu = graph.getPluginInstance<Contextmenu>('contextmenu');
      const el = container.querySelector<HTMLElement>('.g6-contextmenu')!;
      const first = { target: { id: '1' }, targetType: 'node', client: { x: 10, y: 10 } } as IElementEvent;
      const second = { ...first, target: { id: '2' } } as IElementEvent;
      const onClick = jest.fn();
      const getItems = jest.fn().mockResolvedValue([{ name: 'latest', value: '2' }]);
      menu.update({ getItems, onClick });

      const pending = menu.show(first);
      menu.hide();
      await pending;
      expect(el.style.display).toBe('none');

      const outdated = menu.show(first);
      menu.update({ offset: [0, 0] });
      await outdated;
      expect(el.style.display).toBe('none');

      let release!: () => void;
      getItems.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            release = () => resolve([{ name: 'stale', value: '1' }]);
          }),
      );
      const earlier = menu.show(first);
      await menu.show(second);
      release();
      await earlier;
      expect(el.textContent).toContain('latest');
      el.querySelector<HTMLElement>('.g6-contextmenu-li')!.click();
      expect(onClick).toHaveBeenCalledWith('2', expect.anything(), second.target);
    } finally {
      graph.destroy();
      container.remove();
    }
  });

  it('stops wheel events at the menu after initialization and updates', async () => {
    const graph = await createDemoGraph(pluginContextmenu);
    try {
      const menu = graph.getPluginInstance<Contextmenu>('contextmenu');
      const container = graph.getCanvas().getContainer()!;
      const el = container.querySelector<HTMLElement>('.g6-contextmenu')!;
      const listener = jest.fn();
      container.addEventListener('wheel', listener);
      el.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
      menu.update({ offset: [0, 0] });
      el.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
      expect(listener).not.toHaveBeenCalled();
      container.removeEventListener('wheel', listener);
    } finally {
      graph.destroy();
    }
  });

  it('contextmenu', async () => {
    const graph = await createDemoGraph(pluginContextmenu);
    const onClick = jest.fn();
    graph.updatePlugin({ key: 'contextmenu', onClick });

    const container = graph.getCanvas().getContainer()!;
    document.body.appendChild(container);

    const el = container.querySelector('.g6-contextmenu') as HTMLDivElement;

    const $dom = container.querySelector('.g6-contextmenu');
    expect($dom).toBeTruthy();
    expect($dom?.classList.contains('custom-class-name')).toBeTruthy();

    expect(el.querySelector('.g6-contextmenu-li')).toBeFalsy();

    const emit = () => {
      graph.emit(NodeEvent.CONTEXT_MENU, {
        target: { id: '1' },
        targetType: 'node',
        client: {
          x: 100,
          y: 100,
        },
      });
    };

    emit();

    await sleep(100);
    expect(el.querySelector('.g6-contextmenu-ul')).toBeTruthy();
    expect(el.querySelectorAll('.g6-contextmenu-li').length).toBe(2);

    el.querySelector<HTMLElement>('.g6-contextmenu-li')!.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container.querySelector<HTMLDivElement>('.g6-contextmenu')!.style.display).toBe('none');

    emit();

    await sleep(100);
    expect(container.querySelector<HTMLDivElement>('.g6-contextmenu')!.style.display).toBe('block');
    // Clicking another menu should only dismiss this one.
    const otherMenu = document.body.appendChild(el.cloneNode(true) as HTMLElement);
    otherMenu.querySelector<HTMLElement>('.g6-contextmenu-li')!.click();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(el.style.display).toBe('none');

    otherMenu.remove();
    graph.destroy();
    container.remove();
  });
});
