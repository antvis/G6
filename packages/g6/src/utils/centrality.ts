import { pageRank } from '@antv/algorithm';
import type { EdgeData, GraphData } from '../spec';
import type { EdgeDirection, ID, NodeCentralityOptions } from '../types';
import { idOf } from './id';
import { format } from './print';

export type CentralityResult = Map<ID, number>;

export const getNodeCentralities = (
  graphData: GraphData,
  getRelatedEdgesData: (id: ID, direction?: EdgeDirection) => EdgeData[],
  centrality: NodeCentralityOptions,
) => {
  switch (centrality.type) {
    case 'degree': {
      const centralityResult = new Map<ID, number>();
      graphData.nodes?.forEach((node) => {
        const degree = getRelatedEdgesData(idOf(node), centrality.direction).length;
        centralityResult.set(idOf(node), degree);
      });
      return centralityResult;
    }
    case 'betweenness':
      return computeNodeBetweennessCentrality(graphData, centrality.directed, centrality.weightPropertyName);
    case 'closeness':
      return computeNodeClosenessCentrality(graphData, centrality.directed, centrality.weightPropertyName);
    case 'eigenvector':
      return computeNodeEigenvectorCentrality(graphData, centrality.directed);
    case 'pagerank':
      return computeNodePageRankCentrality(graphData, centrality.epsilon, centrality.linkProb);
    default:
      return initCentralityResult(graphData);
  }
};

export const initCentralityResult = (graphData: GraphData): CentralityResult => {
  const centralityResult = new Map<ID, number>();
  graphData.nodes?.forEach((node) => {
    centralityResult.set(idOf(node), 0);
  });
  return centralityResult;
};

type ShortestPaths = {
  /** <zh/> 源节点到各节点的最短路径长度 | <en/> Shortest path length from the source to each node */
  lengths: number[];
  /** <zh/> 各节点在最短路径上的前驱节点，平行边会重复出现 | <en/> Predecessors of each node on the shortest paths, repeated for parallel edges */
  prevs: number[][];
  /** <zh/> 可达节点，前驱节点总是排在前面 | <en/> Reachable nodes, predecessors always come first */
  order: number[];
};

/**
 * <zh/> 创建单源最短路径搜索函数，节点以其在 `graphData.nodes` 中的下标表示
 *
 * <en/> Create a single-source shortest path search, nodes are represented by their index in `graphData.nodes`
 * @remarks
 * <zh/> 对权重的处理（包括零、负数和非数字权重）与 `@antv/algorithm` 的 `findShortestPath` 一致，但一次搜索即可得到到所有节点的结果，并且不展开所有路径
 *
 * <en/> Weights (including zero, negative and non-numeric ones) are treated like `findShortestPath` of `@antv/algorithm` does, but one search covers all targets and the paths are not enumerated
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param directed - <zh/> 是否为有向图 | <en/>Whether the graph is directed
 * @param weightPropertyName - <zh/> 边的权重属性名 | <en/>The weight property name of the edge
 * @returns <zh/> 搜索函数 | <en/>The search function
 */
const createShortestPathSearch = (graphData: GraphData, directed?: boolean, weightPropertyName?: string) => {
  const { nodes = [], edges = [] } = graphData;
  const indexes = new Map(nodes.map((node, index) => [idOf(node), index]));
  const neighbors: { node: number; weight: number }[][] = nodes.map(() => []);

  edges.forEach((edge) => {
    const source = indexes.get(edge.source);
    const target = indexes.get(edge.target);
    if (source === undefined || target === undefined) return;
    const weight = ((weightPropertyName && edge[weightPropertyName]) || 1) as number;
    neighbors[source].push({ node: target, weight });
    if (!directed && source !== target) neighbors[target].push({ node: source, weight });
  });

  return (source: number): ShortestPaths => {
    const lengths: number[] = Array(nodes.length).fill(Infinity);
    const prevs: number[][] = Array(nodes.length);
    const order: number[] = [];
    lengths[source] = 0;

    const relax = (current: number) => {
      neighbors[current].forEach(({ node, weight }) => {
        if (lengths[node] > lengths[current] + weight) {
          lengths[node] = lengths[current] + weight;
          prevs[node] = [current];
          if (!weightPropertyName) order.push(node);
        } else if (lengths[node] === lengths[current] + weight) {
          prevs[node].push(current);
        }
      });
    };

    // 无权图：广度优先搜索，发现顺序即为长度递增的顺序
    // Unweighted: breadth-first search, nodes are discovered in ascending order of length
    if (!weightPropertyName) {
      order.push(source);
      for (const node of order) relax(node);
      return { lengths, prevs, order };
    }

    // 有权图：Dijkstra，长度相同时取下标最大的节点
    // Weighted: Dijkstra, the node with the largest index wins a tie
    const visited: boolean[] = Array(nodes.length).fill(false);
    for (let i = 0; i < nodes.length; i++) {
      let nearest = -1;
      let minLength = Infinity;
      for (let j = 0; j < nodes.length; j++) {
        if (!visited[j] && lengths[j] <= minLength) {
          minLength = lengths[j];
          nearest = j;
        }
      }
      visited[nearest] = true;
      if (lengths[nearest] !== Infinity) relax(nearest);
    }

    // 负权重可能更新已访问的节点，因此沿前驱节点排序，而不是使用访问顺序
    // Negative weights may update visited nodes, so sort along the predecessors instead of using the visiting order
    prevs[source] = [];
    const sorted: boolean[] = Array(nodes.length).fill(false);
    const sort = (node: number) => {
      if (sorted[node]) return;
      prevs[node].forEach(sort);
      sorted[node] = true;
      order.push(node);
    };
    nodes.forEach((_, node) => lengths[node] !== Infinity && sort(node));
    return { lengths, prevs, order };
  };
};

