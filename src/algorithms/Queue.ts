/**
 * Custom FIFO Queue implementation in TypeScript.
 * Used by Breadth-First Search (BFS) for level-by-level graph traversal.
 * Uses a head-index pointer with lazy compaction for O(1) amortized enqueue and dequeue.
 */
export class Queue<T> {
  private items: T[] = [];
  private head: number = 0;

  public stats = {
    enqueueCount: 0,
    dequeueCount: 0,
    maxSize: 0,
  };

  public enqueue(item: T): void {
    this.items.push(item);
    this.stats.enqueueCount++;
    const currentSize = this.size();
    if (currentSize > this.stats.maxSize) {
      this.stats.maxSize = currentSize;
    }
  }

  public dequeue(): T | null {
    if (this.isEmpty()) return null;
    const item = this.items[this.head];
    this.head++;
    this.stats.dequeueCount++;

    // Compact underlying array occasionally to reclaim memory while preserving O(1) amortized cost
    if (this.head > 64 && this.head * 2 >= this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }

    return item;
  }

  public peek(): T | null {
    if (this.isEmpty()) return null;
    return this.items[this.head];
  }

  public size(): number {
    return this.items.length - this.head;
  }

  public isEmpty(): boolean {
    return this.size() === 0;
  }

  public toArray(): T[] {
    return this.items.slice(this.head);
  }

  public clear(): void {
    this.items = [];
    this.head = 0;
    this.stats = {
      enqueueCount: 0,
      dequeueCount: 0,
      maxSize: 0,
    };
  }
}
