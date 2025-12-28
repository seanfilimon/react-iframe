import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

export interface HistoryItem {
  label: string;
  undo: () => void;
  redo: () => void;
}

export interface HistoryContextType {
  past: HistoryItem[];
  future: HistoryItem[];
  push: (item: HistoryItem) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  clear: () => void;
}

const HistoryContext = createContext<HistoryContextType | undefined>(undefined);

interface HistoryState {
  past: HistoryItem[];
  future: HistoryItem[];
}

export const HistoryProvider = ({ children }: { children: ReactNode }) => {
  const [history, setHistory] = useState<HistoryState>({
    past: [],
    future: [],
  });

  const push = useCallback((item: HistoryItem) => {
    setHistory((curr) => ({
      past: [...curr.past, item].slice(-50),
      future: [], // Clear future on new action
    }));
  }, []);

  const undo = useCallback(() => {
    setHistory((curr) => {
      if (curr.past.length === 0) return curr;

      const newPast = [...curr.past];
      const item = newPast.pop()!;

      // Execute side effect
      try {
        item.undo();
      } catch (e) {
        console.error("Undo failed", e);
      }

      return {
        past: newPast,
        future: [item, ...curr.future],
      };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((curr) => {
      if (curr.future.length === 0) return curr;

      const newFuture = [...curr.future];
      const item = newFuture.shift()!;

      // Execute side effect
      try {
        item.redo();
      } catch (e) {
        console.error("Redo failed", e);
      }

      return {
        past: [...curr.past, item],
        future: newFuture,
      };
    });
  }, []);

  const clear = useCallback(() => {
    setHistory({ past: [], future: [] });
  }, []);

  return (
    <HistoryContext.Provider
      value={{
        past: history.past,
        future: history.future,
        push,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        clear,
      }}
    >
      {children}
    </HistoryContext.Provider>
  );
};

export const useHistory = () => {
  const context = useContext(HistoryContext);
  if (!context) {
    throw new Error("useHistory must be used within a HistoryProvider");
  }
  return context;
};
