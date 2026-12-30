import type { NodeData } from '@/src';
import { Graph, NodeEvent } from '@/src';
import { createGraphCanvas, sleep } from '@@/utils';

// jsdom 没有实现 PointerEvent / jsdom does not implement PointerEvent
class MockPointerEvent extends MouseEvent {
  public pointerId = 1;
  public pointerType = 'mouse';
  public isPrimary = true;
}

describe('bug: release the pointer after dragging a html node', () => {
  const nativePointerEvent = globalThis.PointerEvent;
  let container: HTMLDivElement;
  let outside: HTMLDivElement;
  let graph: Graph;

  const getNodeDOM = (id: string) => container.querySelector<HTMLElement>(`.${id}`)!;

  const startDrag = async (id: string) => {
    const dom = getNodeDOM(id);
    fire(dom, 'pointerdown', 100, 100);
    // 超过触发拖拽的时间阈值 / Exceed the time threshold of drag start
    await sleep(150);
    fire(dom, 'pointermove', 120, 120);
  };

  const fire = (target: EventTarget, type: string, x: number, y: number) =>
    target.dispatchEvent(
      new PointerEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y }),
    );

  beforeEach(async () => {
    globalThis.PointerEvent = MockPointerEvent as unknown as typeof PointerEvent;
    container = document.body.appendChild(document.createElement('div'));
    outside = document.body.appendChild(document.createElement('div'));

    graph = new Graph({
      container: createGraphCanvas(container, 500, 500, 'canvas'),
      animation: false,
      data: {
        nodes: [
          { id: 'html-1', style: { x: 100, y: 100 } },
          { id: 'html-2', style: { x: 100, y: 300 } },
        ],
      },
      node: { type: 'html', style: { size: [100, 50], innerHTML: (d: NodeData) => `<div class="${d.id}"></div>` } },
      behaviors: ['drag-element'],
    });
    await graph.render();
  });

  afterEach(() => {
    graph.destroy();
    container.remove();
    outside.remove();
    globalThis.PointerEvent = nativePointerEvent;
  });

  it('ends the drag when released outside the canvas', async () => {
    const dragStart = jest.fn();
    const dragEnd = jest.fn();
    graph.on(NodeEvent.DRAG_START, dragStart);
    graph.on(NodeEvent.DRAG_END, dragEnd);

    await startDrag('html-1');
    fire(outside, 'pointermove', 600, 100);
    expect(dragStart).toHaveBeenCalledTimes(1);

    fire(outside, 'pointerup', 600, 100);
    expect(dragEnd).toHaveBeenCalledTimes(1);

    const position = graph.getElementPosition('html-1');
    fire(getNodeDOM('html-1'), 'pointermove', 200, 200);
    expect(graph.getElementPosition('html-1')).toEqual(position);
  });

  it('ends the drag when released on another html node', async () => {
    const dragEnd = jest.fn();
    graph.on(NodeEvent.DRAG_END, dragEnd);

    await startDrag('html-1');
    fire(getNodeDOM('html-2'), 'pointermove', 100, 300);
    fire(getNodeDOM('html-2'), 'pointerup', 100, 300);

    expect(dragEnd).toHaveBeenCalledTimes(1);
  });

  it('still triggers click on the html node', () => {
    const click = jest.fn();
    graph.on(NodeEvent.CLICK, click);

    const dom = getNodeDOM('html-1');
    for (let i = 1; i <= 2; i++) {
      fire(dom, 'pointermove', 100, 100);
      fire(dom, 'pointerdown', 100, 100);
      fire(dom, 'pointerup', 100, 100);
      expect(click).toHaveBeenCalledTimes(i);
      expect(click.mock.calls[i - 1][0].target.id).toBe('html-1');
    }
  });
});
