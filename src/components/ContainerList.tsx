import { useState } from "react";
import { Container } from "../hooks/useContainers";
import { useContainerOperations } from "../hooks/useContainers";
import { StreamLogViewer } from "./StreamLogViewer";
import { RunContainerModal } from "./RunContainerModal";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";

interface ContainerListProps {
  containers: Container[];
  onRefresh: () => void;
}

export function ContainerList({ containers, onRefresh }: ContainerListProps) {
  const { stopContainer, removeContainer } = useContainerOperations();
  const [selectedContainer, setSelectedContainer] = useState<Container | null>(null);
  const [runModalOpen, setRunModalOpen] = useState(false);
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();

  const handleStop = async (containerId: string) => {
    const container = containers.find((c) => c.id === containerId);
    addEvent("container", "in_progress", "Stopping Container", `Stopping ${container?.name || containerId}...`, {
      containerId,
      containerName: container?.name,
    });
    const result = await stopContainer(containerId);
    if (result.success) {
      success("Container stopped successfully");
      addEvent("container", "success", "Container Stopped", `Stopped ${container?.name || containerId}`, {
        containerId,
        containerName: container?.name,
      });
      onRefresh();
    } else {
      showError(result.error || "Failed to stop container");
      addEvent("container", "error", "Stop Failed", result.error || "Failed to stop container", {
        containerId,
        error: result.error,
      });
    }
  };

  const handleRemove = async (containerId: string) => {
    if (!confirm("Are you sure you want to remove this container?")) return;
    const container = containers.find((c) => c.id === containerId);
    addEvent("container", "in_progress", "Removing Container", `Removing ${container?.name || containerId}...`, {
      containerId,
      containerName: container?.name,
    });
    const result = await removeContainer(containerId);
    if (result.success) {
      success("Container removed successfully");
      addEvent("container", "success", "Container Removed", `Removed ${container?.name || containerId}`, {
        containerId,
        containerName: container?.name,
      });
      onRefresh();
    } else {
      showError(result.error || "Failed to remove container");
      addEvent("container", "error", "Remove Failed", result.error || "Failed to remove container", {
        containerId,
        error: result.error,
      });
    }
  };

  if (containers.length === 0) {
    return (
      <div style={{ padding: "1rem", color: "rgba(255, 255, 255, 0.6)", textAlign: "center" }}>
        No containers found
      </div>
    );
  }

  return (
    <>
      <div style={{ marginBottom: "1rem", display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={() => setRunModalOpen(true)}
          style={{
            padding: "0.6rem 1.2rem",
            backgroundColor: "var(--primary)",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "0.9rem",
          }}
        >
          + Run Container
        </button>
      </div>
      <div className="container-list" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {containers.map((container) => {
        const isRunning = container.status.toLowerCase().includes("up");
        return (
          <div
            key={container.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.75rem",
              backgroundColor: "rgba(255, 255, 255, 0.04)",
              borderRadius: "8px",
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    backgroundColor: isRunning ? "#56F59A" : "#ff6b6b",
                  }}
                />
                <strong style={{ color: "#e3ecff" }}>{container.name || container.id.substring(0, 12)}</strong>
                <span style={{ color: "rgba(255, 255, 255, 0.5)", fontSize: "0.85rem" }}>
                  {container.image}
                </span>
              </div>
              <div style={{ marginTop: "0.25rem", fontSize: "0.8rem", color: "rgba(255, 255, 255, 0.6)" }}>
                {container.status}
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                onClick={() => setSelectedContainer(container)}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(58, 123, 255, 0.2)",
                  color: "var(--primary)",
                  border: "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                }}
              >
                Logs
              </button>
              {isRunning && (
                <button
                  onClick={() => handleStop(container.id)}
                  style={{
                    padding: "0.4rem 0.8rem",
                    backgroundColor: "rgba(255, 107, 107, 0.2)",
                    color: "#ff6b6b",
                    border: "1px solid rgba(255, 107, 107, 0.3)",
                    borderRadius: "6px",
                    cursor: "pointer",
                    fontSize: "0.85rem",
                  }}
                >
                  Stop
                </button>
              )}
              <button
                onClick={() => handleRemove(container.id)}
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
                Remove
              </button>
            </div>
          </div>
        );
      })}
      {selectedContainer && (
        <StreamLogViewer
          containerId={selectedContainer.id}
          containerName={selectedContainer.name || selectedContainer.id.substring(0, 12)}
          isOpen={!!selectedContainer}
          onClose={() => setSelectedContainer(null)}
        />
      )}
      </div>
      <RunContainerModal
        isOpen={runModalOpen}
        onClose={() => setRunModalOpen(false)}
        onContainerCreated={() => {
          onRefresh();
        }}
      />
    </>
  );
}

