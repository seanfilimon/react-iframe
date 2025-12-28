import React, {
  useRef,
  useState,
  useEffect,
  useImperativeHandle,
  forwardRef,
} from "react";
import { useIframe } from "./context";

export interface AdvancedIframeHandle {
  iframe: HTMLIFrameElement | null;
  document: Document | null;
  window: Window | null;
  /**
   * Load a URL into the iframe
   */
  loadUrl: (url: string) => void;
  /**
   * Replace the iframe content with an HTML string.
   * This preserves the same-origin status allowing DOM access.
   */
  replaceContent: (html: string) => void;
  /**
   * Process external HTML (strip scripts, inject base tag) and replace content
   */
  processExternalHtml: (html: string, baseUrl?: string) => void;
  /**
   * Select a single element within the iframe's document
   */
  select: <E extends Element = Element>(selector: string) => E | null;
  /**
   * Select multiple elements within the iframe's document
   */
  selectAll: <E extends Element = Element>(selector: string) => NodeListOf<E>;
  /**
   * Track DOM elements matching a selector. Fires callback when matching elements change (add/remove/modify).
   * Returns a cleanup function to stop tracking.
   */
  track: <E extends Element = Element>(
    selector: string,
    callback: (elements: E[]) => void,
  ) => () => void;
  /**
   * Add an event listener to elements matching a selector (event delegation).
   * Returns a cleanup function to remove the listener.
   */
  listen: (
    event: string,
    selector: string,
    callback: (e: Event, element: Element) => void,
  ) => () => void;
  /**
   * Inject CSS into the iframe
   */
  injectCSS: (css: string) => void;
  /**
   * Inject a script tag into the iframe (external source)
   */
  injectScript: (src: string, isAsync?: boolean) => void;
}

export interface AdvancedIframeProps extends React.IframeHTMLAttributes<HTMLIFrameElement> {
  /**
   * Callback fired when the iframe has fully loaded and is ready for interaction
   */
  onReady?: (handle: AdvancedIframeHandle) => void;
  /**
   * HTML content to initialize the iframe with.
   * Note: This uses document.write(), so it works best for creating iframes from scratch.
   */
  initialContent?: string;
  /**
   * Enable design mode to intercept interactions and select elements.
   */
  designMode?: boolean;
  /**
   * Callback when an element is selected in design mode.
   */
  onElementSelect?: (element: HTMLElement) => void;
  /**
   * Automatically inject Tailwind CSS (via CDN)
   */
  enableTailwind?: boolean;
  /**
   * Unique identifier for the iframe context registration
   */
  id?: string;
}

