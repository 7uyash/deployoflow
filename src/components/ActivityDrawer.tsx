import { useState } from "react";
import { useActivity, ActivityEvent, ActivityType } from "../hooks/useActivity";

interface ActivityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ActivityDrawer({ isOpen, onClose }: ActivityDrawerProps) {
  const { events, clearEvents, getEventsByType } = useActivity();
  const [filter, setFilter] = useState<ActivityType | "all">("all");

  const filteredEvents = filter === "all" ? events : getEventsByType(filter);

  const getStatusColor = (status: ActivityEvent["status"]) => {
    switch (status) {
      case "success":
        return "#56F59A";
      case "error":
        return "#ff6b6b";
      case "warning":
        return "#ffba3a";
      case "in_progress":
        return "#3A7BFF";
      default:
        return "rgba(255, 255, 255, 0.6)";
    }
  };

  const getTypeIcon = (type: ActivityType) => {
    switch (type) {
      case "build":
        return "🔨";
      case "push":
        return "📤";
      case "deploy":
        return "🚀";
      case "container":
        return "📦";
      case "system":
        return "⚙️";
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (seconds < 60) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          zIndex: 999,
        }}
        onClick={onClose}
      />
      {/* Drawer */}
      <div
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          width: "400px",
          maxWidth: "90vw",
          backgroundColor: "#131a2c",
          borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
          zIndex: 1000,
          display: "flex",
          flexDirection: "column",
          boxShadow: "-4px 0 12px rgba(0, 0, 0, 0.3)",
          animation: "slideInRight 0.3s ease-out",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: "1.5rem",
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0, color: "#e3ecff", fontSize: "1.2rem" }}>Activity</h2>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            {events.length > 0 && (
              <button
                onClick={clearEvents}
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
        </div>

        {/* Filters */}
        <div
          style={{
            padding: "1rem 1.5rem",
            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
            display: "flex",
            gap: "0.5rem",
            flexWrap: "wrap",
          }}
        >
          {(["all", "build", "push", "deploy", "container", "system"] as const).map((type) => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              style={{
                padding: "0.4rem 0.8rem",
                backgroundColor: filter === type ? "rgba(58, 123, 255, 0.2)" : "rgba(255, 255, 255, 0.05)",
                color: filter === type ? "var(--primary)" : "rgba(255, 255, 255, 0.6)",
                border: `1px solid ${filter === type ? "rgba(58, 123, 255, 0.3)" : "rgba(255, 255, 255, 0.1)"}`,
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "0.85rem",
                textTransform: "capitalize",
              }}
            >
              {type === "all" ? "All" : type}
            </button>
          ))}
        </div>

        {/* Events List */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "1rem",
          }}
        >
          {filteredEvents.length === 0 ? (
            <div
              style={{
                padding: "2rem",
                textAlign: "center",
                color: "rgba(255, 255, 255, 0.5)",
                fontStyle: "italic",
              }}
            >
              No activity events
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {filteredEvents.map((event) => (
                <div
                  key={event.id}
                  style={{
                    padding: "1rem",
                    backgroundColor: "rgba(255, 255, 255, 0.04)",
                    borderRadius: "8px",
                    borderLeft: `3px solid ${getStatusColor(event.status)}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                    <span style={{ fontSize: "1.2rem" }}>{getTypeIcon(event.type)}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: "0.25rem",
                        }}
                      >
                        <strong style={{ color: "#e3ecff", fontSize: "0.9rem" }}>{event.title}</strong>
                        <span
                          style={{
                            fontSize: "0.75rem",
                            color: "rgba(255, 255, 255, 0.5)",
                            whiteSpace: "nowrap",
                            marginLeft: "0.5rem",
                          }}
                        >
                          {formatTime(event.timestamp)}
                        </span>
                      </div>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "0.85rem",
                          color: "rgba(255, 255, 255, 0.7)",
                          wordBreak: "break-word",
                        }}
                      >
                        {event.message}
                      </p>
                      {event.metadata && Object.keys(event.metadata).length > 0 && (
                        <div
                          style={{
                            marginTop: "0.5rem",
                            padding: "0.5rem",
                            backgroundColor: "rgba(0, 0, 0, 0.2)",
                            borderRadius: "4px",
                            fontSize: "0.75rem",
                            fontFamily: "'JetBrains Mono', monospace",
                            color: "rgba(255, 255, 255, 0.6)",
                          }}
                        >
                          {Object.entries(event.metadata).map(([key, value]) => (
                            <div key={key}>
                              <strong>{key}:</strong> {String(value)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

