import { useState } from "react";
import { RunContainerConfig, useContainerOperations } from "../hooks/useContainers";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";

interface RunContainerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContainerCreated: () => void;
  defaultImage?: string;
}

export function RunContainerModal({
  isOpen,
  onClose,
  onContainerCreated,
  defaultImage = "",
}: RunContainerModalProps) {
  const [image, setImage] = useState(defaultImage);
  const [name, setName] = useState("");
  const [ports, setPorts] = useState<string[]>([""]);
  const [envVars, setEnvVars] = useState<string[]>([""]);
  const [volumes, setVolumes] = useState<string[]>([""]);
  const [command, setCommand] = useState("");
  const [detach, setDetach] = useState(true);

  const { runContainer, loading, error } = useContainerOperations();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();

  if (!isOpen) return null;

  const handleAddPort = () => {
    setPorts([...ports, ""]);
  };

  const handleRemovePort = (index: number) => {
    setPorts(ports.filter((_, i) => i !== index));
  };

  const handlePortChange = (index: number, value: string) => {
    const newPorts = [...ports];
    newPorts[index] = value;
    setPorts(newPorts);
  };

  const handleAddEnvVar = () => {
    setEnvVars([...envVars, ""]);
  };

  const handleRemoveEnvVar = (index: number) => {
    setEnvVars(envVars.filter((_, i) => i !== index));
  };

  const handleEnvVarChange = (index: number, value: string) => {
    const newEnvVars = [...envVars];
    newEnvVars[index] = value;
    setEnvVars(newEnvVars);
  };

  const handleAddVolume = () => {
    setVolumes([...volumes, ""]);
  };

  const handleRemoveVolume = (index: number) => {
    setVolumes(volumes.filter((_, i) => i !== index));
  };

  const handleVolumeChange = (index: number, value: string) => {
    const newVolumes = [...volumes];
    newVolumes[index] = value;
    setVolumes(newVolumes);
  };

  const handleRun = async () => {
    if (!image.trim()) {
      showError("Image name is required");
      return;
    }

    const config: RunContainerConfig = {
      image: image.trim(),
      detach,
    };

    if (name.trim()) {
      config.name = name.trim();
    }

    const validPorts = ports.filter((p) => p.trim() !== "");
    if (validPorts.length > 0) {
      config.ports = validPorts;
    }

    const validEnvVars = envVars.filter((e) => e.trim() !== "");
    if (validEnvVars.length > 0) {
      config.env_vars = validEnvVars;
    }

    const validVolumes = volumes.filter((v) => v.trim() !== "");
    if (validVolumes.length > 0) {
      config.volumes = validVolumes;
    }

    if (command.trim()) {
      config.command = command.trim().split(/\s+/);
    }

    addEvent("container", "in_progress", "Running Container", `Starting ${image}...`, {
      image,
      name: name || undefined,
    });

    const result = await runContainer(config);

    if (result.success) {
      success(`Container started successfully${result.containerId ? ` (ID: ${result.containerId.substring(0, 12)})` : ""}`);
      addEvent("container", "success", "Container Started", `Started ${image}`, {
        image,
        containerId: result.containerId,
        name: name || undefined,
      });
      onContainerCreated();
      handleClose();
    } else {
      showError(result.error || "Failed to run container");
      addEvent("container", "error", "Run Failed", result.error || "Failed to run container", {
        image,
        error: result.error,
      });
    }
  };

  const handleClose = () => {
    setImage(defaultImage);
    setName("");
    setPorts([""]);
    setEnvVars([""]);
    setVolumes([""]);
    setCommand("");
    setDetach(true);
    onClose();
  };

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
      onClick={handleClose}
    >
      <div
        style={{
          backgroundColor: "var(--surface)",
          borderRadius: "16px",
          padding: "2rem",
          maxWidth: "600px",
          width: "90%",
          maxHeight: "90vh",
          overflowY: "auto",
          border: "1px solid rgba(107, 234, 255, 0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: "0 0 1.5rem", color: "#e3ecff" }}>Run Container</h2>

        {error && (
          <div
            style={{
              marginBottom: "1rem",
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

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Docker Image <span style={{ color: "#ff6b6b" }}>*</span>
            </label>
            <input
              type="text"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="nginx:latest"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Container Name (optional)
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="my-container"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Port Mappings (optional)
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {ports.map((port, index) => (
                <div key={index} style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="text"
                    value={port}
                    onChange={(e) => handlePortChange(index, e.target.value)}
                    placeholder="8080:80"
                    style={{
                      flex: 1,
                      padding: "0.6rem",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: "6px",
                      color: "#e3ecff",
                    }}
                  />
                  {ports.length > 1 && (
                    <button
                      onClick={() => handleRemovePort(index)}
                      style={{
                        padding: "0.6rem",
                        backgroundColor: "rgba(255, 107, 107, 0.2)",
                        color: "#ff6b6b",
                        border: "1px solid rgba(255, 107, 107, 0.3)",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={handleAddPort}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(58, 123, 255, 0.2)",
                  color: "var(--primary)",
                  border: "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  alignSelf: "flex-start",
                }}
              >
                + Add Port
              </button>
            </div>
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
              Format: host_port:container_port (e.g., 8080:80)
            </div>
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Environment Variables (optional)
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {envVars.map((envVar, index) => (
                <div key={index} style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="text"
                    value={envVar}
                    onChange={(e) => handleEnvVarChange(index, e.target.value)}
                    placeholder="NODE_ENV=production"
                    style={{
                      flex: 1,
                      padding: "0.6rem",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: "6px",
                      color: "#e3ecff",
                    }}
                  />
                  {envVars.length > 1 && (
                    <button
                      onClick={() => handleRemoveEnvVar(index)}
                      style={{
                        padding: "0.6rem",
                        backgroundColor: "rgba(255, 107, 107, 0.2)",
                        color: "#ff6b6b",
                        border: "1px solid rgba(255, 107, 107, 0.3)",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={handleAddEnvVar}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(58, 123, 255, 0.2)",
                  color: "var(--primary)",
                  border: "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  alignSelf: "flex-start",
                }}
              >
                + Add Env Var
              </button>
            </div>
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
              Format: KEY=value
            </div>
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Volume Mappings (optional)
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {volumes.map((volume, index) => (
                <div key={index} style={{ display: "flex", gap: "0.5rem" }}>
                  <input
                    type="text"
                    value={volume}
                    onChange={(e) => handleVolumeChange(index, e.target.value)}
                    placeholder="./data:/app/data"
                    style={{
                      flex: 1,
                      padding: "0.6rem",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                      borderRadius: "6px",
                      color: "#e3ecff",
                    }}
                  />
                  {volumes.length > 1 && (
                    <button
                      onClick={() => handleRemoveVolume(index)}
                      style={{
                        padding: "0.6rem",
                        backgroundColor: "rgba(255, 107, 107, 0.2)",
                        color: "#ff6b6b",
                        border: "1px solid rgba(255, 107, 107, 0.3)",
                        borderRadius: "6px",
                        cursor: "pointer",
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={handleAddVolume}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(58, 123, 255, 0.2)",
                  color: "var(--primary)",
                  border: "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                  alignSelf: "flex-start",
                }}
              >
                + Add Volume
              </button>
            </div>
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
              Format: host_path:container_path
            </div>
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
              Command (optional)
            </label>
            <input
              type="text"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="npm start"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
              }}
            />
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
              Override the default command (space-separated)
            </div>
          </div>

          <div>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={detach}
                onChange={(e) => setDetach(e.target.checked)}
                style={{ cursor: "pointer" }}
              />
              <span style={{ color: "rgba(255, 255, 255, 0.8)" }}>Run in detached mode (background)</span>
            </label>
          </div>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end", marginTop: "1.5rem" }}>
          <button
            onClick={handleClose}
            disabled={loading}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              color: "#e3ecff",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "6px",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleRun}
            disabled={loading || !image.trim()}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: loading || !image.trim() ? "rgba(58, 123, 255, 0.3)" : "var(--primary)",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              cursor: loading || !image.trim() ? "not-allowed" : "pointer",
              fontWeight: 600,
            }}
          >
            {loading ? "Starting..." : "Run Container"}
          </button>
        </div>
      </div>
    </div>
  );
}

