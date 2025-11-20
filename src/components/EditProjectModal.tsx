import { useState, useEffect } from "react";
import { Project, useProjectOperations } from "../hooks/useProjects";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";

interface EditProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project | null;
  onProjectUpdated: () => void;
}

export function EditProjectModal({
  isOpen,
  onClose,
  project,
  onProjectUpdated,
}: EditProjectModalProps) {
  const [projectName, setProjectName] = useState("");
  const [projectPath, setProjectPath] = useState("");
  const { updateProject, loading, error } = useProjectOperations();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();

  useEffect(() => {
    if (project) {
      setProjectName(project.name);
      setProjectPath(project.path);
    }
  }, [project]);

  if (!isOpen || !project) return null;

  const handleBrowsePath = async () => {
    // TODO: Use Tauri's dialog API to open folder picker
    // For now, use a prompt
    const path = prompt("Enter project path:", projectPath);
    if (path) {
      setProjectPath(path);
    }
  };

  const handleSave = async () => {
    if (!projectName.trim() || !projectPath.trim()) {
      showError("Project name and path are required");
      return;
    }

    const updatedProject: Project = {
      ...project,
      name: projectName.trim(),
      path: projectPath.trim(),
      updated_at: new Date().toISOString(),
    };

    addEvent("system", "in_progress", "Updating Project", `Updating ${project.name}...`, {
      projectId: project.id,
      projectName: project.name,
    });

    const result = await updateProject(updatedProject);

    if (result) {
      success(`Project "${projectName}" updated successfully`);
      addEvent("system", "success", "Project Updated", `Updated ${projectName}`, {
        projectId: project.id,
        projectName,
      });
      onProjectUpdated();
      onClose();
    } else {
      showError("Failed to update project");
      addEvent("system", "error", "Update Failed", "Failed to update project", {
        projectId: project.id,
        projectName,
      });
    }
  };

  const handleClose = () => {
    if (project) {
      setProjectName(project.name);
      setProjectPath(project.path);
    }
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
          maxWidth: "500px",
          width: "90%",
          border: "1px solid rgba(107, 234, 255, 0.2)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: "0 0 1.5rem", color: "#e3ecff" }}>Edit Project</h2>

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

        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
            Project Name <span style={{ color: "#ff6b6b" }}>*</span>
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

        <div style={{ marginBottom: "1rem" }}>
          <label style={{ display: "block", marginBottom: "0.5rem", color: "rgba(255, 255, 255, 0.8)" }}>
            Project Path <span style={{ color: "#ff6b6b" }}>*</span>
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
                padding: "0.6rem 1rem",
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                color: "#e3ecff",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "6px",
                cursor: "pointer",
              }}
            >
              Browse
            </button>
          </div>
        </div>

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
            Project Info:
          </div>
          {project.dockerfile_path && (
            <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
              ✓ Dockerfile: {project.dockerfile_path}
            </div>
          )}
          {project.env_file_path && (
            <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
              ✓ .env: {project.env_file_path}
            </div>
          )}
          {project.project_type && (
            <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
              ✓ Type: {project.project_type}
            </div>
          )}
          {project.build_command && (
            <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
              ✓ Build: {project.build_command}
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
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
            onClick={handleSave}
            disabled={loading || !projectName.trim() || !projectPath.trim()}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: loading || !projectName.trim() || !projectPath.trim() ? "rgba(58, 123, 255, 0.3)" : "var(--primary)",
              color: "#ffffff",
              border: "none",
              borderRadius: "6px",
              cursor: loading || !projectName.trim() || !projectPath.trim() ? "not-allowed" : "pointer",
              fontWeight: 600,
            }}
          >
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

