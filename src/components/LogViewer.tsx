import { useEffect, useRef, useState } from "react";

interface LogViewerProps {
  logs: string;
  autoScroll?: boolean;
  className?: string;
}

export function LogViewer({ logs, autoScroll = true, className = "" }: LogViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldScroll, setShouldScroll] = useState(autoScroll);

  useEffect(() => {
    if (autoScroll && shouldScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll, shouldScroll]);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setShouldScroll(isAtBottom);
    }
  };

  const lines = logs.split("\n");

  return (
    <div className={`log-viewer ${className}`}>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="log-container"
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: "13px",
          lineHeight: "1.6",
          backgroundColor: "#0b111f",
          color: "#e3ecff",
          padding: "1rem",
          borderRadius: "8px",
          overflowY: "auto",
          maxHeight: "400px",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {lines.length === 0 ? (
          <div style={{ color: "rgba(255, 255, 255, 0.5)", fontStyle: "italic" }}>
            No logs available
          </div>
        ) : (
          lines.map((line, index) => {
            const isError = line.startsWith("[ERROR]");
            const color = isError ? "#ff6b6b" : "#e3ecff";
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
  );
}

