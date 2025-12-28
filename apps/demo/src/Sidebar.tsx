import React, { useState, useEffect } from "react";
import { useSelection } from "@react-iframe/dom";

interface SidebarProps {
  root: Element | null;
  onSelect?: (element: Element) => void;
}

const TreeNode = React.memo(
  ({
    element,
    depth = 0,
    onSelect,
  }: {
    element: Element;
    depth?: number;
    onSelect?: (el: Element) => void;
  }) => {
    const { selectedElement } = useSelection();
    const [expanded, setExpanded] = useState(depth < 2);
    const tagName = element.tagName.toLowerCase();
    const isSelected = element === selectedElement;
    const id = element.id ? `#${element.id}` : "";
    const className =
      element.classList.length > 0
        ? `.${Array.from(element.classList).join(".")}`
        : "";
    const hasChildren = element.children.length > 0;

    const handleSelect = (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect?.(element);
    };

    return (
      <div
        style={{
          marginLeft: depth > 0 ? 12 : 0,
          fontFamily: "monospace",
          fontSize: "12px",
          lineHeight: "1.5",
        }}
      >
        <div
          onClick={handleSelect}
          style={{
            cursor: "pointer",
            padding: "2px 4px",
            borderRadius: "3px",
            display: "flex",
            alignItems: "center",
            color: "#333",
            whiteSpace: "nowrap",
            backgroundColor: isSelected ? "#bae7ff" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!isSelected) e.currentTarget.style.backgroundColor = "#e6f7ff";
          }}
          onMouseLeave={(e) => {
            if (!isSelected)
              e.currentTarget.style.backgroundColor = "transparent";
          }}
        >
          {hasChildren && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                setExpanded(!expanded);
              }}
              style={{
                marginRight: 4,
                width: 10,
                display: "inline-block",
                cursor: "pointer",
                userSelect: "none",
                fontSize: "10px",
                color: "#666",
              }}
            >
              {expanded ? "▼" : "▶"}
            </span>
          )}
          {!hasChildren && <span style={{ width: 14 }} />}
          <span style={{ color: "#881280" }}>{tagName}</span>
          <span style={{ color: "#1a1aa6" }}>{id}</span>
          <span style={{ color: "#994500" }}>{className}</span>
        </div>

        {expanded && hasChildren && (
          <div>
            {Array.from(element.children).map((child, index) => (
              <TreeNode
                key={index}
                element={child}
                depth={depth + 1}
                onSelect={onSelect}
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);

export const Sidebar = ({ root, onSelect }: SidebarProps) => {
  const [key, setKey] = useState(0);

  useEffect(() => {
    if (!root) return;

    let timeout: ReturnType<typeof setTimeout>;
    const observer = new MutationObserver(() => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        setKey((k) => k + 1);
      }, 100);
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
    });
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
    };
  }, [root]);

  if (!root) {
    return (
      <div style={{ padding: 20, color: "#999", fontStyle: "italic" }}>
        Waiting for content...
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#fafafa",
      }}
    >
      <div
        style={{
          padding: "12px",
          borderBottom: "1px solid #eee",
          fontWeight: "600",
          backgroundColor: "#fff",
          fontSize: "14px",
          color: "#333",
        }}
      >
        DOM Tree
      </div>
      <div style={{ padding: "10px", overflowY: "auto", flex: 1 }} key={key}>
        <TreeNode element={root} onSelect={onSelect} />
      </div>
    </div>
  );
};
