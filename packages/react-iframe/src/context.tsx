import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { AdvancedIframeHandle } from "./AdvancedIframe";

interface IframeContextType {
  handle: AdvancedIframeHandle | null;
  setHandle: (handle: AdvancedIframeHandle | null) => void;
  iframes: Record<string, AdvancedIframeHandle>;
  register: (id: string, handle: AdvancedIframeHandle) => void;
  unregister: (id: string) => void;
}

const IframeContext = createContext<IframeContextType | undefined>(undefined);

export const IframeProvider = ({ children }: { children: ReactNode }) => {
  const [iframes, setIframes] = useState<Record<string, AdvancedIframeHandle>>(
    {},
  );
  const [activeHandle, setActiveHandle] = useState<AdvancedIframeHandle | null>(
    null,
  );

  const register = useCallback((id: string, handle: AdvancedIframeHandle) => {
    setIframes((prev) => ({ ...prev, [id]: handle }));
    setActiveHandle((prev) => prev || handle);
  }, []);

  const unregister = useCallback((id: string) => {
    setIframes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const setHandle = useCallback(
    (handle: AdvancedIframeHandle | null) => {
      setActiveHandle(handle);
      if (handle) {
        register("default", handle);
      } else {
        unregister("default");
      }
    },
    [register, unregister],
  );

  return (
    <IframeContext.Provider
      value={{
        handle: activeHandle,
        setHandle,
        iframes,
        register,
        unregister,
      }}
    >
      {children}
    </IframeContext.Provider>
  );
};

export const useIframe = () => {
  const context = useContext(IframeContext);
  if (!context) {
    throw new Error("useIframe must be used within an IframeProvider");
  }
  return context;
};
