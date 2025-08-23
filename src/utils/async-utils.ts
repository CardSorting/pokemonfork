/**
 * Utility functions for robust async operations with timeouts and retry mechanisms
 */

export interface TimeoutOptions {
  timeoutMs: number;
  timeoutMessage?: string;
}

export interface RetryOptions {
  maxRetries: number;
  backoffMs?: number;
  maxBackoffMs?: number;
  exponential?: boolean;
}

export interface RobustAsyncOptions<T = unknown>
  extends Partial<TimeoutOptions>,
    Partial<RetryOptions> {
  fallback?: () => Promise<T>;
  onAttempt?: (attempt: number) => void;
  onTimeout?: () => void;
  onError?: (error: Error, attempt: number) => void;
}

/**
 * Add timeout to any promise
 */
export function withTimeout<T>(
  promise: Promise<T>,
  options: TimeoutOptions,
): Promise<T> {
  const {
    timeoutMs,
    timeoutMessage = `Operation timed out after ${timeoutMs}ms`,
  } = options;

  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs),
    ),
  ]);
}

/**
 * Retry a promise with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions & {
    onAttempt?: (attempt: number) => void;
    onError?: (error: Error, attempt: number) => void;
  },
): Promise<T> {
  const {
    maxRetries,
    backoffMs = 1000,
    maxBackoffMs = 10000,
    exponential = true,
    onAttempt,
    onError,
  } = options;

  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      onAttempt?.(attempt);
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      onError?.(lastError, attempt);

      if (attempt <= maxRetries) {
        const delay = exponential
          ? Math.min(backoffMs * Math.pow(2, attempt - 1), maxBackoffMs)
          : backoffMs;
        await sleep(delay);
      }
    }
  }

  throw lastError!;
}

/**
 * Execute async operation with timeout, retry, and fallback
 */
export async function robustAsync<T>(
  fn: () => Promise<T>,
  options: RobustAsyncOptions<T> = {},
): Promise<T> {
  const {
    timeoutMs = 30000,
    timeoutMessage,
    maxRetries = 2,
    backoffMs = 1000,
    maxBackoffMs = 5000,
    exponential = true,
    fallback,
    onAttempt,
    onTimeout,
    onError,
  } = options;

  try {
    return await withRetry(
      () => withTimeout(fn(), { timeoutMs, timeoutMessage }),
      {
        maxRetries,
        backoffMs,
        maxBackoffMs,
        exponential,
        onAttempt,
        onError: (error, attempt) => {
          if (error.message.includes('timed out')) {
            onTimeout?.();
          }
          onError?.(error, attempt);
        },
      },
    );
  } catch (error) {
    if (fallback) {
      console.warn('Main operation failed, using fallback:', error);
      return await fallback();
    }
    throw error;
  }
}

/**
 * Execute multiple promises in parallel with individual timeouts
 */
export async function parallelRobust<T>(
  tasks: Array<() => Promise<T>>,
  options: RobustAsyncOptions<T> = {},
): Promise<T[]> {
  const promises = tasks.map(task => robustAsync(task, options));
  return Promise.all(promises);
}

/**
 * Execute promises in parallel but settle all (don't fail fast)
 */
export async function parallelSettled<T>(
  tasks: Array<() => Promise<T>>,
  options: RobustAsyncOptions<T> = {},
): Promise<
  Array<{ status: 'fulfilled' | 'rejected'; value?: T; reason?: Error }>
> {
  const promises = tasks.map(async task => {
    try {
      const value = await robustAsync(task, options);
      return { status: 'fulfilled' as const, value };
    } catch (error) {
      return {
        status: 'rejected' as const,
        reason: error instanceof Error ? error : new Error(String(error)),
      };
    }
  });

  return Promise.all(promises);
}

/**
 * Simple sleep utility
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Race multiple operations, return first successful result
 */
export async function raceToSuccess<T>(
  tasks: Array<() => Promise<T>>,
  options: {
    timeoutMs?: number;
    minSuccessful?: number;
  } = {},
): Promise<T[]> {
  const { timeoutMs = 60000, minSuccessful = 1 } = options;

  return new Promise((resolve, reject) => {
    const results: T[] = [];
    const errors: Error[] = [];
    let completed = 0;

    const timeout = setTimeout(() => {
      reject(
        new Error(
          `Race timed out after ${timeoutMs}ms with ${results.length} successful results`,
        ),
      );
    }, timeoutMs);

    const checkCompletion = () => {
      if (results.length >= minSuccessful) {
        clearTimeout(timeout);
        resolve(results);
      } else if (completed === tasks.length) {
        clearTimeout(timeout);
        reject(
          new Error(
            `All tasks failed: ${errors.map(e => e.message).join(', ')}`,
          ),
        );
      }
    };

    tasks.forEach(async (task, _index) => {
      try {
        const result = await task();
        results.push(result);
      } catch (error) {
        errors.push(error instanceof Error ? error : new Error(String(error)));
      } finally {
        completed++;
        checkCompletion();
      }
    });
  });
}
