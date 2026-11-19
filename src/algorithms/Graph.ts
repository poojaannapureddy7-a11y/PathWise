import { GraphNode, GraphEdge, GeoPoint } from '../utils/types.ts';
import { haversineDistanceKm } from '../utils/geoUtils.ts';

export class Graph {
  private nodes: Map<string, GraphNode> = new Map();
  private adjacencyList: Map<string, GraphEdge[]> = new Map();

  constructor() {
    this.nodes = new Map();
    this.adjacencyList = new Map();
  }

  public addNode(node: GraphNode): void {
    this.nodes.set(node.id, { ...node });
    if (!this.adjacencyList.has(node.id)) {
      this.adjacencyList.set(node.id, []);
    }
  }

  public addEdge(edge: GraphEdge, bidirectional: boolean = true): void {
    if (!this.nodes.has(edge.from) || !this.nodes.has(edge.to)) {
      console.warn(`Edge connects unknown nodes: ${edge.from} -> ${edge.to}`);
      return;
    }

    const fromEdges = this.adjacencyList.get(edge.from) || [];
    // Replace if already exists or add
    const existingIdx = fromEdges.findIndex(e => e.to === edge.to);
    if (existingIdx >= 0) {
      fromEdges[existingIdx] = edge;
    } else {
      fromEdges.push(edge);
    }
    this.adjacencyList.set(edge.from, fromEdges);

    if (bidirectional) {
      const reverseEdge: GraphEdge = {
        ...edge,
        from: edge.to,
        to: edge.from,
        coordinates: edge.coordinates ? [...edge.coordinates].reverse() : undefined,
      };
      const toEdges = this.adjacencyList.get(edge.to) || [];
      const revExistingIdx = toEdges.findIndex(e => e.to === edge.from);
      if (revExistingIdx >= 0) {
        toEdges[revExistingIdx] = reverseEdge;
      } else {
        toEdges.push(reverseEdge);
      }
      this.adjacencyList.set(edge.to, toEdges);
    }
  }

  public getNode(id: string): GraphNode | undefined {
    return this.nodes.get(id);
  }

  public getAllNodes(): GraphNode[] {
    return Array.from(this.nodes.values());
  }

  public getAllEdges(): GraphEdge[] {
    const edges: GraphEdge[] = [];
    const seen = new Set<string>();

    for (const [from, edgeList] of this.adjacencyList.entries()) {
      for (const edge of edgeList) {
        const key = [from, edge.to].sort().join('--');
        if (!seen.has(key)) {
          seen.add(key);
          edges.push(edge);
        }
      }
    }
    return edges;
  }

  public getNeighbors(nodeId: string): GraphEdge[] {
    return this.adjacencyList.get(nodeId) || [];
  }

  public getEdge(fromId: string, toId: string): GraphEdge | undefined {
    const edges = this.adjacencyList.get(fromId);
    if (!edges) return undefined;
    return edges.find(e => e.to === toId);
  }

  public findNearestNode(point: GeoPoint, maxDistanceKm: number = 25): { node: GraphNode; distanceKm: number } | null {
    let nearest: GraphNode | null = null;
    let minDistance = Infinity;

    for (const node of this.nodes.values()) {
      const dist = haversineDistanceKm(point, { lat: node.lat, lng: node.lng });
      if (dist < minDistance && dist <= maxDistanceKm) {
        minDistance = dist;
        nearest = node;
      }
    }

    if (!nearest) return null;
    return { node: nearest, distanceKm: minDistance };
  }

  public findKNearestNodes(point: GeoPoint, k: number = 3): { node: GraphNode; distanceKm: number }[] {
    const list: { node: GraphNode; distanceKm: number }[] = [];

    for (const node of this.nodes.values()) {
      const dist = haversineDistanceKm(point, { lat: node.lat, lng: node.lng });
      list.push({ node, distanceKm: dist });
    }

    list.sort((a, b) => a.distanceKm - b.distanceKm);
    return list.slice(0, k);
  }

  public size(): { nodeCount: number; edgeCount: number } {
    return {
      nodeCount: this.nodes.size,
      edgeCount: this.getAllEdges().length,
    };
  }

  public clone(): Graph {
    const newGraph = new Graph();
    for (const node of this.nodes.values()) {
      newGraph.addNode({ ...node });
    }
    for (const edges of this.adjacencyList.values()) {
      for (const edge of edges) {
        newGraph.addEdge(
          {
            ...edge,
            coordinates: edge.coordinates ? [...edge.coordinates] : undefined,
            allowedModes: edge.allowedModes ? [...edge.allowedModes] : undefined,
            transitInfo: edge.transitInfo ? { ...edge.transitInfo } : undefined,
          },
          false
        );
      }
    }
    return newGraph;
  }
}
