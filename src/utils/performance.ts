// Performance utility functions for debouncing and throttling

/**
 * Debounce function - delays execution until after delay has passed since last call
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    timeoutId = setTimeout(() => {
      func(...args);
    }, delay);
  };
}

/**
 * Throttle function - limits execution to once per interval
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  let lastResult: ReturnType<T>;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      lastResult = func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
    return lastResult;
  };
}

/**
 * Debounced async function with cancellation support
 */
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(
  func: T,
  delay: number
): {
  execute: (...args: Parameters<T>) => Promise<ReturnType<T>>;
  cancel: () => void;
} {
  let timeoutId: NodeJS.Timeout | null = null;
  let resolvePromise: ((value: any) => void) | null = null;
  let rejectPromise: ((reason?: any) => void) | null = null;

  const execute = (...args: Parameters<T>): Promise<ReturnType<T>> => {
    return new Promise((resolve, reject) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        if (rejectPromise) {
          rejectPromise(new Error('Debounced function cancelled'));
        }
      }

      resolvePromise = resolve;
      rejectPromise = reject;

      timeoutId = setTimeout(async () => {
        try {
          const result = await func(...args);
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          timeoutId = null;
          resolvePromise = null;
          rejectPromise = null;
        }
      }, delay);
    });
  };

  const cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
      if (rejectPromise) {
        rejectPromise(new Error('Debounced function cancelled'));
        rejectPromise = null;
        resolvePromise = null;
      }
    }
  };

  return { execute, cancel };
}

/**
 * Request animation frame throttle for smooth animations
 */
export function rafThrottle<T extends (...args: any[]) => any>(func: T): (...args: Parameters<T>) => void {
  let rafId: number | null = null;

  return (...args: Parameters<T>) => {
    if (rafId) return;

    rafId = requestAnimationFrame(() => {
      func(...args);
      rafId = null;
    });
  };
}

/**
 * Batch DOM reads and writes for better performance
 */
export class DOMBatcher {
  private readQueue: Array<() => void> = [];
  private writeQueue: Array<() => void> = [];
  private scheduled = false;

  read(fn: () => void) {
    this.readQueue.push(fn);
    this.schedule();
  }

  write(fn: () => void) {
    this.writeQueue.push(fn);
    this.schedule();
  }

  private schedule() {
    if (this.scheduled) return;

    this.scheduled = true;
    requestAnimationFrame(() => {
      // Execute all reads first
      while (this.readQueue.length > 0) {
        const fn = this.readQueue.shift();
        if (fn) fn();
      }

      // Then execute all writes
      while (this.writeQueue.length > 0) {
        const fn = this.writeQueue.shift();
        if (fn) fn();
      }

      this.scheduled = false;
    });
  }
}

/**
 * Memoize expensive calculations
 */
export function memoize<T extends (...args: any[]) => any>(
  fn: T,
  getKey?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>();

  return ((...args: Parameters<T>) => {
    const key = getKey ? getKey(...args) : JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key);
    }

    const result = fn(...args);
    cache.set(key, result);
    return result;
  }) as T;
}

/**
 * Create a cached rect getter for DOM elements
 */
export function createRectCache() {
  const cache = new WeakMap<Element, { rect: DOMRect; timestamp: number }>();
  const CACHE_DURATION = 100; // ms

  return (element: Element): DOMRect => {
    const now = Date.now();
    const cached = cache.get(element);

    if (cached && (now - cached.timestamp) < CACHE_DURATION) {
      return cached.rect;
    }

    const rect = element.getBoundingClientRect();
    cache.set(element, { rect, timestamp: now });
    return rect;
  };
}

/**
 * Intersection observer for efficient visibility tracking
 */
export function createVisibilityTracker(
  callback: (entries: IntersectionObserverEntry[]) => void,
  options?: IntersectionObserverInit
) {
  const observer = new IntersectionObserver(callback, {
    threshold: 0.1,
    rootMargin: '50px',
    ...options,
  });

  return {
    observe: (element: Element) => observer.observe(element),
    unobserve: (element: Element) => observer.unobserve(element),
    disconnect: () => observer.disconnect(),
  };
}

/**
 * Performance timing utilities
 */
export class PerformanceTimer {
  private marks = new Map<string, number>();

  start(label: string) {
    this.marks.set(label, performance.now());
  }

  end(label: string): number {
    const start = this.marks.get(label);
    if (!start) {
      console.warn(`No start time found for label: ${label}`);
      return 0;
    }

    const duration = performance.now() - start;
    this.marks.delete(label);
    return duration;
  }

  measure(label: string, fn: () => void): number {
    this.start(label);
    fn();
    return this.end(label);
  }

  async measureAsync<T>(label: string, fn: () => Promise<T>): Promise<{ result: T; duration: number }> {
    this.start(label);
    const result = await fn();
    const duration = this.end(label);
    return { result, duration };
  }
}

/**
 * Create a global performance timer instance
 */
export const performanceTimer = new PerformanceTimer();

/**
 * Create a global DOM batcher instance
 */
export const domBatcher = new DOMBatcher();