/**
 * <zh/> 计算图中每个节点的中介中心性
 *
 * <en/> Calculate the betweenness centrality for each node in the graph
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param directed - <zh/> 是否为有向图 | <en/>Whether the graph is directed
 * @param weightPropertyName - <zh/> 边的权重属性名 | <en/>The weight property name of the edge
 * @returns <zh/> 每个节点的中介中心性值 | <en/>The betweenness centrality for each node
 */
export const computeNodeBetweennessCentrality = (
  graphData: GraphData,
  directed?: boolean,
  weightPropertyName?: string,
): CentralityResult => {
  const centralityResult = initCentralityResult(graphData);
  const { nodes = [] } = graphData;
  const search = createShortestPathSearch(graphData, directed, weightPropertyName);
  nodes.forEach((_, source) => {
    const { prevs, order } = search(source);
    // 与之前一致：存在不可达节点时抛出错误
    // Same as before: throw when a node is unreachable
    if (order.length < nodes.length) {
      throw new TypeError(format('Betweenness centrality requires every node to be reachable from all other nodes.'));
    }

    // Brandes: https://doi.org/10.1080/0022250X.2001.9990249
    const pathCounts: number[] = Array(nodes.length).fill(0);
    const dependencies: number[] = Array(nodes.length).fill(0);
    pathCounts[source] = 1;
    order.slice(1).forEach((node) => prevs[node].forEach((prev) => (pathCounts[node] += pathCounts[prev])));
    order
      .slice(1)
      .reverse()
      .forEach((node) => {
        const id = idOf(nodes[node]);
        centralityResult.set(id, centralityResult.get(id)! + dependencies[node]);
        prevs[node].forEach((prev) => {
          dependencies[prev] += (pathCounts[prev] / pathCounts[node]) * (1 + dependencies[node]);
        });
      });
  });
  return centralityResult;
};

/**
 * <zh/> 计算图中每个节点的接近中心性
 *
 * <en/> Calculate the closeness centrality for each node in the graph
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param directed - <zh/> 是否为有向图 | <en/>Whether the graph is directed
 * @param weightPropertyName - <zh/> 边的权重属性名 | <en/>The weight property name of the edge
 * @returns <zh/> 每个节点的接近中心性值 | <en/>The closeness centrality for each node
 */
export const computeNodeClosenessCentrality = (
  graphData: GraphData,
  directed?: boolean,
  weightPropertyName?: string,
): CentralityResult => {
  const centralityResult = new Map<ID, number>();
  const { nodes = [] } = graphData;
  const search = createShortestPathSearch(graphData, directed, weightPropertyName);
  nodes.forEach((node, source) => {
    const { lengths } = search(source);
    const totalLength = lengths.reduce((acc, length, target) => (target === source ? acc : acc + length), 0);
    centralityResult.set(idOf(node), 1 / totalLength);
  });
  return centralityResult;
};

