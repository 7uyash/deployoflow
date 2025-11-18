import { useEffect, useRef, useState } from "react";
import { useStreamLogs } from "../hooks/useStreamLogs";

interface StreamLogViewerProps {
  containerId: string;
  containerName: string;
  isOpen: boolean;
  onClose: () => void;
}

export function StreamLogViewer({ containerId, containerName, isOpen, onClose }: StreamLogViewerProps) {
  const { logs, logTypes, streaming, error, startStreaming, stopStreaming, clearLogs } = useStreamLogs(
    isOpen ? containerId : null
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  // Start streaming when modal opens
  useEffect(() => {
    if (isOpen && containerId) {
      startStreaming(100); // Start with last 100 lines
    } else {
      stopStreaming();
    }
  }, [isOpen, containerId]);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setAutoScroll(isAtBottom);
    }
  };

  const getLineColor = (type: "stdout" | "stderr" | "error" | "warning" | "info") => {
    switch (type) {
      case "error":
        return "#ff6b6b";
      case "warning":
        return "#ffba3a";
      case "info":
        return "#6BEAFF";
      case "stderr":
        return "#ffba3a";
      default:
        return "#e3ecff";
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        style={{
          backgroundColor: "#131a2c",
          borderRadius: "12px",
          padding: "1.5rem",
          width: "90%",
          maxWidth: "900px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <div>
            <h2 style={{ margin: 0, color: "#e3ecff", fontSize: "1.2rem" }}>Container Logs</h2>
            <p style={{ margin: "0.25rem 0 0 0", color: "rgba(255, 255, 255, 0.6)", fontSize: "0.85rem" }}>
              {containerName}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#e3ecff",
              fontSize: "1.5rem",
              cursor: "pointer",
              padding: "0.25rem 0.5rem",
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "0.5rem",
            padding: "0.5rem",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            borderRadius: "6px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: streaming ? "#56F59A" : "#ff6b6b",
              }}
            />
            <span style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.6)" }}>
              {streaming ? "Streaming..." : "Stopped"}
            </span>
            {logs.length > 0 && (
              <span style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.6)" }}>
                ({logs.length} lines)
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                fontSize: "0.85rem",
                color: "rgba(255, 255, 255, 0.6)",
                cursor: "pointer",
              }}
            >
              <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
              Auto-scroll
            </label>
            {logs.length > 0 && (
              <button
                onClick={clearLogs}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(255, 255, 255, 0.1)",
                  color: "#e3ecff",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(255, 107, 107, 0.1)",
              border: "1px solid rgba(255, 107, 107, 0.3)",
              borderRadius: "6px",
              color: "#ff6b6b",
              fontSize: "0.85rem",
              marginBottom: "0.5rem",
            }}
          >
            {error}
          </div>
        )}

        <div
          ref={containerRef}
          onScroll={handleScroll}
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "13px",
            lineHeight: "1.6",
            backgroundColor: "#0b111f",
            color: "#e3ecff",
            padding: "1rem",
            borderRadius: "8px",
            overflowY: "auto",
            flex: 1,
            minHeight: "300px",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {logs.length === 0 ? (
            <div style={{ color: "rgba(255, 255, 255, 0.5)", fontStyle: "italic" }}>
              {streaming ? "Waiting for logs..." : "No logs available"}
            </div>
          ) : (
            logs.map((line, index) => {
              const type = logTypes[index] || "stdout";
              const color = getLineColor(type);
              return (
                <div
                  key={index}
                  style={{
                    color,
                    marginBottom: "2px",
                  }}
                >
                  {line}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

