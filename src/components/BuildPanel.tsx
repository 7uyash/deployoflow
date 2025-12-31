import { useState, useEffect, useRef } from "react";
import { useBuild } from "../hooks/useBuild";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";
import { parseBuildError } from "../utils/errorParser";

interface BuildPanelProps {
  defaultTag?: string;
  defaultContextPath?: string;
  defaultDockerfile?: string;
}

export function BuildPanel({
  defaultTag = "deployoflow:latest",
  defaultContextPath = ".",
  defaultDockerfile,
}: BuildPanelProps) {
  const [tag, setTag] = useState(defaultTag);
  const [contextPath, setContextPath] = useState(defaultContextPath);
  const [dockerfile, setDockerfile] = useState(defaultDockerfile || "");
  const [buildArgs, setBuildArgs] = useState<Array<[string, string]>>([["", ""]]);
  const { loading, error, logs, logTypes, buildImage, clearLogs } = useBuild();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();
  const containerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
      setAutoScroll(isAtBottom);
    }
  };

  const handleBuild = async () => {
    if (!tag || !contextPath) {
      showError("Please provide image tag and context path");
      return;
    }

    const validBuildArgs = buildArgs.filter(([key, value]) => key.trim() && value.trim());
    addEvent("build", "in_progress", "Building Docker Image", `Building ${tag}...`, { tag, contextPath });
    const result = await buildImage(
      contextPath,
      tag,
      dockerfile || undefined,
      validBuildArgs.length > 0 ? validBuildArgs : undefined
    );
    if (result.success) {
      success(`Successfully built image ${tag}`);
      addEvent("build", "success", "Build Complete", `Successfully built ${tag}`, { tag });
    } else if (result.error) {
      const parsedError = parseBuildError(result.error);
      const errorMessage = `${parsedError.title}: ${parsedError.message}\n\nSuggestions:\n${parsedError.suggestions.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
      showError(errorMessage);
      addEvent("build", "error", "Build Failed", parsedError.message, { tag, error: result.error });
    }
  };

  const getLineColor = (type: "stdout" | "stderr" | "error" | "info") => {
    switch (type) {
      case "error":
        return "#ff6b6b";
      case "stderr":
        return "#ffba3a";
      case "info":
        return "#6BEAFF";
      default:
        return "#e3ecff";
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", width: "100%", boxSizing: "border-box" }}>
      <div>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            color: "rgba(255, 255, 255, 0.8)",
            fontSize: "0.9rem",
          }}
        >
          Image Tag
        </label>
        <input
          type="text"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="myapp:latest"
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.6rem",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "6px",
            color: "#e3ecff",
            fontSize: "0.9rem",
          }}
        />
      </div>

      <div>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            color: "rgba(255, 255, 255, 0.8)",
            fontSize: "0.9rem",
          }}
        >
          Context Path
        </label>
        <input
          type="text"
          value={contextPath}
          onChange={(e) => setContextPath(e.target.value)}
          placeholder="."
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.6rem",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "6px",
            color: "#e3ecff",
            fontSize: "0.9rem",
          }}
        />
      </div>

      <div>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            color: "rgba(255, 255, 255, 0.8)",
            fontSize: "0.9rem",
          }}
        >
          Dockerfile (optional)
        </label>
        <input
          type="text"
          value={dockerfile}
          onChange={(e) => setDockerfile(e.target.value)}
          placeholder="Dockerfile"
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.6rem",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "6px",
            color: "#e3ecff",
            fontSize: "0.9rem",
          }}
        />
      </div>

      <div style={{ width: "100%", boxSizing: "border-box" }}>
        <label
          style={{
            display: "block",
            marginBottom: "0.5rem",
            color: "rgba(255, 255, 255, 0.8)",
            fontSize: "0.9rem",
          }}
        >
          Build Arguments (optional)
        </label>
        <div style={{ 
          display: "flex", 
          flexDirection: "column", 
          gap: "0.5rem",
          width: "100%",
          boxSizing: "border-box"
        }}>
          {buildArgs.map((arg, index) => (
            <div 
              key={index} 
              style={{ 
                display: "flex", 
                gap: "0.5rem",
                width: "100%",
                boxSizing: "border-box",
                minWidth: 0
              }}
            >
              <input
                type="text"
                value={arg[0]}
                onChange={(e) => {
                  const newArgs = [...buildArgs];
                  newArgs[index] = [e.target.value, arg[1]];
                  setBuildArgs(newArgs);
                }}
                placeholder="KEY"
                disabled={loading}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
              <input
                type="text"
                value={arg[1]}
                onChange={(e) => {
                  const newArgs = [...buildArgs];
                  newArgs[index] = [arg[0], e.target.value];
                  setBuildArgs(newArgs);
                }}
                placeholder="value"
                disabled={loading}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                  fontSize: "0.9rem",
                  boxSizing: "border-box",
                }}
              />
              {buildArgs.length > 1 && (
                <button
                  onClick={() => setBuildArgs(buildArgs.filter((_, i) => i !== index))}
                  disabled={loading}
                  style={{
                    padding: "0.6rem 0.75rem",
                    backgroundColor: "rgba(255, 107, 107, 0.2)",
                    color: "#ff6b6b",
                    border: "1px solid rgba(255, 107, 107, 0.3)",
                    borderRadius: "6px",
                    cursor: loading ? "not-allowed" : "pointer",
                    flexShrink: 0,
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={(e) => {
                    if (!loading) {
                      e.currentTarget.style.backgroundColor = "rgba(255, 107, 107, 0.3)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!loading) {
                      e.currentTarget.style.backgroundColor = "rgba(255, 107, 107, 0.2)";
                    }
                  }}
                >
                  ×
                </button>
              )}
            </div>
          ))}
          <button
            onClick={() => setBuildArgs([...buildArgs, ["", ""]])}
            disabled={loading}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "rgba(58, 123, 255, 0.25)",
              color: "var(--primary)",
              border: "1px solid rgba(58, 123, 255, 0.4)",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
              alignSelf: "flex-start",
              transition: "all 0.2s ease",
              width: "auto",
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.backgroundColor = "rgba(58, 123, 255, 0.35)";
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.backgroundColor = "rgba(58, 123, 255, 0.25)";
              }
            }}
          >
            + Add Build Arg
          </button>
        </div>
        <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
          Format: KEY=value (passed as --build-arg KEY=value)
        </div>
      </div>

      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button
          onClick={handleBuild}
          disabled={loading || !tag || !contextPath}
          className="primary"
          style={{
            flex: 1,
            opacity: loading || !tag || !contextPath ? 0.5 : 1,
            cursor: loading || !tag || !contextPath ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Building..." : "Build Image"}
        </button>
        {logs.length > 0 && (
          <button
            onClick={clearLogs}
            disabled={loading}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: "rgba(255, 255, 255, 0.12)",
              color: "#e3ecff",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "0.9rem",
              fontWeight: 500,
              transition: "all 0.2s ease",
            }}
          >
            🗑 Clear
          </button>
        )}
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
          }}
        >
          {error}
        </div>
      )}

      {logs.length > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "0.5rem",
          }}
        >
          <span style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.6)" }}>
            Build Output ({logs.length} lines)
          </span>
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
            <input
              type="checkbox"
              checked={autoScroll}
              onChange={(e) => setAutoScroll(e.target.checked)}
            />
            Auto-scroll
          </label>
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
          maxHeight: "400px",
          minHeight: "200px",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
        }}
      >
        {logs.length === 0 ? (
          <div style={{ color: "rgba(255, 255, 255, 0.5)", fontStyle: "italic" }}>
            {loading ? "Starting build..." : "No build output. Click 'Build Image' to start."}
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
  );
}

