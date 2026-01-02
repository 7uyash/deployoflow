import { useRef, useState, useCallback, useEffect } from "react";
import { Node as NodeType, NodePort } from "../types/graph";

interface NodeProps {
  node: NodeType;
  isSelected: boolean;
  onPositionChange: (nodeId: string, x: number, y: number) => void;
  onClick: (nodeId: string, e: React.MouseEvent) => void;
  onPortMouseDown: (
    nodeId: string,
    portId: string,
    type: "input" | "output",
    x: number,
    y: number
  ) => void;
  getPortPosition: (
    nodeId: string,
    portId: string,
    type: "input" | "output"
  ) => { x: number; y: number };
}

export function Node({
  node,
  isSelected,
  onPositionChange,
  onClick,
  onPortMouseDown,
  getPortPosition,
}: NodeProps) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.target instanceof HTMLElement && e.target.classList.contains("node-port")) {
      return; // Don't drag when clicking on port
    }

    e.stopPropagation();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - node.x,
      y: e.clientY - node.y,
    });
  };


  // Attach global mouse events for dragging
  useEffect(() => {
    if (isDragging) {
      const handleGlobalMouseMove = (e: MouseEvent) => {
        const newX = e.clientX - dragStart.x;
        const newY = e.clientY - dragStart.y;
        onPositionChange(node.id, newX, newY);
      };

      const handleGlobalMouseUp = () => {
        setIsDragging(false);
      };

      window.addEventListener("mousemove", handleGlobalMouseMove);
      window.addEventListener("mouseup", handleGlobalMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleGlobalMouseMove);
        window.removeEventListener("mouseup", handleGlobalMouseUp);
      };
    }
  }, [isDragging, dragStart, node.id, onPositionChange]);

  const handlePortMouseDown = (
    e: React.MouseEvent,
    portId: string,
    type: "input" | "output"
  ) => {
    e.stopPropagation();
    const rect = nodeRef.current?.getBoundingClientRect();
    if (rect) {
      const portIndex =
        type === "input"
          ? node.inputs?.findIndex((p) => p.id === portId) ?? -1
          : node.outputs?.findIndex((p) => p.id === portId) ?? -1;

      if (portIndex !== -1) {
        const portY = rect.top + 40 + portIndex * 25;
        const portX = type === "input" ? rect.left : rect.right;
        onPortMouseDown(node.id, portId, type, portX, portY);
      }
    }
  };

  const getStatusColor = () => {
    switch (node.status) {
      case "running":
        return "var(--primary)";
      case "success":
        return "var(--accent)";
      case "error":
        return "var(--danger)";
      case "pending":
        return "var(--warning)";
      default:
        return "var(--text-muted)";
    }
  };

  return (
    <div
      ref={nodeRef}
      className="node"
      onClick={(e) => onClick(node.id, e)}
      onMouseDown={handleMouseDown}
      style={{
        position: "absolute",
        left: node.x,
        top: node.y,
        width: 200,
        minHeight: 100,
        background: "var(--surface)",
        border: `2px solid ${isSelected ? "var(--primary)" : "var(--border)"}`,
        borderRadius: "12px",
        boxShadow: isSelected
          ? "0 4px 16px var(--primary-glow)"
          : "var(--shadow-md)",
        cursor: isDragging ? "grabbing" : "grab",
        transition: isDragging ? "none" : "all 0.2s ease",
        zIndex: isSelected ? 10 : 1,
        pointerEvents: "auto",
      }}
    >
      {/* Node header */}
      <div
        style={{
          padding: "0.75rem",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: "0.5rem",
          background: isSelected
            ? "rgba(59, 130, 246, 0.1)"
            : "var(--surface-alt)",
          borderRadius: "10px 10px 0 0",
        }}
      >
        <span style={{ fontSize: "1.2rem" }}>{node.icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: "0.9rem",
              color: "var(--text-primary)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {node.title}
          </div>
          <div
            style={{
              fontSize: "0.7rem",
              color: "var(--text-muted)",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            {node.type}
          </div>
        </div>
        {node.status && (
          <div
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: getStatusColor(),
              boxShadow: `0 0 8px ${getStatusColor()}`,
            }}
          />
        )}
      </div>

      {/* Input ports */}
      {node.inputs && node.inputs.length > 0 && (
        <div
          style={{
            position: "absolute",
            left: -8,
            top: 40,
            display: "flex",
            flexDirection: "column",
            gap: "5px",
          }}
        >
          {node.inputs.map((port) => (
            <div
              key={port.id}
              className="node-port node-port-input"
              onMouseDown={(e) => handlePortMouseDown(e, port.id, "input")}
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "50%",
                background: "var(--surface)",
                border: "2px solid var(--primary)",
                cursor: "crosshair",
                position: "relative",
              }}
              title={port.label}
            >
              <div
                style={{
                  position: "absolute",
                  right: "20px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "0.7rem",
                  color: "var(--text-secondary)",
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                }}
              >
                {port.label}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Node body */}
      <div style={{ padding: "0.75rem", minHeight: "40px" }}>
        {node.collapsed ? (
          <div
            style={{
              fontSize: "0.75rem",
              color: "var(--text-muted)",
              fontStyle: "italic",
            }}
          >
            Click to expand
          </div>
        ) : (
          <div
            style={{
              fontSize: "0.8rem",
              color: "var(--text-secondary)",
            }}
          >
            {node.type === "build" && "Build Docker image"}
            {node.type === "push" && "Push to registry"}
            {node.type === "deploy" && "Deploy to platform"}
            {node.type === "logs" && "View logs"}
            {node.type === "environment" && "Environment variables"}
            {node.type === "secrets" && "Manage secrets"}
          </div>
        )}
      </div>

      {/* Output ports */}
      {node.outputs && node.outputs.length > 0 && (
        <div
          style={{
            position: "absolute",
            right: -8,
            top: 40,
            display: "flex",
            flexDirection: "column",
            gap: "5px",
          }}
        >
          {node.outputs.map((port) => (
            <div
              key={port.id}
              className="node-port node-port-output"
              onMouseDown={(e) => handlePortMouseDown(e, port.id, "output")}
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "50%",
                background: "var(--surface)",
                border: "2px solid var(--accent)",
                cursor: "crosshair",
                position: "relative",
              }}
              title={port.label}
            >
              <div
                style={{
                  position: "absolute",
                  left: "20px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: "0.7rem",
                  color: "var(--text-secondary)",
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                }}
              >
                {port.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

