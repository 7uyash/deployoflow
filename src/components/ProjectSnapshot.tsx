import { Project } from "../hooks/useProjects";

interface ProjectSnapshotProps {
  project: Project | null;
  onEdit: (project: Project) => void;
  onDelete: (projectId: string, projectName: string) => void;
}

export function ProjectSnapshot({ project, onEdit, onDelete }: ProjectSnapshotProps) {
  if (!project) {
    return (
      <div style={{ 
        padding: "1.5rem", 
        textAlign: "center", 
        color: "rgba(255, 255, 255, 0.5)",
        fontStyle: "italic"
      }}>
        No project selected. Select a project from the sidebar.
      </div>
    );
  }

  const detectedFiles = [];
  if (project.dockerfile_path) detectedFiles.push("Dockerfile");
  if (project.env_file_path) detectedFiles.push(".env");
  if (project.build_command) detectedFiles.push(project.build_command);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div>
        <h3 style={{ 
          margin: "0 0 0.5rem", 
          color: "#e3ecff", 
          fontSize: "1.1rem",
          fontWeight: 600 
        }}>
          {project.name}
        </h3>
        <p style={{ 
          margin: "0 0 0.75rem", 
          color: "rgba(255, 255, 255, 0.6)", 
          fontSize: "0.85rem",
          fontFamily: "'JetBrains Mono', monospace",
          wordBreak: "break-all"
        }}>
          {project.path}
        </p>
        {detectedFiles.length > 0 && (
          <div style={{
            padding: "1rem",
            background: "linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(124, 58, 237, 0.1) 100%)",
            borderRadius: "12px",
            border: "1px solid rgba(124, 58, 237, 0.2)",
            backdropFilter: "blur(10px)",
          }}>
            <div style={{ 
              fontSize: "0.85rem", 
              color: "var(--primary)",
              marginBottom: "0.75rem",
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}>
              Detected:
            </div>
            <div style={{ 
              fontSize: "0.8rem", 
              color: "var(--text-primary)",
              display: "flex",
              flexWrap: "wrap",
              gap: "0.5rem"
            }}>
              {detectedFiles.map((file, idx) => (
                <span key={idx} style={{
                  padding: "0.4rem 0.7rem",
                  background: "rgba(0, 212, 255, 0.15)",
                  borderRadius: "8px",
                  fontFamily: "'JetBrains Mono', monospace",
                  border: "1px solid rgba(0, 212, 255, 0.3)",
                  color: "var(--primary)",
                  fontWeight: 500,
                }}>
                  {file}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ 
        display: "flex", 
        gap: "0.5rem",
        paddingTop: "0.75rem",
        marginTop: "0.5rem",
        borderTop: "1px solid rgba(255, 255, 255, 0.1)"
      }}>
        <button
          onClick={() => onEdit(project)}
          className="primary"
          style={{
            flex: 1,
            padding: "0.75rem 1rem",
            fontSize: "0.9rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
          }}
        >
          <span style={{ fontSize: "1rem" }}>✎</span>
          <span>Edit</span>
        </button>
        <button
          onClick={() => onDelete(project.id, project.name)}
          style={{
            flex: 1,
            padding: "0.75rem 1rem",
            backgroundColor: "rgba(239, 68, 68, 0.15)",
            color: "var(--danger)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "12px",
            cursor: "pointer",
            fontSize: "0.9rem",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.5rem",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: "0 4px 16px rgba(239, 68, 68, 0.2)",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.25)";
            e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.5)";
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.boxShadow = "0 6px 24px rgba(239, 68, 68, 0.3)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = "rgba(239, 68, 68, 0.15)";
            e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.3)";
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = "0 4px 16px rgba(239, 68, 68, 0.2)";
          }}
        >
          <span style={{ fontSize: "1rem" }}>🗑</span>
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}

