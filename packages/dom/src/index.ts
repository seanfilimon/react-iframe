import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

export * from "./history";
import { useHistory } from "./history";
export * from "./fiber";
export * from "./a11y";
export * from "./Overlay";

// --- DOM Utilities ---

export const domUtils = {
  getClasses: (element: Element): string[] => {
    return Array.from(element.classList);
  },

  addClass: (element: Element, className: string) => {
    element.classList.add(className);
  },

  removeClass: (element: Element, className: string) => {
    element.classList.remove(className);
  },

  toggleClass: (element: Element, className: string) => {
    return element.classList.toggle(className);
  },

  getStyle: (element: HTMLElement, property: string): string => {
    return (
      element.style.getPropertyValue(property) ||
      (element.style as any)[property] ||
      ""
    );
  },

  setStyle: (element: HTMLElement, property: string, value: string) => {
    // Check if it's a CSS variable or standard property
    if (property.startsWith("--")) {
      element.style.setProperty(property, value);
    } else {
      (element.style as any)[property] = value;
    }
  },

  getComputedStyle: (element: Element, property: string): string => {
    const win = element.ownerDocument?.defaultView;
    if (!win) return "";
    return win.getComputedStyle(element).getPropertyValue(property);
  },
};

// --- Selection Context ---

export interface SelectionContextType {
  selectedElement: HTMLElement | null;
  setSelectedElement: (element: HTMLElement | null) => void;
  /**
   * Updates a style property on the selected element.
   * Triggers a re-render of components consuming this context.
   */
  updateStyle: (property: string, value: string) => void;
  /**
   * Updates a class on the selected element.
   */
  updateClass: (className: string, action: "add" | "remove" | "toggle") => void;
  /**
   * Version number that increments whenever the selected element is mutated via these helpers.
   * Use this in useEffect dependencies to react to changes.
   */
  mutationVersion: number;
}

const SelectionContext = createContext<SelectionContextType | undefined>(
  undefined,
);

export const SelectionProvider = ({ children }: { children: ReactNode }) => {
  const [selectedElement, setSelectedElementState] =
    useState<HTMLElement | null>(null);
  const [mutationVersion, setMutationVersion] = useState(0);

  const setSelectedElement = useCallback((element: HTMLElement | null) => {
    setSelectedElementState(element);
    // Reset version when selection changes, or increment to ensure observers update
    setMutationVersion((v) => v + 1);
  }, []);

  const updateStyle = useCallback(
    (property: string, value: string) => {
      if (selectedElement) {
        domUtils.setStyle(selectedElement, property, value);
        setMutationVersion((v) => v + 1);
      }
    },
    [selectedElement],
  );

  const updateClass = useCallback(
    (className: string, action: "add" | "remove" | "toggle") => {
      if (selectedElement) {
        if (action === "add") domUtils.addClass(selectedElement, className);
        if (action === "remove")
          domUtils.removeClass(selectedElement, className);
        if (action === "toggle")
          domUtils.toggleClass(selectedElement, className);
        setMutationVersion((v) => v + 1);
      }
    },
    [selectedElement],
  );

  return React.createElement(
    SelectionContext.Provider,
    {
      value: {
        selectedElement,
        setSelectedElement,
        updateStyle,
        updateClass,
        mutationVersion,
      },
    },
    children,
  );
};

export const useSelection = () => {
  const context = useContext(SelectionContext);
  if (!context) {
    throw new Error("useSelection must be used within a SelectionProvider");
  }
  return context;
};

// --- Hooks ---

/**
 * Hook to read and write styles for the currently selected element
 */
export const useElementStyles = () => {
  const { selectedElement, updateStyle, mutationVersion } = useSelection();

  const get = useCallback(
    (property: string) => {
      if (!selectedElement) return "";
      return domUtils.getStyle(selectedElement, property);
    },
    [selectedElement, mutationVersion],
  );

  return {
    getStyle: get,
    setStyle: updateStyle,
  };
};

/**
 * Hook to manage classes for the currently selected element
 */
export const useElementClasses = () => {
  const { selectedElement, updateClass, mutationVersion } = useSelection();

  const classes = React.useMemo(() => {
    if (!selectedElement) return [];
    return domUtils.getClasses(selectedElement);
  }, [selectedElement, mutationVersion]);

  return {
    classes,
    addClass: (cls: string) => updateClass(cls, "add"),
    removeClass: (cls: string) => updateClass(cls, "remove"),
    toggleClass: (cls: string) => updateClass(cls, "toggle"),
  };
};

/**
 * Abstract API for interacting with a DOM node.
 * If no element is provided, it defaults to the currently selected element in the context.
 */
export const useDomNode = (element?: HTMLElement | null) => {
  const { selectedElement, updateStyle, updateClass, mutationVersion } =
    useSelection();
  const { push } = useHistory();
  const target = element !== undefined ? element : selectedElement;

  const styles = React.useMemo(
    () => ({
      get: (prop: string) => (target ? domUtils.getStyle(target, prop) : ""),
      set: (prop: string, value: string) => {
        if (target) {
          const oldValue = domUtils.getStyle(target, prop);
          const apply = (val: string) => {
            if (target === selectedElement) {
              // Use context update to notify listeners
              updateStyle(prop, val);
            } else {
              // Direct update for non-selected elements (won't trigger context updates for others)
              domUtils.setStyle(target, prop, val);
            }
          };

          apply(value);

          push({
            label: `Set style ${prop}`,
            undo: () => apply(oldValue),
            redo: () => apply(value),
          });
        }
      },
    }),
    [target, selectedElement, updateStyle, mutationVersion, push],
  );

  const classes = React.useMemo(
    () => ({
      list: target ? domUtils.getClasses(target) : [],
      add: (cls: string) => {
        if (target) {
          if (target.classList.contains(cls)) return;

          const apply = (op: "add" | "remove") => {
            if (target === selectedElement) {
              updateClass(cls, op);
            } else {
              if (op === "add") domUtils.addClass(target, cls);
              else domUtils.removeClass(target, cls);
            }
          };

          apply("add");

          push({
            label: `Add class ${cls}`,
            undo: () => apply("remove"),
            redo: () => apply("add"),
          });
        }
      },
      remove: (cls: string) => {
        if (target) {
          if (!target.classList.contains(cls)) return;

          const apply = (op: "add" | "remove") => {
            if (target === selectedElement) {
              updateClass(cls, op);
            } else {
              if (op === "add") domUtils.addClass(target, cls);
              else domUtils.removeClass(target, cls);
            }
          };

          apply("remove");

          push({
            label: `Remove class ${cls}`,
            undo: () => apply("add"),
            redo: () => apply("remove"),
          });
        }
      },
      toggle: (cls: string) => {
        if (target) {
          const apply = () => {
            if (target === selectedElement) {
              updateClass(cls, "toggle");
            } else {
              domUtils.toggleClass(target, cls);
            }
          };

          apply();

          push({
            label: `Toggle class ${cls}`,
            undo: () => apply(),
            redo: () => apply(),
          });
        }
      },
    }),
    [target, selectedElement, updateClass, mutationVersion, push],
  );

  return {
    element: target,
    styles,
    classes,
    tagName: target?.tagName.toLowerCase() || "",
    id: target?.id || "",
  };
};