export const AdvancedIframe = React.memo(
  forwardRef<AdvancedIframeHandle, AdvancedIframeProps>(
    (
      {
        onReady,
        initialContent,
        style,
        onLoad,
        designMode,
        onElementSelect,
        enableTailwind,
        id,
        ...props
      },
      ref,
    ) => {
      const iframeRef = useRef<HTMLIFrameElement>(null);
      const [isMounted, setIsMounted] = useState(false);
      const [docVersion, setDocVersion] = useState(0);

      let context: ReturnType<typeof useIframe> | undefined;
      try {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        context = useIframe();
      } catch (e) {
        // Provider not found
      }

      const getHandle = React.useCallback((): AdvancedIframeHandle => {
        const getDoc = () => iframeRef.current?.contentDocument || null;
        const getWin = () => iframeRef.current?.contentWindow || null;

        return {
          get iframe() {
            return iframeRef.current;
          },
          get document() {
            return getDoc();
          },
          get window() {
            return getWin();
          },
          loadUrl: (url: string) => {
            if (iframeRef.current) {
              iframeRef.current.src = url;
            }
          },
          replaceContent: (html: string) => {
            const doc = getDoc();
            if (doc) {
              doc.open();
              doc.write(html);
              doc.close();
              setDocVersion((v) => v + 1);
            }
          },
          processExternalHtml: (html: string, baseUrl?: string) => {
            const doc = getDoc();
            if (doc) {
              let processed = html;
              // Inject base tag
              if (baseUrl) {
                const baseTag = `<base href="${baseUrl}" />`;
                if (processed.match(/<head/i)) {
                  processed = processed.replace(
                    /<head[^>]*>/i,
                    (match) => `${match}${baseTag}`,
                  );
                } else {
                  processed = `<head>${baseTag}</head>${processed}`;
                }
              }
              // Strip scripts
              processed = processed.replace(
                /<script\b[^>]*>([\s\S]*?)<\/script>/gim,
                "",
              );

              // Force visibility in case site hides body waiting for JS
              const forceVisibleStyle = `<style>body { display: block !important; opacity: 1 !important; visibility: visible !important; }</style>`;
              if (processed.match(/<\/head>/i)) {
                processed = processed.replace(
                  /<\/head>/i,
                  `${forceVisibleStyle}</head>`,
                );
              } else {
                processed = `${forceVisibleStyle}${processed}`;
              }

              doc.open();
              doc.write(processed);
              doc.close();
              setDocVersion((v) => v + 1);
            }
          },
          select: <E extends Element = Element>(selector: string) => {
            return getDoc()?.querySelector<E>(selector) || null;
          },
          selectAll: <E extends Element = Element>(selector: string) => {
            const doc = getDoc();
            if (!doc) return document.querySelectorAll<E>("__nothing__");
            return doc.querySelectorAll<E>(selector);
          },
          track: <E extends Element = Element>(
            selector: string,
            callback: (elements: E[]) => void,
          ) => {
            const doc = getDoc();
            if (!doc) return () => {};

            const check = () => {
              const elements = Array.from(
                doc.querySelectorAll<E>(selector),
              ) as E[];
              callback(elements);
            };

            const observer = new MutationObserver(check);

            if (doc.body) {
              observer.observe(doc.body, {
                childList: true,
                subtree: true,
                attributes: true,
              });
            }

            check();

            return () => observer.disconnect();
          },
          listen: (
            event: string,
            selector: string,
            callback: (e: Event, element: Element) => void,
          ) => {
            const doc = getDoc();
            if (!doc) return () => {};

            const handler = (e: Event) => {
              const target = e.target as Element;
              if (target && typeof target.closest === "function") {
                const matchedElement = target.closest(selector);
                if (matchedElement) {
                  callback(e, matchedElement);
                }
              }
            };

            doc.addEventListener(event, handler);
            return () => doc.removeEventListener(event, handler);
          },
          injectCSS: (css: string) => {
            const doc = getDoc();
            if (!doc) return;
            const styleEl = doc.createElement("style");
            styleEl.textContent = css;
            doc.head.appendChild(styleEl);
          },
          injectScript: (src: string, isAsync = true) => {
            const doc = getDoc();
            if (!doc) return;
            const script = doc.createElement("script");
            script.src = src;
            script.async = isAsync;
            doc.head.appendChild(script);
          },
        };
      }, []);

      const memoizedHandle = React.useMemo(() => getHandle(), [getHandle]);

      useImperativeHandle(ref, getHandle, [getHandle]);

      useEffect(() => {
        if (context) {
          const handle = isMounted ? memoizedHandle : null;
          const { register, setHandle, unregister } = context;

          if (id && handle) {
            register(id, handle);
          } else if (handle) {
            setHandle(handle);
          }

          return () => {
            if (id) {
              unregister(id);
            }
          };
        }
      }, [
        isMounted,
        id,
        memoizedHandle,
        context?.register,
        context?.setHandle,
        context?.unregister,
      ]);

      const handleLoad = (
        e: React.SyntheticEvent<HTMLIFrameElement, Event>,
      ) => {
        // Ensure document is available
        const doc = iframeRef.current?.contentDocument;
        if (doc) {
          setIsMounted(true);
          setDocVersion((v) => v + 1);
          if (onReady) {
            onReady(getHandle());
          }
        }

        if (onLoad) {
          onLoad(e);
        }
      };

      useEffect(() => {
        if (initialContent && iframeRef.current) {
          const doc = iframeRef.current.contentDocument;
          if (doc) {
            doc.open();
            doc.write(initialContent);
            doc.close();
            setDocVersion((v) => v + 1);
          }
        }
      }, [initialContent]);

      useEffect(() => {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        if (!doc || !designMode) return;

        let lastHovered: HTMLElement | null = null;
        let lastOutline: string = "";

        const handleMouseOver = (e: Event) => {
          const target = e.target as HTMLElement;
          if (!target || target === doc.body || target === doc.documentElement)
            return;

          e.stopPropagation();
          lastHovered = target;
          lastOutline = target.style.outline;
          target.style.outline = "2px dashed #1890ff";
          target.dataset.iframeOriginalCursor = target.style.cursor;
          target.style.cursor = "pointer";
        };

        const handleMouseOut = (e: Event) => {
          const target = e.target as HTMLElement;
          if (!target) return;

          e.stopPropagation();
          target.style.outline = lastOutline;
          target.style.cursor = target.dataset.iframeOriginalCursor || "";
          delete target.dataset.iframeOriginalCursor;
          lastHovered = null;
        };

        const handleClick = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();
          const target = e.target as HTMLElement;
          const me = e as MouseEvent;

          // Navigation with Ctrl/Cmd + Click
          if ((me.ctrlKey || me.metaKey) && target.closest("a")) {
            const link = target.closest("a");
            if (link && link.href) {
              window.open(link.href, "_blank");
              return;
            }
          }

          if (onElementSelect && target) {
            onElementSelect(target);
          }
        };

        const handleDblClick = (e: Event) => {
          e.preventDefault();
          e.stopPropagation();
          const target = e.target as HTMLElement;
          if (target && target.isContentEditable) return;

          if (target) {
            const originalContentEditable = target.contentEditable;
            const originalCursor = target.style.cursor;

            target.contentEditable = "true";
            target.focus();
            target.style.cursor = "text";

            const cleanup = () => {
              target.contentEditable = originalContentEditable;
              target.style.cursor = originalCursor;
              target.removeEventListener("blur", cleanup);
              target.removeEventListener("keydown", onKeyDown);
            };

            const onKeyDown = (k: KeyboardEvent) => {
              if (k.key === "Enter" && !k.shiftKey) {
                k.preventDefault();
                target.blur();
              }
            };

            target.addEventListener("blur", cleanup);
            target.addEventListener("keydown", onKeyDown);
          }
        };

        const handleDragOver = (e: Event) => {
          e.preventDefault();
        };

        const handleDrop = (e: Event) => {
          e.preventDefault();
          const de = e as DragEvent;
          if (!de.dataTransfer) return;

          const rawData = de.dataTransfer.getData(
            "application/react-iframe-component",
          );
          if (rawData) {
            try {
              const component = JSON.parse(rawData);
              const target = e.target as HTMLElement;

              const el = doc.createElement(component.tagName);
              if (component.defaultContent) {
                el.textContent = component.defaultContent;
              }
              if (component.tagName === "img") {
                el.setAttribute("src", "https://via.placeholder.com/150");
                el.setAttribute("alt", "Placeholder");
              }
              if (component.tagName === "button" && enableTailwind) {
                el.className =
                  "px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600";
              }

              // Simple insertion logic
              if (
                target === doc.body ||
                target.tagName === "DIV" ||
                target.tagName === "SECTION"
              ) {
                target.appendChild(el);
              } else {
                target.parentNode?.insertBefore(el, target.nextSibling);
              }

              if (onElementSelect) {
                onElementSelect(el);
              }
            } catch (err) {
              console.error("Failed to drop component", err);
            }
          }
        };

        const stopPropagation = (e: Event) => e.stopPropagation();

        // Capture events to prevent normal interaction
        doc.addEventListener("mouseover", handleMouseOver, true);
        doc.addEventListener("mouseout", handleMouseOut, true);
        doc.addEventListener("click", handleClick, true);
        doc.addEventListener("dblclick", handleDblClick, true);
        doc.addEventListener("mousedown", stopPropagation, true);
        doc.addEventListener("mouseup", stopPropagation, true);
        doc.addEventListener("dragover", handleDragOver, true);
        doc.addEventListener("drop", handleDrop, true);

        return () => {
          doc.removeEventListener("mouseover", handleMouseOver, true);
          doc.removeEventListener("mouseout", handleMouseOut, true);
          doc.removeEventListener("click", handleClick, true);
          doc.removeEventListener("dblclick", handleDblClick, true);
          doc.removeEventListener("mousedown", stopPropagation, true);
          doc.removeEventListener("mouseup", stopPropagation, true);
          doc.removeEventListener("dragover", handleDragOver, true);
          doc.removeEventListener("drop", handleDrop, true);

          if (lastHovered) {
            (lastHovered as HTMLElement).style.outline = lastOutline;
            (lastHovered as HTMLElement).style.cursor =
              (lastHovered as HTMLElement).dataset.iframeOriginalCursor || "";
            delete (lastHovered as HTMLElement).dataset.iframeOriginalCursor;
          }
        };
      }, [designMode, isMounted, onElementSelect, docVersion, enableTailwind]);

      useEffect(() => {
        const iframe = iframeRef.current;
        const doc = iframe?.contentDocument;
        if (enableTailwind && doc && isMounted) {
          const script = doc.createElement("script");
          script.src = "https://cdn.tailwindcss.com";
          doc.head.appendChild(script);
        }
      }, [enableTailwind, isMounted, docVersion]);

      return (
        <iframe
          id={id}
          ref={iframeRef}
          onLoad={handleLoad}
          style={{ border: "none", width: "100%", height: "100%", ...style }}
          {...props}
        />
      );
    },
  ),
);

AdvancedIframe.displayName = "AdvancedIframe";
