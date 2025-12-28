import React, { useState, useEffect } from "react";
import { useDomNode, getComponentData } from "@react-iframe/dom";

export const StyleEditor = () => {
  const { element, classes, styles, tagName, id } = useDomNode();
  const [newClass, setNewClass] = useState("");
  const [componentData, setComponentData] = useState<any>(null);
  const [activeBreakpoints, setActiveBreakpoints] = useState<string[]>([]);

  useEffect(() => {
    if (element) {
      setComponentData(getComponentData(element));

      const win = element.ownerDocument?.defaultView;
      if (win) {
        const queries = [
          { label: "sm", query: "(min-width: 640px)" },
          { label: "md", query: "(min-width: 768px)" },
          { label: "lg", query: "(min-width: 1024px)" },
          { label: "xl", query: "(min-width: 1280px)" },
          { label: "2xl", query: "(min-width: 1536px)" },
        ];
        setActiveBreakpoints(
          queries
            .filter((q) => win.matchMedia(q.query).matches)
            .map((q) => q.label),
        );
      }
    } else {
      setComponentData(null);
      setActiveBreakpoints([]);
    }
  }, [element]);

  if (!element) {
    return (
      <div
        style={{
          padding: "20px",
          color: "#999",
          fontStyle: "italic",
          textAlign: "center",
          fontSize: "14px",
        }}
      >
        Select an element in Design Mode to edit its styles.
      </div>
    );
  }

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (newClass.trim()) {
      classes.add(newClass.trim());
      setNewClass("");
    }
  };

  const styleProps = [
    "color",
    "background-color",
    "font-size",
    "font-weight",
    "text-align",
    "padding",
    "margin",
    "border",
    "border-radius",
    "width",
    "height",
    "display",
    "flex-direction",
    "justify-content",
    "align-items",
    "gap",
  ];

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        overflow: "hidden",
        backgroundColor: "#fff",
      }}
    >
      <div
        style={{
          padding: "12px",
          borderBottom: "1px solid #eee",
          fontWeight: "bold",
          background: "#fafafa",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span>Style Editor</span>
        <span
          style={{
            fontWeight: "normal",
            fontSize: "0.75em",
            color: "#888",
            background: "#eee",
            padding: "2px 6px",
            borderRadius: "4px",
          }}
        >
          {tagName}
          {id ? `#${id}` : ""}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "15px" }}>
        {/* React Fiber Section */}
        {componentData && (
          <div style={{ marginBottom: "24px" }}>
            <div
              style={{
                fontWeight: 600,
                marginBottom: "8px",
                fontSize: "0.85em",
                textTransform: "uppercase",
                color: "#61dafb",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              ⚛️ {componentData.name}
            </div>
            <div
              style={{
                background: "#f8f9fa",
                border: "1px solid #eee",
                borderRadius: "4px",
                padding: "8px",
                fontSize: "11px",
                fontFamily: "monospace",
                overflowX: "auto",
              }}
            >
              <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
                Props:
              </div>
              <pre style={{ margin: 0, whiteSpace: "pre-wrap" }}>
                {JSON.stringify(componentData.props, null, 2)}
              </pre>
              {componentData.source && (
                <div style={{ marginTop: "6px", color: "#888" }}>
                  {componentData.source.fileName}:
                  {componentData.source.lineNumber}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Responsive Section */}
        <div style={{ marginBottom: "24px" }}>
          <div
            style={{
              fontWeight: 600,
              marginBottom: "8px",
              fontSize: "0.85em",
              textTransform: "uppercase",
              color: "#888",
            }}
          >
            Breakpoints
          </div>
          <div style={{ display: "flex", gap: "4px" }}>
            {["sm", "md", "lg", "xl", "2xl"].map((bp) => (
              <div
                key={bp}
                style={{
                  padding: "2px 6px",
                  fontSize: "10px",
                  borderRadius: "3px",
                  background: activeBreakpoints.includes(bp)
                    ? "#1890ff"
                    : "#f0f0f0",
                  color: activeBreakpoints.includes(bp) ? "white" : "#ccc",
                  fontWeight: 600,
                }}
              >
                {bp}
              </div>
            ))}
          </div>
        </div>

        {/* Classes Section */}
        <div style={{ marginBottom: "24px" }}>
          <div
            style={{
              fontWeight: 600,
              marginBottom: "8px",
              fontSize: "0.85em",
              textTransform: "uppercase",
              color: "#888",
            }}
          >
            Classes
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              marginBottom: "10px",
            }}
          >
            {classes.list.length === 0 && (
              <span
                style={{
                  color: "#ccc",
                  fontSize: "0.85em",
                  fontStyle: "italic",
                }}
              >
                No classes applied
              </span>
            )}
            {classes.list.map((cls) => (
              <span
                key={cls}
                style={{
                  background: "#e6f7ff",
                  border: "1px solid #91d5ff",
                  borderRadius: "4px",
                  padding: "2px 6px 2px 8px",
                  fontSize: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#0050b3",
                }}
              >
                {cls}
                <button
                  onClick={() => classes.remove(cls)}
                  style={{
                    border: "none",
                    background: "none",
                    cursor: "pointer",
                    padding: "0 2px",
                    color: "#ff4d4f",
                    fontSize: "14px",
                    lineHeight: 1,
                    display: "flex",
                    alignItems: "center",
                  }}
                  title="Remove class"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
          <form
            onSubmit={handleAddClass}
            style={{ display: "flex", gap: "6px" }}
          >
            <input
              type="text"
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
              placeholder="Add class name..."
              style={{
                flex: 1,
                padding: "6px 8px",
                borderRadius: "4px",
                border: "1px solid #d9d9d9",
                fontSize: "13px",
              }}
            />
            <button
              type="submit"
              disabled={!newClass.trim()}
              style={{
                padding: "6px 10px",
                cursor: newClass.trim() ? "pointer" : "default",
                background: newClass.trim() ? "#1890ff" : "#f5f5f5",
                color: newClass.trim() ? "white" : "#ccc",
                border: "1px solid",
                borderColor: newClass.trim() ? "#1890ff" : "#d9d9d9",
                borderRadius: "4px",
                fontSize: "13px",
              }}
            >
              Add
            </button>
          </form>
        </div>

        {/* Styles Section */}
        <div>
          <div
            style={{
              fontWeight: 600,
              marginBottom: "12px",
              fontSize: "0.85em",
              textTransform: "uppercase",
              color: "#888",
            }}
          >
            Styles
          </div>
          <div
            style={{ display: "flex", flexDirection: "column", gap: "10px" }}
          >
            {styleProps.map((prop) => {
              const val = styles.get(prop);
              return (
                <div
                  key={prop}
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  <label
                    style={{
                      width: "110px",
                      fontSize: "12px",
                      color: "#555",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                    title={prop}
                  >
                    {prop}
                  </label>
                  <input
                    type="text"
                    value={val}
                    onChange={(e) => styles.set(prop, e.target.value)}
                    placeholder="-"
                    style={{
                      flex: 1,
                      padding: "4px 8px",
                      borderRadius: "4px",
                      border: val ? "1px solid #1890ff" : "1px solid #d9d9d9",
                      fontSize: "12px",
                      color: "#333",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
