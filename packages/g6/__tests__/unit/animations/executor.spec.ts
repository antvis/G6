import { executor } from '@/src/animations/executor';
import type { Element } from '@/src/types';
import { sleep } from '@@/utils/sleep';

describe('animation executor', () => {
  it.each([undefined, 'label'])('keeps the key animation when the primary shape is %s', async (shape) => {
    const primary = { pause: jest.fn(), finished: Promise.resolve() };
    let finishKey!: () => void;
    const finished = new Promise<void>((resolve) => {
      finishKey = resolve;
    });
    const key = { pause: jest.fn(), finished };
    const element = {
      animate: () => primary,
      getShape: (name: string) => ({ animate: () => (name === 'key' ? key : primary) }),
    } as unknown as Element;

    const animation = executor(
      element,
      [{ opacity: 0 }, { opacity: 1 }],
      [
        { shape, fields: ['opacity'] },
        { shape: 'key', fields: ['opacity'] },
      ],
    )!;

    animation.pause();
    expect(primary.pause).toHaveBeenCalledTimes(1);
    expect(key.pause).toHaveBeenCalledTimes(1);

    const done = jest.fn();
    const ready = animation.finished.then(done);
    await sleep(0);
    expect(done).not.toHaveBeenCalled();
    finishKey();
    await ready;
    expect(done).toHaveBeenCalledTimes(1);
  });
});
