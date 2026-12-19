/**
 * Pure immutable Undo / Redo history stack for Strata Studio brand editing.
 */

export interface HistoryStack<T> {
  past: T[];
  future: T[];
  limit: number;
}

export function createHistoryStack<T>(limit = 40): HistoryStack<T> {
  return { past: [], future: [], limit };
}

export function pushHistorySnapshot<T>(
  stack: HistoryStack<T>,
  previousState: T
): HistoryStack<T> {
  const nextPast = [...stack.past, previousState];
  if (nextPast.length > stack.limit) {
    nextPast.shift();
  }
  return {
    past: nextPast,
    future: [],
    limit: stack.limit,
  };
}

export function undoHistorySnapshot<T>(
  stack: HistoryStack<T>,
  currentState: T
): { stack: HistoryStack<T>; restored: T | null } {
  if (stack.past.length === 0) {
    return { stack, restored: null };
  }
  const previous = stack.past[stack.past.length - 1];
  return {
    restored: previous,
    stack: {
      past: stack.past.slice(0, -1),
      future: [currentState, ...stack.future].slice(0, stack.limit),
      limit: stack.limit,
    },
  };
}

export function redoHistorySnapshot<T>(
  stack: HistoryStack<T>,
  currentState: T
): { stack: HistoryStack<T>; restored: T | null } {
  if (stack.future.length === 0) {
    return { stack, restored: null };
  }
  const next = stack.future[0];
  return {
    restored: next,
    stack: {
      past: [...stack.past, currentState].slice(-stack.limit),
      future: stack.future.slice(1),
      limit: stack.limit,
    },
  };
}
