import { useState } from "react";
import { useProjectOperations, ProjectDetection } from "../hooks/useProjects";

interface ProjectSelectorProps {
  onProjectCreated: () => void;
}

export function ProjectSelector({ onProjectCreated }: ProjectSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [projectPath, setProjectPath] = useState("");
  const [projectName, setProjectName] = useState("");
  const [detection, setDetection] = useState<ProjectDetection | null>(null);
  const { detectProject, createProject, loading, error } = useProjectOperations();

  const handleBrowsePath = async () => {
    // TODO: Use Tauri's dialog API to open folder picker
    // For now, use a prompt
    const path = prompt("Enter project path:");
    if (path) {
      setProjectPath(path);
      // Auto-detect project structure
      const detected = await detectProject(path);
      if (detected) {
        setDetection(detected);
        // Suggest name from path
        const pathParts = path.split(/[/\\]/);
        const suggestedName = pathParts[pathParts.length - 1] || "Project";
        setProjectName(suggestedName);
      }
    }
  };

  const handleCreate = async () => {
    if (!projectPath || !projectName) {
      alert("Please enter project path and name");
      return;
    }

    const project = await createProject(projectName, projectPath);
    if (project) {
      setIsOpen(false);
      setProjectPath("");
      setProjectName("");
      setDetection(null);
      onProjectCreated();
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="primary"
        style={{
          padding: "0.6rem 1.2rem",
          fontSize: "0.9rem",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          gap: "0.4rem",
        }}
      >
        <span>＋</span> Add Project
      </button>
    );
  }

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
    >
      <div
        style={{
          backgroundColor: "var(--surface)",
          borderRadius: "16px",
          padding: "2rem",
          maxWidth: "500px",
          width: "90%",
          border: "1px solid rgba(107, 234, 255, 0.2)",
        }}
      >
        <h2 style={{ margin: "0 0 1.5rem", color: "#e3ecff" }}>Add New Project</h2>

        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
            Project Path
          </label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <input
              type="text"
              value={projectPath}
              onChange={(e) => setProjectPath(e.target.value)}
              placeholder="C:\Projects\my-app"
              style={{
                flex: 1,
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
              }}
            />
            <button
              onClick={handleBrowsePath}
              style={{
                padding: "0.6rem 1.2rem",
                backgroundColor: "rgba(255, 255, 255, 0.12)",
                color: "#e3ecff",
                border: "1px solid rgba(255, 255, 255, 0.25)",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 500,
                transition: "all 0.2s ease",
              }}
            >
              📁 Browse
            </button>
          </div>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
            Project Name
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="My Awesome App"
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

        {detection && (
          <div
            style={{
              marginBottom: "1rem",
              padding: "1rem",
              backgroundColor: "rgba(58, 123, 255, 0.1)",
              borderRadius: "8px",
              border: "1px solid rgba(58, 123, 255, 0.2)",
            }}
          >
            <div style={{ fontSize: "0.9rem", color: "var(--secondary)", marginBottom: "0.5rem" }}>
              Detected:
            </div>
            {detection.dockerfile_path && (
              <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                ✓ Dockerfile found
              </div>
            )}
            {detection.env_file_path && (
              <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                ✓ .env file found
              </div>
            )}
            {detection.project_type && (
              <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                ✓ {detection.project_type} project
              </div>
            )}
            {detection.build_command && (
              <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                ✓ Build: {detection.build_command}
              </div>
            )}
          </div>
        )}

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

        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
          <button
            onClick={() => setIsOpen(false)}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: "rgba(255, 255, 255, 0.12)",
              color: "#e3ecff",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: 500,
              transition: "all 0.2s ease",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={loading || !projectPath || !projectName}
            className="primary"
            style={{
              padding: "0.6rem 1.2rem",
              fontSize: "0.9rem",
              fontWeight: 600,
              opacity: loading || !projectPath || !projectName ? 0.5 : 1,
              cursor: loading || !projectPath || !projectName ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Creating..." : "✨ Create Project"}
          </button>
        </div>
      </div>
    </div>
  );
}

