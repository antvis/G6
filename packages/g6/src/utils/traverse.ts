export type HierarchyStructure<T> = T & {
  children?: HierarchyStructure<T>[];
};

/**
 * <zh/> 执行深度优先遍历
 *
 * <en/> perform depth first traversal
 * @param node - <zh/> 起始节点 | <en/> start node
 * @param visitor - <zh/> 访问节点函数 | <en/> visitor function
 * @param navigator - <zh/> 获取子节点函数 | <en/> get children function
 * @param mode - <zh/> 访问模式，BT: 自底向上访问，TB: 自顶向下访问 | <en/> traverse mode, BT: bottom to top, TB: top to bottom
 * @param depth - <zh/> 当前深度 | <en/> current depth
 */
export function dfs<N>(
  node: N,
  visitor: (node: N, depth: number) => void,
  navigator: (node: N) => N[] | undefined,
  mode: 'BT' | 'TB',
  depth: number = 0,
) {
  // Keep a cursor per ancestor so siblings are visited in their original order.
  const stack: { node: N; children: N[]; next: number }[] = [];
  function enter(current: N) {
    if (mode === 'TB') visitor(current, depth + stack.length);
    stack.push({ node: current, children: navigator(current) ?? [], next: 0 });
  }

  enter(node);
  while (stack.length) {
    const frame = stack[stack.length - 1];
    if (frame.next < frame.children.length) {
      enter(frame.children[frame.next++]);
    } else {
      stack.pop();
      if (mode === 'BT') visitor(frame.node, depth + stack.length);
    }
  }
}

/**
 * <zh/> 执行广度优先遍历
 *
 * <en/> perform breadth first traversal
 * @param node - <zh/> 起始节点 | <en/> start node
 * @param visitor - <zh/> 访问节点函数 | <en/> visitor function
 * @param navigator - <zh/> 获取子节点函数 | <en/> get children function
 */
export function bfs<N>(node: N, visitor: (node: N, depth: number) => void, navigator: (node: N) => N[] | undefined) {
  let level = [node];
  let depth = 0;
  while (level.length) {
    const next: N[] = [];
    for (const current of level) {
      visitor(current, depth);
      const children = navigator(current);
      if (!children) continue;
      for (const child of children) next.push(child);
    }
    level = next;
    depth++;
  }
}
