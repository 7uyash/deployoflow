import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { Node } from "./Node";
import { Connection } from "./Connection";
import { useGraph } from "../hooks/useGraph";

interface NodeCanvasProps {
  nodes: Node[];
  connections: Connection[];
  onNodesChange: (nodes: Node[]) => void;
  onConnectionsChange: (connections: Connection[]) => void;
  onNodeSelect: (nodeId: string | null) => void;
  selectedNodeId: string | null;
}

export function NodeCanvas({
  nodes,
  connections,
  onNodesChange,
  onConnectionsChange,
  onNodeSelect,
  selectedNodeId,
}: NodeCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStart, setConnectionStart] = useState<{
    nodeId: string;
    portId: string;
    type: "input" | "output";
    x: number;
    y: number;
  } | null>(null);
  const [connectionEnd, setConnectionEnd] = useState<{ x: number; y: number } | null>(null);
  const [selectionBox, setSelectionBox] = useState<{
    startX: number;
    startY: number;
    endX: number;
    endY: number;
  } | null>(null);
  const [selectedNodes, setSelectedNodes] = useState<Set<string>>(new Set());

  // Convert screen coordinates to canvas coordinates
  const screenToCanvas = useCallback(
    (screenX: number, screenY: number) => {
      if (!canvasRef.current) return { x: 0, y: 0 };
      const rect = canvasRef.current.getBoundingClientRect();
      return {
        x: (screenX - rect.left - pan.x) / zoom,
        y: (screenY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // Convert canvas coordinates to screen coordinates
  const canvasToScreen = useCallback(
    (canvasX: number, canvasY: number) => {
      return {
        x: canvasX * zoom + pan.x,
        y: canvasY * zoom + pan.y,
      };
    },
    [pan, zoom]
  );

  // Handle pan start
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return; // Only left mouse button
      if (e.target === canvasRef.current || (e.target as HTMLElement).classList.contains("node-canvas")) {
        setIsPanning(true);
        setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
        
        // Start selection box if not clicking on a node
        if (!(e.target as HTMLElement).closest(".node")) {
          const canvasPos = screenToCanvas(e.clientX, e.clientY);
          setSelectionBox({
            startX: canvasPos.x,
            startY: canvasPos.y,
            endX: canvasPos.x,
            endY: canvasPos.y,
          });
        }
      }
    },
    [pan, screenToCanvas]
  );

  // Handle pan/selection box
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        setPan({
          x: e.clientX - panStart.x,
          y: e.clientY - panStart.y,
        });
      }

      if (selectionBox) {
        const canvasPos = screenToCanvas(e.clientX, e.clientY);
        setSelectionBox({
          ...selectionBox,
          endX: canvasPos.x,
          endY: canvasPos.y,
        });
      }

      if (isConnecting && connectionStart) {
        const canvasPos = screenToCanvas(e.clientX, e.clientY);
        setConnectionEnd({ x: canvasPos.x, y: canvasPos.y });
      }
    },
    [isPanning, panStart, selectionBox, isConnecting, connectionStart, screenToCanvas]
  );

  // Handle pan/selection end
  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        setIsPanning(false);
      }

      if (selectionBox) {
        // Select nodes within selection box
        const box = {
          left: Math.min(selectionBox.startX, selectionBox.endX),
          right: Math.max(selectionBox.startX, selectionBox.endX),
          top: Math.min(selectionBox.startY, selectionBox.endY),
          bottom: Math.max(selectionBox.startY, selectionBox.endY),
        };

        const nodesInBox = nodes.filter((node) => {
          const nodeRight = node.x + 200; // Approximate node width
          const nodeBottom = node.y + 100; // Approximate node height
          return (
            node.x < box.right &&
            nodeRight > box.left &&
            node.y < box.bottom &&
            nodeBottom > box.top
          );
        });

        if (nodesInBox.length > 0) {
          setSelectedNodes(new Set(nodesInBox.map((n) => n.id)));
        }

        setSelectionBox(null);
      }

      if (isConnecting && connectionStart && connectionEnd) {
        // Find node and port at connection end
        const endNode = nodes.find((node) => {
          const nodeRight = node.x + 200;
          const nodeBottom = node.y + 100;
          return (
            connectionEnd.x >= node.x &&
            connectionEnd.x <= nodeRight &&
            connectionEnd.y >= node.y &&
            connectionEnd.y <= nodeBottom
          );
        });

        if (endNode && connectionStart.type === "output") {
          // Try to connect to input port
          const inputPort = endNode.inputs?.find((port) => {
            const portY = endNode.y + 40 + (endNode.inputs?.indexOf(port) || 0) * 25;
            return Math.abs(connectionEnd.y - portY) < 15;
          });

          if (inputPort) {
            // Create connection
            const newConnection: Connection = {
              id: `conn-${Date.now()}`,
              sourceNodeId: connectionStart.nodeId,
              sourcePortId: connectionStart.portId,
              targetNodeId: endNode.id,
              targetPortId: inputPort.id,
            };

            // Check if connection already exists
            const exists = connections.some(
              (c) =>
                c.sourceNodeId === newConnection.sourceNodeId &&
                c.targetNodeId === newConnection.targetNodeId &&
                c.sourcePortId === newConnection.sourcePortId &&
                c.targetPortId === newConnection.targetPortId
            );

            if (!exists) {
              onConnectionsChange([...connections, newConnection]);
            }
          }
        }

        setIsConnecting(false);
        setConnectionStart(null);
        setConnectionEnd(null);
      }
    },
    [isPanning, selectionBox, isConnecting, connectionStart, connectionEnd, nodes, connections, onConnectionsChange]
  );

  // Handle zoom
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(3, zoom * delta));
      
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        
        // Zoom towards mouse position
        const zoomFactor = newZoom / zoom;
        setPan({
          x: mouseX - (mouseX - pan.x) * zoomFactor,
          y: mouseY - (mouseY - pan.y) * zoomFactor,
        });
      }
      
      setZoom(newZoom);
    },
    [zoom, pan]
  );

  // Handle port connection start
  const handlePortMouseDown = useCallback(
    (nodeId: string, portId: string, type: "input" | "output", x: number, y: number) => {
      if (type === "output") {
        setIsConnecting(true);
        setConnectionStart({ nodeId, portId, type, x, y });
        setConnectionEnd({ x, y });
      }
    },
    []
  );

  // Get port position for rendering connections
  const getPortPosition = useCallback(
    (nodeId: string, portId: string, type: "input" | "output") => {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) return { x: 0, y: 0 };

      const portIndex =
        type === "input"
          ? node.inputs?.findIndex((p) => p.id === portId) ?? -1
          : node.outputs?.findIndex((p) => p.id === portId) ?? -1;

      if (portIndex === -1) return { x: 0, y: 0 };

      const screenPos = canvasToScreen(
        node.x + (type === "input" ? 0 : 200),
        node.y + 40 + portIndex * 25
      );

      return screenPos;
    },
    [nodes, canvasToScreen]
  );

  // Render connection path
  const getConnectionPath = useCallback(
    (conn: Connection) => {
      const sourcePos = getPortPosition(conn.sourceNodeId, conn.sourcePortId, "output");
      const targetPos = getPortPosition(conn.targetNodeId, conn.targetPortId, "input");

      // Curved path using cubic bezier
      const dx = targetPos.x - sourcePos.x;
      const controlPoint1 = { x: sourcePos.x + dx * 0.5, y: sourcePos.y };
      const controlPoint2 = { x: targetPos.x - dx * 0.5, y: targetPos.y };

      return `M ${sourcePos.x} ${sourcePos.y} C ${controlPoint1.x} ${controlPoint1.y}, ${controlPoint2.x} ${controlPoint2.y}, ${targetPos.x} ${targetPos.y}`;
    },
    [getPortPosition]
  );

  // Handle node position update
  const handleNodePositionChange = useCallback(
    (nodeId: string, x: number, y: number) => {
      onNodesChange(
        nodes.map((node) => (node.id === nodeId ? { ...node, x, y } : node))
      );
    },
    [nodes, onNodesChange]
  );

  // Handle node selection
  const handleNodeClick = useCallback(
    (nodeId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (e.shiftKey) {
        // Multi-select
        setSelectedNodes((prev) => {
          const newSet = new Set(prev);
          if (newSet.has(nodeId)) {
            newSet.delete(nodeId);
          } else {
            newSet.add(nodeId);
          }
          return newSet;
        });
      } else {
        setSelectedNodes(new Set([nodeId]));
        onNodeSelect(nodeId);
      }
    },
    [onNodeSelect]
  );

  // Delete selected nodes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && selectedNodes.size > 0) {
        onNodesChange(nodes.filter((node) => !selectedNodes.has(node.id)));
        onConnectionsChange(
          connections.filter(
            (conn) =>
              !selectedNodes.has(conn.sourceNodeId) &&
              !selectedNodes.has(conn.targetNodeId)
          )
        );
        setSelectedNodes(new Set());
        onNodeSelect(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedNodes, nodes, connections, onNodesChange, onConnectionsChange, onNodeSelect]);

  return (
    <div
      ref={canvasRef}
      className="node-canvas"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        cursor: isPanning ? "grabbing" : isConnecting ? "crosshair" : "grab",
        background: "var(--surface-alt)",
        backgroundImage: `
          linear-gradient(rgba(59, 130, 246, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(59, 130, 246, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
      }}
    >
      {/* SVG layer for connections */}
      <svg
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none",
          zIndex: 1,
        }}
      >
        {/* Render existing connections */}
        {connections.map((conn) => {
          const path = getConnectionPath(conn);
          return (
            <path
              key={conn.id}
              d={path}
              stroke="var(--primary)"
              strokeWidth="2"
              fill="none"
              markerEnd="url(#arrowhead)"
            />
          );
        })}

        {/* Render connection being created */}
        {isConnecting && connectionStart && connectionEnd && (
          <path
            d={`M ${connectionStart.x} ${connectionStart.y} C ${
              connectionStart.x + (connectionEnd.x - connectionStart.x) * 0.5
            } ${connectionStart.y}, ${
              connectionEnd.x - (connectionEnd.x - connectionStart.x) * 0.5
            } ${connectionEnd.y}, ${connectionEnd.x} ${connectionEnd.y}`}
            stroke="var(--primary)"
            strokeWidth="2"
            strokeDasharray="5,5"
            fill="none"
          />
        )}

        {/* Arrow marker definition */}
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="3"
            orient="auto"
          >
            <polygon points="0 0, 10 3, 0 6" fill="var(--primary)" />
          </marker>
        </defs>
      </svg>

      {/* Nodes layer */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "0 0",
          position: "absolute",
          top: 0,
          left: 0,
        }}
      >
        {nodes.map((node) => (
          <Node
            key={node.id}
            node={node}
            isSelected={selectedNodes.has(node.id) || selectedNodeId === node.id}
            onPositionChange={handleNodePositionChange}
            onClick={handleNodeClick}
            onPortMouseDown={handlePortMouseDown}
            getPortPosition={getPortPosition}
          />
        ))}
      </div>

      {/* Selection box */}
      {selectionBox && (
        <div
          style={{
            position: "absolute",
            left: Math.min(selectionBox.startX * zoom + pan.x, selectionBox.endX * zoom + pan.x),
            top: Math.min(selectionBox.startY * zoom + pan.y, selectionBox.endY * zoom + pan.y),
            width: Math.abs(selectionBox.endX - selectionBox.startX) * zoom,
            height: Math.abs(selectionBox.endY - selectionBox.startY) * zoom,
            border: "2px dashed var(--primary)",
            backgroundColor: "rgba(59, 130, 246, 0.1)",
            pointerEvents: "none",
            zIndex: 10,
          }}
        />
      )}

      {/* Zoom controls */}
      <div
        style={{
          position: "absolute",
          bottom: "1rem",
          right: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "0.5rem",
          zIndex: 100,
        }}
      >
        <button
          onClick={() => setZoom((z) => Math.min(3, z * 1.2))}
          style={{
            padding: "0.5rem",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          +
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.1, z * 0.8))}
          style={{
            padding: "0.5rem",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          −
        </button>
        <button
          onClick={() => {
            setPan({ x: 0, y: 0 });
            setZoom(1);
          }}
          style={{
            padding: "0.5rem",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "6px",
            cursor: "pointer",
            fontSize: "0.75rem",
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

