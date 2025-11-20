import { useDockerStatus } from "./hooks/useDockerStatus";
import { useContainers } from "./hooks/useContainers";
import { ContainerList } from "./components/ContainerList";
import { useProjects, useProjectOperations } from "./hooks/useProjects";
import { ProjectSelector } from "./components/ProjectSelector";
import { EditProjectModal } from "./components/EditProjectModal";
import { CredentialsModal } from "./components/CredentialsModal";
import { RegistryPanel } from "./components/RegistryPanel";
import { BuildPanel } from "./components/BuildPanel";
import { DeploymentWizard } from "./components/DeploymentWizard";
import { ToastContainer } from "./components/ToastContainer";
import { ToastProvider, useToast } from "./hooks/useToast";
import { ActivityDrawer } from "./components/ActivityDrawer";
import { useActivity } from "./hooks/useActivity";
import { Project } from "./hooks/useProjects";
import { useState } from "react";

const palette = {
  primary: "#3A7BFF",
  secondary: "#6BEAFF",
  accent: "#56F59A"
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <header>
        <h2>{title}</h2>
      </header>
      <div>{children}</div>
    </section>
  );
}

function AppContent() {
  const { status: dockerStatus, loading: dockerLoading } = useDockerStatus();
  const { containers, loading: containersLoading, refresh: refreshContainers } = useContainers(true);
  const { projects, loading: projectsLoading, refresh: refreshProjects } = useProjects();
  const { deleteProject } = useProjectOperations();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<"dockerhub" | "render" | "railway" | "flyio" | undefined>();
  const [deploymentWizardOpen, setDeploymentWizardOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<"render" | "railway" | "flyio">("render");
  const [activityDrawerOpen, setActivityDrawerOpen] = useState(false);
  const [editProjectModalOpen, setEditProjectModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const handleDeleteProject = async (projectId: string, projectName: string) => {
    if (!confirm(`Are you sure you want to delete project "${projectName}"? This action cannot be undone.`)) {
      return;
    }

    addEvent("system", "in_progress", "Deleting Project", `Deleting ${projectName}...`, { projectId, projectName });
    const result = await deleteProject(projectId);
    
    if (result) {
      success(`Project "${projectName}" deleted successfully`);
      addEvent("system", "success", "Project Deleted", `Deleted ${projectName}`, { projectId, projectName });
      refreshProjects();
    } else {
      showError("Failed to delete project");
      addEvent("system", "error", "Delete Failed", "Failed to delete project", { projectId, projectName });
    }
  };

  return (
    <ToastProvider>
      <div className="app-shell">
      <nav className="side-rail">
        <div className="logo">DF</div>
        <button title="Dashboard">🏠</button>
        <button title="Projects">📁</button>
        <button
          title="Activity"
          onClick={() => setActivityDrawerOpen(true)}
          style={{
            backgroundColor: activityDrawerOpen ? "rgba(58, 123, 255, 0.2)" : "transparent",
          }}
        >
          🕘
        </button>
      </nav>
      <aside className="project-list">
        <div className="project-header">
          <span>Projects</span>
          <ProjectSelector onProjectCreated={refreshProjects} />
        </div>
        <ul>
          {projectsLoading ? (
            <li style={{ padding: "1rem", textAlign: "center", color: "rgba(255, 255, 255, 0.6)" }}>
              Loading...
            </li>
          ) : projects.length === 0 ? (
            <li style={{ padding: "1rem", textAlign: "center", color: "rgba(255, 255, 255, 0.6)" }}>
              No projects yet
            </li>
          ) : (
            projects.map((project) => (
              <li key={project.id} className="project">
                <div>
                  <p className="name">{project.name}</p>
                  <p className="meta">{project.path}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span className="status">
                    {project.dockerfile_path ? "Ready" : "No Dockerfile"}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedProject(project);
                      setEditProjectModalOpen(true);
                    }}
                    title="Edit project"
                    style={{
                      padding: "0.25rem 0.5rem",
                      backgroundColor: "rgba(58, 123, 255, 0.2)",
                      color: "var(--primary)",
                      border: "1px solid rgba(58, 123, 255, 0.3)",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "0.75rem",
                    }}
                  >
                    ✎
                  </button>
                  <button
                    onClick={() => handleDeleteProject(project.id, project.name)}
                    title="Delete project"
                    style={{
                      padding: "0.25rem 0.5rem",
                      backgroundColor: "rgba(255, 107, 107, 0.2)",
                      color: "#ff6b6b",
                      border: "1px solid rgba(255, 107, 107, 0.3)",
                      borderRadius: "4px",
                      cursor: "pointer",
                      fontSize: "0.75rem",
                    }}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </aside>
      <main>
        <header className="top-bar">
          <div className="status-pill">
            <span className={`dot ${dockerStatus.running ? "ok" : "warn"}`} />
            {dockerLoading ? (
              "Checking Docker..."
            ) : dockerStatus.running ? (
              `Docker ${dockerStatus.version || "Ready"}`
            ) : (
              dockerStatus.installed ? "Docker Not Running" : "Docker Not Installed"
            )}
          </div>
          <button className="accent">Deploy</button>
        </header>
        <div className="grid">
          <Card title="Project Snapshot">
            <p>docker/Dockerfile · .env · yarn build</p>
          </Card>
          <Card title="Build Image">
            <BuildPanel />
          </Card>
          <Card title="Push to Registry">
            <RegistryPanel image="deployoflow" tag="latest" />
          </Card>
          <Card title="Deploy Providers">
            <DeploymentWizard
              isOpen={deploymentWizardOpen}
              onClose={() => setDeploymentWizardOpen(false)}
              defaultPlatform={selectedPlatform}
            />
            <ul className="deploy-list">
              <li style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "space-between" }}>
                <span>Render <span className="status-chip">Ready</span></span>
                <button
                  onClick={() => {
                    setSelectedPlatform("render");
                    setDeploymentWizardOpen(true);
                  }}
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
                  Deploy
                </button>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "space-between" }}>
                <span>Railway <span className="status-chip">Ready</span></span>
                <button
                  onClick={() => {
                    setSelectedPlatform("railway");
                    setDeploymentWizardOpen(true);
                  }}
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
                  Deploy
                </button>
              </li>
              <li style={{ display: "flex", alignItems: "center", gap: "0.5rem", justifyContent: "space-between" }}>
                <span>Fly.io <span className="status-chip">Ready</span></span>
                <button
                  onClick={() => {
                    setSelectedPlatform("flyio");
                    setDeploymentWizardOpen(true);
                  }}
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
                  Deploy
                </button>
              </li>
            </ul>
          </Card>
          <Card title="Containers">
            {containersLoading ? (
              <p style={{ color: "rgba(255, 255, 255, 0.6)" }}>Loading containers...</p>
            ) : (
              <ContainerList containers={containers} onRefresh={refreshContainers} />
            )}
          </Card>
        </div>
      </main>

      <CredentialsModal
        isOpen={credentialsModalOpen}
        onClose={() => {
          setCredentialsModalOpen(false);
          setSelectedService(undefined);
        }}
        onSaved={() => {
          // Credential saved, refresh if needed
        }}
        serviceType={selectedService}
      />
      <EditProjectModal
        isOpen={editProjectModalOpen}
        onClose={() => {
          setEditProjectModalOpen(false);
          setSelectedProject(null);
        }}
        project={selectedProject}
        onProjectUpdated={refreshProjects}
      />
      <ToastContainer />
      <ActivityDrawer isOpen={activityDrawerOpen} onClose={() => setActivityDrawerOpen(false)} />
      </div>
    </ToastProvider>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
