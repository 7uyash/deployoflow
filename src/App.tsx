import { useDockerStatus } from "./hooks/useDockerStatus";
import { useContainers } from "./hooks/useContainers";
import { ContainerList } from "./components/ContainerList";
import { useProjects } from "./hooks/useProjects";
import { ProjectSelector } from "./components/ProjectSelector";
import { CredentialsModal } from "./components/CredentialsModal";
import { RegistryPanel } from "./components/RegistryPanel";
import { BuildPanel } from "./components/BuildPanel";
import { DeploymentWizard } from "./components/DeploymentWizard";
import { ToastContainer } from "./components/ToastContainer";
import { ToastProvider } from "./hooks/useToast";
import { ActivityDrawer } from "./components/ActivityDrawer";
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

export default function App() {
  const { status: dockerStatus, loading: dockerLoading } = useDockerStatus();
  const { containers, loading: containersLoading, refresh: refreshContainers } = useContainers(true);
  const { projects, loading: projectsLoading, refresh: refreshProjects } = useProjects();
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<"dockerhub" | "render" | "railway" | "flyio" | undefined>();
  const [deploymentWizardOpen, setDeploymentWizardOpen] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<"render" | "railway" | "flyio">("render");
  const [activityDrawerOpen, setActivityDrawerOpen] = useState(false);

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
                <span className="status">
                  {project.dockerfile_path ? "Ready" : "No Dockerfile"}
                </span>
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
      <ToastContainer />
      <ActivityDrawer isOpen={activityDrawerOpen} onClose={() => setActivityDrawerOpen(false)} />
      </div>
    </ToastProvider>
  );
}
