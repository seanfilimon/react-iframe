import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSelection } from "./index";

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface BoxModel {
  margin: { top: number; right: number; bottom: number; left: number };
  padding: { top: number; right: number; bottom: number; left: number };
}

export const Overlay = () => {
  const { selectedElement } = useSelection();
  const [rect, setRect] = useState<Rect | null>(null);
  const [boxModel, setBoxModel] = useState<BoxModel | null>(null);
  const [doc, setDoc] = useState<Document | null>(null);

  useEffect(() => {
    if (selectedElement) {
      setDoc(selectedElement.ownerDocument);
    } else {
      setDoc(null);
    }
  }, [selectedElement]);

  useEffect(() => {
    if (!selectedElement || !selectedElement.isConnected) {
      setRect(null);
      setBoxModel(null);
      return;
    }

    const update = () => {
      // Check if element is still connected
      if (!selectedElement.isConnected) {
        setRect(null);
        return;
      }

      const r = selectedElement.getBoundingClientRect();
      const win = selectedElement.ownerDocument.defaultView;
      const style = win?.getComputedStyle(selectedElement);

      if (style) {
        const parse = (val: string) => parseFloat(val) || 0;
        setBoxModel({
          margin: {
            top: parse(style.marginTop),
            right: parse(style.marginRight),
            bottom: parse(style.marginBottom),
            left: parse(style.marginLeft),
          },
          padding: {
            top: parse(style.paddingTop),
            right: parse(style.paddingRight),
            bottom: parse(style.paddingBottom),
            left: parse(style.paddingLeft),
          },
        });
      }

      setRect({
        top: r.top + (win?.scrollY || 0),
        left: r.left + (win?.scrollX || 0),
        width: r.width,
        height: r.height,
      });
    };

    update(); // Initial calculation

    const observer = new ResizeObserver(update);
    observer.observe(selectedElement);

    const win = selectedElement.ownerDocument.defaultView;
    if (win) {
      win.addEventListener("resize", update);
      win.addEventListener("scroll", update, true); // Capture phase for all scrolling containers
    }

    return () => {
      observer.disconnect();
      if (win) {
        win.removeEventListener("resize", update);
        win.removeEventListener("scroll", update, true);
      }
    };
  }, [selectedElement]);

  if (!selectedElement || !rect || !doc || !boxModel) return null;

  // Handles for resizing/dragging (visual only for now)
  const Handle = ({ style }: { style: React.CSSProperties }) => (
    <div
      style={{
        position: "absolute",
        width: 8,
        height: 8,
        backgroundColor: "#fff",
        border: "1px solid #1890ff",
        borderRadius: "50%",
        zIndex: 10,
        pointerEvents: "auto",
        cursor: "pointer",
        ...style,
      }}
    />
  );

  return createPortal(
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none", // Pass clicks through the container
        zIndex: 100000,
      }}
    >
      {/* Margin Area (Orange) */}
      <div
        style={{
          position: "absolute",
          top: rect.top - boxModel.margin.top,
          left: rect.left - boxModel.margin.left,
          width: rect.width + boxModel.margin.left + boxModel.margin.right,
          height: rect.height + boxModel.margin.top + boxModel.margin.bottom,
          backgroundColor: "rgba(246, 178, 107, 0.2)", // Light orange
          border: "1px dashed rgba(230, 145, 56, 0.5)",
          boxSizing: "border-box",
        }}
      />

      {/* Selected Element Box */}
      <div
        style={{
          position: "absolute",
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          border: "2px solid #1890ff",
          boxSizing: "border-box",
        }}
      >
        {/* Tag Name Badge */}
        <div
          style={{
            position: "absolute",
            top: -26,
            left: -2,
            height: 24,
            display: "flex",
            alignItems: "center",
            backgroundColor: "#1890ff",
            color: "white",
            fontSize: "12px",
            padding: "0 8px",
            borderRadius: "4px 4px 0 0",
            fontWeight: 600,
            boxShadow: "0 2px 5px rgba(0,0,0,0.1)",
            whiteSpace: "nowrap",
          }}
        >
          {selectedElement.tagName.toLowerCase()}
          <span
            style={{
              marginLeft: 6,
              fontWeight: 400,
              opacity: 0.8,
              fontSize: "10px",
            }}
          >
            {Math.round(rect.width)} × {Math.round(rect.height)}
          </span>
        </div>

        {/* Padding Area (Green) */}
        <div
          style={{
            width: "100%",
            height: "100%",
            borderTop: `${boxModel.padding.top}px solid rgba(147, 196, 125, 0.3)`,
            borderBottom: `${boxModel.padding.bottom}px solid rgba(147, 196, 125, 0.3)`,
            borderLeft: `${boxModel.padding.left}px solid rgba(147, 196, 125, 0.3)`,
            borderRight: `${boxModel.padding.right}px solid rgba(147, 196, 125, 0.3)`,
            boxSizing: "border-box",
          }}
        />

        {/* Resize Handles */}
        <Handle style={{ top: -4, left: -4, cursor: "nw-resize" }} />
        <Handle style={{ top: -4, right: -4, cursor: "ne-resize" }} />
        <Handle style={{ bottom: -4, left: -4, cursor: "sw-resize" }} />
        <Handle style={{ bottom: -4, right: -4, cursor: "se-resize" }} />
      </div>
    </div>,
    doc.body,
  );
};