/**
 * <zh/> 计算图中每个节点的 PageRank 中心性
 *
 * <en/> Calculate the PageRank centrality for each node in the graph
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param epsilon - <zh/> PageRank 算法的收敛容差 | <en/>The convergence tolerance of the PageRank algorithm
 * @param linkProb - <zh/> PageRank 算法的阻尼系数，指任意时刻，用户访问到某节点后继续访问该节点链接的下一个节点的概率，经验值 0.85 | <en/>The damping factor of the PageRank algorithm, which refers to the probability that a user will continue to visit the next node linked to a node at any time, with an empirical value of 0.85
 * @returns <zh/> 每个节点的 PageRank 中心性值 | <en/>The PageRank centrality for each node
 */
export const computeNodePageRankCentrality = (
  graphData: GraphData,
  epsilon?: number,
  linkProb?: number,
): CentralityResult => {
  const centralityResult = new Map<ID, number>();
  const data = pageRank(graphData, epsilon, linkProb);
  graphData.nodes?.forEach((node) => {
    centralityResult.set(idOf(node), data[idOf(node)]);
  });
  return centralityResult;
};

/**
 * <zh/> 计算图中每个节点的特征向量中心性
 *
 * <en/> Calculate the eigenvector centrality for each node in the graph.
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param directed - <zh/> 是否为有向图 | <en/>Whether the graph is directed
 * @returns 每个节点的特征向量中心性值 The eigenvector centrality for each node.
 */
export const computeNodeEigenvectorCentrality = (graphData: GraphData, directed?: boolean): CentralityResult => {
  const { nodes = [] } = graphData;
  const adjacencyMatrix = createAdjacencyMatrix(graphData, directed);
  const eigenvector = powerIteration(adjacencyMatrix, nodes.length);

  const centralityResult = new Map<ID, number>();
  nodes.forEach((node, index) => {
    centralityResult.set(idOf(node), eigenvector[index]);
  });

  return centralityResult;
};

/**
 * <zh/> 创建图的邻接矩阵
 *
 * <en/> Create the adjacency matrix for the graph.
 * @param graphData - <zh/> 图数据 | <en/>Graph data
 * @param directed - <zh/> 是否为有向图 | <en/>Whether the graph is directed
 * @returns <zh/> 邻接矩阵 | <en/>The adjacency matrix
 */
export const createAdjacencyMatrix = (graphData: GraphData, directed?: boolean): number[][] => {
  const { nodes = [], edges = [] } = graphData;
  const matrix: number[][] = Array(nodes.length)
    .fill(null)
    .map(() => Array(nodes.length).fill(0));

  edges.forEach(({ source, target }) => {
    const uIndex = nodes.findIndex((node) => idOf(node) === source);
    const vIndex = nodes.findIndex((node) => idOf(node) === target);
    if (directed) {
      matrix[uIndex][vIndex] = 1;
    } else {
      matrix[uIndex][vIndex] = 1;
      matrix[vIndex][uIndex] = 1;
    }
  });

  return matrix;
};

/**
 * <zh/> 使用幂迭代法计算主特征向量
 *
 * <en/> Calculate the principal eigenvector using the power iteration method
 * @see https://en.wikipedia.org/wiki/Eigenvalues_and_eigenvectors
 * @param matrix - <zh/> 邻接矩阵 | <en/> The adjacency matrix
 * @param numNodes - <zh/> 节点数量 | <en/> The number of nodes
 * @param maxIterations - <zh/> 最大迭代次数 | <en/> The maximum number of iterations
 * @param tolerance - <zh/> 收敛容差 | <en/> The convergence tolerance
 * @returns <zh/> 主特征向量 | <en/> The principal eigenvector
 */
const powerIteration = (matrix: number[][], numNodes: number, maxIterations = 100, tolerance = 1e-6): number[] => {
  let eigenvector = Array(numNodes).fill(1);
  let diff = Infinity;

  for (let iter = 0; iter < maxIterations && diff > tolerance; iter++) {
    const newEigenvector = Array(numNodes).fill(0);

    // Iterate on (A + I): same principal eigenvector as A, but it does not
    // oscillate on bipartite graphs such as trees and stars.
    for (let i = 0; i < numNodes; i++) {
      newEigenvector[i] = eigenvector[i];
      for (let j = 0; j < numNodes; j++) {
        newEigenvector[i] += matrix[i][j] * eigenvector[j];
      }
    }

    const norm = Math.sqrt(newEigenvector.reduce((sum, val) => sum + val * val, 0));
    for (let i = 0; i < numNodes; i++) {
      newEigenvector[i] /= norm;
    }

    diff = Math.sqrt(newEigenvector.reduce((sum, val, index) => sum + (val - eigenvector[index]) ** 2, 0));
    eigenvector = newEigenvector;
  }

  return eigenvector;
};
