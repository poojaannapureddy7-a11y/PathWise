/**
 * Custom Min Heap implementation in TypeScript.
 * Optimized for Dijkstra's Algorithm and Greedy Best-First Search.
 * Includes position tracking for O(log N) decreaseKey and telemetry counters.
 */

export interface HeapElement<T = any> {
  id: string;
  priority: number;
  data?: T;
}

export class MinHeap<T = any> {
  private heap: HeapElement<T>[] = [];
  private positionMap: Map<string, number> = new Map();

  // Metrics for academic DSA visualization
  public stats = {
    insertCount: 0,
    extractCount: 0,
    comparisonCount: 0,
    swapCount: 0,
    decreaseKeyCount: 0,
  };

  constructor() {
    this.heap = [];
    this.positionMap = new Map();
  }

  public size(): number {
    return this.heap.length;
  }

  public isEmpty(): boolean {
    return this.heap.length === 0;
  }

  public peek(): HeapElement<T> | null {
    return this.heap.length > 0 ? this.heap[0] : null;
  }

  public insert(element: HeapElement<T>): void {
    this.stats.insertCount++;
    this.heap.push(element);
    const index = this.heap.length - 1;
    this.positionMap.set(element.id, index);
    this.heapifyUp(index);
  }

  public extractMin(): HeapElement<T> | null {
    if (this.isEmpty()) return null;
    this.stats.extractCount++;

    const min = this.heap[0];
    this.positionMap.delete(min.id);

    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this.positionMap.set(last.id, 0);
      this.heapifyDown(0);
    }

    return min;
  }

  public decreaseKey(id: string, newPriority: number): boolean {
    const index = this.positionMap.get(id);
    if (index === undefined) return false;

    this.stats.decreaseKeyCount++;
    if (newPriority >= this.heap[index].priority) {
      return false; // only decreases
    }

    this.heap[index].priority = newPriority;
    this.heapifyUp(index);
    return true;
  }

  public has(id: string): boolean {
    return this.positionMap.has(id);
  }

  public getPriority(id: string): number | undefined {
    const index = this.positionMap.get(id);
    return index !== undefined ? this.heap[index].priority : undefined;
  }

  public toArray(): HeapElement<T>[] {
    return [...this.heap];
  }

  public clear(): void {
    this.heap = [];
    this.positionMap.clear();
    this.resetStats();
  }

  public resetStats(): void {
    this.stats = {
      insertCount: 0,
      extractCount: 0,
      comparisonCount: 0,
      swapCount: 0,
      decreaseKeyCount: 0,
    };
  }

  private heapifyUp(index: number): void {
    let current = index;
    while (current > 0) {
      const parent = Math.floor((current - 1) / 2);
      this.stats.comparisonCount++;

      if (this.heap[current].priority < this.heap[parent].priority) {
        this.swap(current, parent);
        current = parent;
      } else {
        break;
      }
    }
  }

  private heapifyDown(index: number): void {
    let current = index;
    const length = this.heap.length;

    while (true) {
      const leftChild = 2 * current + 1;
      const rightChild = 2 * current + 2;
      let smallest = current;

      if (leftChild < length) {
        this.stats.comparisonCount++;
        if (this.heap[leftChild].priority < this.heap[smallest].priority) {
          smallest = leftChild;
        }
      }

      if (rightChild < length) {
        this.stats.comparisonCount++;
        if (this.heap[rightChild].priority < this.heap[smallest].priority) {
          smallest = rightChild;
        }
      }

      if (smallest !== current) {
        this.swap(current, smallest);
        current = smallest;
      } else {
        break;
      }
    }
  }

  private swap(i: number, j: number): void {
    this.stats.swapCount++;
    const temp = this.heap[i];
    this.heap[i] = this.heap[j];
    this.heap[j] = temp;

    this.positionMap.set(this.heap[i].id, i);
    this.positionMap.set(this.heap[j].id, j);
  }
}
