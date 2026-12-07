import { useCallback, useState } from 'react';
import { DecorationHistoryEntry } from '../types/christmas';

export function useUndoRedo() {
  const [stacks, setStacks] = useState<{
    undoStack: DecorationHistoryEntry[];
    redoStack: DecorationHistoryEntry[];
  }>({
    undoStack: [],
    redoStack: [],
  });

  const pushAction = useCallback((entry: DecorationHistoryEntry) => {
    setStacks((prev) => ({
      undoStack: [...prev.undoStack.slice(-39), entry],
      redoStack: [],
    }));
  }, []);

  const popUndo = useCallback((): DecorationHistoryEntry | null => {
    const top = stacks.undoStack[stacks.undoStack.length - 1] ?? null;
    setStacks((prev) => {
      if (prev.undoStack.length === 0) return prev;
      const popped = prev.undoStack[prev.undoStack.length - 1];
      return {
        undoStack: prev.undoStack.slice(0, -1),
        redoStack: [...prev.redoStack, popped],
      };
    });
    return top;
  }, [stacks.undoStack]);

  const popRedo = useCallback((): DecorationHistoryEntry | null => {
    const top = stacks.redoStack[stacks.redoStack.length - 1] ?? null;
    setStacks((prev) => {
      if (prev.redoStack.length === 0) return prev;
      const popped = prev.redoStack[prev.redoStack.length - 1];
      return {
        undoStack: [...prev.undoStack, popped],
        redoStack: prev.redoStack.slice(0, -1),
      };
    });
    return top;
  }, [stacks.redoStack]);

  const clearStacks = useCallback(() => {
    setStacks({ undoStack: [], redoStack: [] });
  }, []);

  return {
    canUndo: stacks.undoStack.length > 0,
    canRedo: stacks.redoStack.length > 0,
    undoStack: stacks.undoStack,
    redoStack: stacks.redoStack,
    pushAction,
    popUndo,
    popRedo,
    clearStacks,
  };
}
