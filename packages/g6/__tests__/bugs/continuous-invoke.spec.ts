import { createGraph } from '@@/utils';

describe('bugs:continuous-invoke', () => {
  it('continuous invoke', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const graph = createGraph({});

    graph.destroy();
    await expect(graph.render()).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('The graph instance has been destroyed'));

    consoleError.mockRestore();
  });
});
