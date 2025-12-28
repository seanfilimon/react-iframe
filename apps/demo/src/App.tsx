import React, {
  useRef,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";

import {
  AdvancedIframe,
  AdvancedIframeHandle,
  IframeProvider,
} from "@react-iframe/core";

import {
  SelectionProvider,
  useSelection,
  Overlay,
  HistoryProvider,
  useHistory,
  runA11yCheck,
} from "@react-iframe/dom";

import { DEVICES, Device, DEFAULT_DEVICE } from "@react-iframe/devices";

import { motion } from "motion/react";
import { Sidebar } from "./Sidebar";
import { StyleEditor } from "./StyleEditor";
import { ComponentsPanel } from "./ComponentsPanel";

const initialHtml = `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: sans-serif; padding: 20px; }
        h1 { color: #333; }
        .box { border: 1px solid #ccc; padding: 10px; margin-top: 10px; transition: all 0.3s ease; }
    </style>
</head>
<body>
    <h1 id="title">Hello from Iframe!</h1>
    <p>This is a paragraph inside the iframe.</p>
    <div class="box">
        I am a box. Select me and change me!
    </div>
    <ul id="list">
        <li>Item 1</li>
        <li>Item 2</li>
        <li>Item 3</li>
    </ul>
</body>
</html>
`;

function DemoContent() {
  const iframeRef = useRef<AdvancedIframeHandle>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [iframeRoot, setIframeRoot] = useState<Element | null>(null);
  const [trackedCount, setTrackedCount] = useState<number | null>(null);
  const [designMode, setDesignMode] = useState(false);
  const [customUrl, setCustomUrl] = useState("https://example.com");
  const [selectedDevice, setSelectedDevice] = useState<Device>(DEFAULT_DEVICE);
  const [activeTab, setActiveTab] = useState<"tree" | "components">("tree");
  const [scale, setScale] = useState(1);
  const cleanupTrackRef = useRef<(() => void) | null>(null);
  const cleanupListenRef = useRef<(() => void) | null>(null);
  const { setSelectedElement } = useSelection();
  const { undo, redo, canUndo, canRedo, clear } = useHistory();

  const addLog = useCallback(
    (msg: string) => setLogs((prev) => [msg, ...prev].slice(0, 50)),
    [],
  );

  const handleReady = useCallback(
    (handle: AdvancedIframeHandle) => {
      addLog("System: Iframe is ready and loaded.");
      console.log("Iframe handle:", handle);

      // Clear history and selection to prevent memory leaks from detached nodes
      setSelectedElement(null);
      clear();

      // Cleanup trackers/listeners
      if (cleanupTrackRef.current) {
        cleanupTrackRef.current();
        cleanupTrackRef.current = null;
        setTrackedCount(null);
      }
      if (cleanupListenRef.current) {
        cleanupListenRef.current();
        cleanupListenRef.current = null;
      }

      if (handle.document?.body) {
        setIframeRoot(handle.document.body);
      }
    },
    [addLog, setSelectedElement, clear],
  );

  const changeTitleColor = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    const title = handle.select<HTMLElement>("#title");
    if (title) {
      title.style.color = title.style.color === "red" ? "#333" : "red";
      addLog(`Action: Changed title color to ${title.style.color}`);
    } else {
      addLog("Error: Title element not found");
    }
  };

  const updateBox = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    const box = handle.select<HTMLElement>(".box");
    if (box) {
      box.textContent = `Updated at ${new Date().toLocaleTimeString()}`;
      box.style.backgroundColor = "#e6f7ff";
      box.style.borderColor = "#1890ff";
      addLog("Action: Updated box text and styles");
    }
  };

  const highlightListItems = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    const items = handle.selectAll<HTMLElement>("#list li");
    items.forEach((item, index) => {
      item.style.fontWeight = "bold";
      item.style.color = index % 2 === 0 ? "blue" : "green";
    });
    addLog(`Action: Highlighted ${items.length} list items`);
  };

  const injectCustomCSS = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    const css = `
        body { background-color: #fafafa; }
        h1 { text-decoration: underline; }
      `;
    handle.injectCSS(css);
    addLog("Action: Injected custom CSS");
  };

  const loadCustomUrl = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    const html = `
      <html>
      <body style="background: #eef; padding: 20px;">
          <h1>Loaded via URL (Blob)</h1>
          <p>This content was loaded by setting the iframe src.</p>
          <ul id="list">
              <li>Dynamic Item 1</li>
              <li>Dynamic Item 2</li>
          </ul>
      </body>
      </html>
    `;
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    handle.loadUrl(url);
    addLog("Action: Loaded content via URL");
  };

  const loadShadcn = async () => {
    const handle = iframeRef.current;
    if (!handle) return;

    try {
      const url = "https://ui.shadcn.com/";
      addLog("System: Fetching Shadcn UI via proxy...");
      const response = await fetch(`/proxy?url=${encodeURIComponent(url)}`);
      const text = await response.text();

      // Clear history and selection
      setSelectedElement(null);
      clear();

      // Cleanup trackers/listeners
      if (cleanupTrackRef.current) {
        cleanupTrackRef.current();
        cleanupTrackRef.current = null;
        setTrackedCount(null);
      }
      if (cleanupListenRef.current) {
        cleanupListenRef.current();
        cleanupListenRef.current = null;
      }

      handle.processExternalHtml(text, url);

      // Update sidebar root
      if (handle.document?.body) {
        setIframeRoot(handle.document.body);
      }

      addLog("Action: Loaded Shadcn UI (Proxied)");
    } catch (err) {
      console.error(err);
      addLog("Error: Failed to load Shadcn UI");
    }
  };

  const loadCustomSite = async () => {
    const handle = iframeRef.current;
    if (!handle) return;

    try {
      addLog(`System: Fetching ${customUrl} via proxy...`);
      const response = await fetch(
        `/proxy?url=${encodeURIComponent(customUrl)}`,
      );
      const text = await response.text();

      // Clear history and selection
      setSelectedElement(null);
      clear();

      // Cleanup trackers/listeners
      if (cleanupTrackRef.current) {
        cleanupTrackRef.current();
        cleanupTrackRef.current = null;
        setTrackedCount(null);
      }
      if (cleanupListenRef.current) {
        cleanupListenRef.current();
        cleanupListenRef.current = null;
      }

      handle.processExternalHtml(text, customUrl);

      // Update sidebar root
      if (handle.document?.body) {
        setIframeRoot(handle.document.body);
      }

      addLog(`Action: Loaded ${customUrl}`);
    } catch (err) {
      console.error(err);
      addLog("Error: Failed to load custom URL");
    }
  };

  const toggleTracking = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    if (cleanupTrackRef.current) {
      cleanupTrackRef.current();
      cleanupTrackRef.current = null;
      setTrackedCount(null);
      addLog("Action: Stopped tracking");
    } else {
      addLog("Action: Started tracking #list li");
      cleanupTrackRef.current = handle.track<HTMLElement>(
        "#list li",
        (elements) => {
          setTrackedCount(elements.length);
        },
      );
    }
  };

  const toggleListening = () => {
    const handle = iframeRef.current;
    if (!handle) return;

    if (cleanupListenRef.current) {
      cleanupListenRef.current();
      cleanupListenRef.current = null;
      addLog("Action: Stopped listening for clicks");
    } else {
      addLog("Action: Started listening for clicks on #list li");
      cleanupListenRef.current = handle.listen(
        "click",
        "#list li",
        (_e, element) => {
          addLog(`Event: Clicked on ${(element as HTMLElement).textContent}`);
          (element as HTMLElement).style.color = "orange";
        },
      );
    }
  };

  const addItem = () => {
    const handle = iframeRef.current;
    if (!handle) return;
    const list = handle.select("#list");
    if (list) {
      const li = handle.document?.createElement("li");
      if (li) {
        li.textContent = `New Item ${new Date().getSeconds()}`;
        list.appendChild(li);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (cleanupTrackRef.current) cleanupTrackRef.current();
      if (cleanupListenRef.current) cleanupListenRef.current();
    };
  }, []);

  const handleDesignModeSelect = useCallback(
    (element: HTMLElement) => {
      addLog(`Design Mode: Selected <${element.tagName.toLowerCase()}>`);
      setSelectedElement(element);
    },
    [addLog, setSelectedElement],
  );

  const performA11yCheck = () => {
    const handle = iframeRef.current;
    if (handle && handle.document?.body) {
      const violations = runA11yCheck(handle.document.body);
      addLog(`A11y: Found ${violations.length} violations (check console)`);
      console.table(violations);
    }
  };

  const iframeElement = useMemo(
    () => (
      <AdvancedIframe
        id="main-layer"
        ref={iframeRef}
        initialContent={initialHtml}
        onReady={handleReady}
        designMode={designMode}
        onElementSelect={handleDesignModeSelect}
        enableTailwind={true}
        style={{
          width: "100%",
          height: "100%",
          border: "none",
        }}
      />
    ),
    [designMode, handleDesignModeSelect, handleReady],
  );

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        flexDirection: "column",
        fontFamily: "sans-serif",
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          padding: "10px 16px",
          borderBottom: "1px solid #ddd",
          background: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>
            React Iframe Builder
          </h2>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              background: "#f5f5f5",
              borderRadius: "6px",
              padding: "4px",
              border: "1px solid #e0e0e0",
            }}
          >
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                padding: "4px 8px",
                fontSize: "13px",
                width: "250px",
                outline: "none",
              }}
              placeholder="https://example.com"
            />
            <button
              onClick={loadCustomSite}
              style={{
                border: "none",
                background: "#fff",
                borderRadius: "4px",
                padding: "4px 10px",
                fontSize: "12px",
                cursor: "pointer",
                boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                fontWeight: 500,
              }}
            >
              Go
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <select
            value={selectedDevice.id}
            onChange={(e) => {
              const device = DEVICES.find((d) => d.id === e.target.value);
              if (device) setSelectedDevice(device);
            }}
            style={{
              padding: "4px 8px",
              borderRadius: "4px",
              border: "1px solid #d9d9d9",
              fontSize: "13px",
              background: "white",
            }}
          >
            {DEVICES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.width}x{d.height})
              </option>
            ))}
          </select>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "#f5f5f5",
              padding: "2px",
              borderRadius: "4px",
              border: "1px solid #e0e0e0",
            }}
          >
            <button
              onClick={() => setScale((s) => Math.max(0.25, s - 0.1))}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                padding: "0 6px",
                fontSize: "14px",
                fontWeight: "bold",
                color: "#555",
              }}
            >
              -
            </button>
            <span
              style={{
                fontSize: "12px",
                minWidth: "36px",
                textAlign: "center",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale((s) => Math.min(2, s + 0.1))}
              style={{
                border: "none",
                background: "transparent",
                cursor: "pointer",
                padding: "0 6px",
                fontSize: "14px",
                fontWeight: "bold",
                color: "#555",
              }}
            >
              +
            </button>
          </div>

          <div
            style={{
              width: "1px",
              height: "24px",
              background: "#eee",
              margin: "0 4px",
            }}
          />
          <button
            onClick={undo}
            disabled={!canUndo}
            style={{ ...btnStyle, opacity: canUndo ? 1 : 0.5 }}
          >
            Undo
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            style={{ ...btnStyle, opacity: canRedo ? 1 : 0.5 }}
          >
            Redo
          </button>
          <button onClick={performA11yCheck} style={btnStyle}>
            Audit A11y
          </button>
          <div
            style={{
              width: "1px",
              height: "24px",
              background: "#eee",
              margin: "0 4px",
            }}
          />
          <button onClick={loadShadcn} style={btnStyle}>
            Load Shadcn
          </button>
          <div
            style={{
              width: "1px",
              height: "24px",
              background: "#eee",
              margin: "0 4px",
            }}
          />
          <button
            onClick={() => setDesignMode(!designMode)}
            style={{
              ...btnStyle,
              background: designMode ? "#fff1f0" : "white",
              borderColor: designMode ? "#ffa39e" : "#d9d9d9",
              color: designMode ? "#cf1322" : "inherit",
              fontWeight: 600,
            }}
          >
            {designMode ? "Design Mode: ON" : "Design Mode: OFF"}
          </button>
        </div>
      </div>

      <div
        style={{
          flex: 1,
          display: "flex",
          overflow: "hidden",
          background: "#f0f2f5",
        }}
      >
        <div
          style={{
            width: "260px",
            borderRight: "1px solid #ddd",
            display: "flex",
            flexDirection: "column",
            background: "#fff",
            zIndex: 5,
          }}
        >
          <div style={{ display: "flex", borderBottom: "1px solid #eee" }}>
            <button
              onClick={() => setActiveTab("tree")}
              style={{
                flex: 1,
                padding: "10px",
                background: activeTab === "tree" ? "#fff" : "#fafafa",
                border: "none",
                borderBottom:
                  activeTab === "tree" ? "2px solid #1890ff" : "none",
                fontWeight: activeTab === "tree" ? 600 : 400,
                cursor: "pointer",
              }}
            >
              Layers
            </button>
            <button
              onClick={() => setActiveTab("components")}
              style={{
                flex: 1,
                padding: "10px",
                background: activeTab === "components" ? "#fff" : "#fafafa",
                border: "none",
                borderBottom:
                  activeTab === "components" ? "2px solid #1890ff" : "none",
                fontWeight: activeTab === "components" ? 600 : 400,
                cursor: "pointer",
              }}
            >
              Components
            </button>
          </div>
          <div
            style={{
              flex: 1,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {activeTab === "tree" ? (
              <Sidebar
                root={iframeRoot}
                onSelect={(el) => {
                  setSelectedElement(el as HTMLElement);
                  // Visual feedback handled by StyleEditor/SelectionContext now
                }}
              />
            ) : (
              <ComponentsPanel />
            )}
          </div>
          {logs.length > 0 && (
            <div
              style={{
                height: "150px",
                borderTop: "1px solid #eee",
                overflowY: "auto",
                fontSize: "11px",
                padding: "8px",
                background: "#fafafa",
              }}
            >
              <div
                style={{
                  fontWeight: "bold",
                  marginBottom: "4px",
                  color: "#666",
                }}
              >
                Logs
              </div>
              {logs.map((l, i) => (
                <div
                  key={i}
                  style={{
                    marginBottom: "2px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {l}
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            flex: 1,
            overflow: "auto",
            display: "flex",
            padding: "40px",
            backgroundImage: "radial-gradient(#e0e0e0 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        >
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "center top",
              transition: "transform 0.1s ease-out",
              flexShrink: 0,
              margin: "auto",
            }}
          >
            <motion.div
              initial={false}
              animate={{
                width: selectedDevice.width,
                height: selectedDevice.height,
              }}
              transition={{
                type: "tween",
                ease: "easeInOut",
                duration: 0.3,
              }}
              style={{
                background: "white",
                boxShadow: "0 10px 30px rgba(0,0,0,0.1)",
                borderRadius: "8px",
                overflow: "hidden",
                border: "1px solid #e0e0e0",
                display: "flex",
                flexDirection: "column",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  height: "30px",
                  background: "#f9f9f9",
                  borderBottom: "1px solid #eee",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 10px",
                  gap: "6px",
                }}
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: "#ff5f56",
                  }}
                />
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: "#ffbd2e",
                  }}
                />
                <div
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: "#27c93f",
                  }}
                />
              </div>
              <div style={{ position: "relative", flex: 1 }}>
                {iframeElement}
                <Overlay />
                {/* Example of a second layer (e.g. for overlays or tools) */}
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    zIndex: 10,
                  }}
                >
                  {/* Additional layers or iframes could go here */}
                </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div
          style={{
            width: "280px",
            borderLeft: "1px solid #ddd",
            backgroundColor: "#fff",
            display: "flex",
            flexDirection: "column",
            zIndex: 5,
          }}
        >
          <StyleEditor />
        </div>
      </div>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  padding: "8px 16px",
  cursor: "pointer",
  backgroundColor: "white",
  border: "1px solid #d9d9d9",
  borderRadius: "4px",
  fontSize: "14px",
  fontWeight: 500,
};

function App() {
  return (
    <IframeProvider>
      <SelectionProvider>
        <HistoryProvider>
          <DemoContent />
        </HistoryProvider>
      </SelectionProvider>
    </IframeProvider>
  );
}

export default App;
