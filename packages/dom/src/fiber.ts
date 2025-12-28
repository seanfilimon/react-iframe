// Utilities to inspect React Fiber internals from DOM nodes

export interface ComponentData {
  name: string;
  props: Record<string, any>;
  source?: {
    fileName: string;
    lineNumber: number;
  };
}

/**
 * Finds the internal React Fiber instance attached to a DOM node.
 * React typically attaches this via a property starting with "__reactFiber$"
 */
export const getReactInstance = (dom: Element): any => {
  const keys = Object.keys(dom);
  const fiberKey = keys.find((key) => key.startsWith("__reactFiber$"));
  if (fiberKey) {
    return (dom as any)[fiberKey];
  }
  return null;
};

/**
 * Extracts component information (name, props, source location) from a DOM node
 * by inspecting its React Fiber instance.
 */
export const getComponentData = (dom: Element): ComponentData | null => {
  let fiber = getReactInstance(dom);
  if (!fiber) return null;

  // Normalize name
  let name = "Unknown";
  if (typeof fiber.type === "string") {
    name = fiber.type; // 'div', 'span'
  } else if (typeof fiber.type === "function") {
    name = fiber.type.displayName || fiber.type.name || "Anonymous";
  } else if (typeof fiber.type === "object" && fiber.type !== null) {
    // Memo, ForwardRef, etc.
    name = fiber.type.displayName || fiber.type.name || "Component";
  }

  // Debug source is only available in dev mode
  const source = fiber._debugSource;

  return {
    name,
    props: fiber.memoizedProps || {},
    source: source
      ? { fileName: source.fileName, lineNumber: source.lineNumber }
      : undefined,
  };
};

/**
 * Traverses up the Fiber tree to find the nearest custom component (non-host).
 */
export const getNearestComponent = (dom: Element): ComponentData | null => {
  let fiber = getReactInstance(dom);
  if (!fiber) return null;

  // Traverse up while type is string (host component) or null
  while (fiber && (typeof fiber.type === "string" || !fiber.type)) {
    fiber = fiber.return;
  }

  if (!fiber) return null;

  let name = "Unknown";
  if (typeof fiber.type === "function") {
    name = fiber.type.displayName || fiber.type.name || "Anonymous";
  } else if (typeof fiber.type === "object" && fiber.type !== null) {
    name = fiber.type.displayName || fiber.type.name || "Component";
  }

  const source = fiber._debugSource;

  return {
    name,
    props: fiber.memoizedProps || {},
    source: source
      ? { fileName: source.fileName, lineNumber: source.lineNumber }
      : undefined,
  };
};
