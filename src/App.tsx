import { useDockerStatus } from "./hooks/useDockerStatus";
import { useContainers } from "./hooks/useContainers";
import { ContainerList } from "./components/ContainerList";
import { useProjects, useProjectOperations, Project } from "./hooks/useProjects";
import { ProjectSelector } from "./components/ProjectSelector";
import { EditProjectModal } from "./components/EditProjectModal";
import { CredentialsModal } from "./components/CredentialsModal";
import { RegistryPanel } from "./components/RegistryPanel";
import { BuildPanel } from "./components/BuildPanel";
import { DeploymentWizard } from "./components/DeploymentWizard";
import { DeployProviders } from "./components/DeployProviders";
import { ToastContainer } from "./components/ToastContainer";
import { ToastProvider, useToast } from "./hooks/useToast";
import { ActivityDrawer } from "./components/ActivityDrawer";
import { useActivity } from "./hooks/useActivity";
import { ProjectSnapshot } from "./components/ProjectSnapshot";
import { useState, useEffect } from "react";
import { useBuild } from "./hooks/useBuild";
import { useRegistryPush } from "./hooks/useRegistry";
import { useDeployment, DeploymentConfig, DeploymentPlatform } from "./hooks/useDeployment";

type PipelineNodeType = "build" | "push" | "deploy" | "logs" | "environment" | "secrets";

type PipelineNodeStatus = "idle" | "pending" | "running" | "success" | "error";

interface PipelineNode {
  id: string;
  type: PipelineNodeType;
  title: string;
  icon: string;
  collapsed: boolean;
  status: PipelineNodeStatus;
}

function AppContent() {
  // Initialize theme from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "light";
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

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
  const [snapshotProject, setSnapshotProject] = useState<Project | null>(null);

  // Low-level hooks used for orchestrated pipeline runs
  const build = useBuild();
  const registry = useRegistryPush();
  const deploymentApi = useDeployment();

  // Visual pipeline builder state
  const [pipelineNodes, setPipelineNodes] = useState<PipelineNode[]>([
    {
      id: "build",
      type: "build",
      title: "Build Image",
      icon: "🧱",
      collapsed: false,
      status: "idle",
    },
    {
      id: "push",
      type: "push",
      title: "Push to Registry",
      icon: "📦",
      collapsed: false,
      status: "idle",
    },
    {
      id: "deploy",
      type: "deploy",
      title: "Deploy",
      icon: "🚀",
      collapsed: false,
      status: "idle",
    },
    {
      id: "logs",
      type: "logs",
      title: "Logs",
      icon: "📜",
      collapsed: true,
      status: "idle",
    },
  ]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("build");
  const [isLogPanelOpen, setIsLogPanelOpen] = useState(true);
  const [pipelineLogs, setPipelineLogs] = useState<string[]>([]);
  const [isRunningPipeline, setIsRunningPipeline] = useState(false);
  const [environmentText, setEnvironmentText] = useState("");
  const [secretsText, setSecretsText] = useState("");

  // Set snapshot project to first project or selected project
  useEffect(() => {
    if (selectedProject) {
      setSnapshotProject(selectedProject);
    } else if (projects.length > 0 && !snapshotProject) {
      setSnapshotProject(projects[0]);
    } else if (projects.length === 0) {
      setSnapshotProject(null);
    }
  }, [projects, selectedProject]);

  const selectedNode = pipelineNodes.find((n) => n.id === selectedNodeId) || null;

  const appendLog = (line: string) => {
    setPipelineLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${line}`]);
  };

  const parseEnvText = (text: string): Array<[string, string]> => {
    return text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const idx = line.indexOf("=");
        if (idx === -1) {
          return [line, ""] as [string, string];
        }
        return [line.slice(0, idx).trim(), line.slice(idx + 1).trim()] as [string, string];
      })
      .filter(([k]) => k.length > 0);
  };

  const getImageAndTagFromProject = (project: Project | null): { image: string; tag: string } => {
    const fallback = "deployoflow:latest";
    const tagString = project?.default_tag || fallback;
    const [image, tag] = tagString.includes(":") ? tagString.split(":", 2) : [tagString, "latest"];
    return { image, tag };
  };

  const handleRunPipeline = async () => {
    if (isRunningPipeline || pipelineNodes.length === 0) return;
    if (!snapshotProject) {
      appendLog("Cannot run pipeline: no project selected.");
      showError("Select a project before running the pipeline.");
      return;
    }

    setIsRunningPipeline(true);
    setIsLogPanelOpen(true);
    setPipelineLogs([]);

    // Reset statuses
    setPipelineNodes((nodes) =>
      nodes.map((n) => ({
        ...n,
        status: n.type === "logs" ? n.status : "pending",
      }))
    );

    const { image, tag } = getImageAndTagFromProject(snapshotProject);
    const envFromNode = parseEnvText(environmentText);

    appendLog(`Starting pipeline for project "${snapshotProject.name}" using image "${image}:${tag}"...`);

    const orderedNodes = pipelineNodes.filter((n) => n.type !== "logs");

    for (const node of orderedNodes) {
      setSelectedNodeId(node.id);
      setPipelineNodes((nodes) =>
        nodes.map((n) => (n.id === node.id ? { ...n, status: "running" } : n))
      );
      appendLog(`▶ Running step: ${node.title}`);

      try {
        if (node.type === "build") {
          addEvent(
            "build",
            "in_progress",
            "Building Docker Image",
            `Building ${image}:${tag}...`,
            { tag: `${image}:${tag}`, contextPath: snapshotProject.path }
          );

          // eslint-disable-next-line no-await-in-loop
          const result = await build.buildImage(
            snapshotProject.path,
            `${image}:${tag}`,
            snapshotProject.dockerfile_path || undefined
          );

          if (!result.success) {
            throw new Error(result.error || "Build failed");
          }

          addEvent(
            "build",
            "success",
            "Build Complete",
            `Successfully built ${image}:${tag}`,
            { tag: `${image}:${tag}` }
          );
        } else if (node.type === "push") {
          addEvent(
            "push",
            "in_progress",
            "Pushing to Registry",
            `Pushing ${image}:${tag} to dockerhub...`,
            { registry: "dockerhub", image: `${image}:${tag}` }
          );

          // eslint-disable-next-line no-await-in-loop
          const result = await registry.pushImage("dockerhub", image, tag);

          if (!result.success) {
            throw new Error(result.error || "Push failed");
          }

          addEvent(
            "push",
            "success",
            "Push Complete",
            `Successfully pushed ${result.imageUrl}`,
            { registry: "dockerhub", imageUrl: result.imageUrl }
          );
        } else if (node.type === "deploy") {
          const platform: DeploymentPlatform = selectedPlatform;
          const serviceName = snapshotProject.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "") || "deployoflow-service";

          const config: DeploymentConfig = {
            platform,
            service_name: serviceName,
            image: `${image}:${tag}`,
            env_vars: envFromNode,
          };

          addEvent(
            "deploy",
            "in_progress",
            "Deploying to Cloud",
            `Deploying ${serviceName} to ${platform}...`,
            { platform, serviceName, image: config.image }
          );

          // eslint-disable-next-line no-await-in-loop
          const result = await deploymentApi.deploy(config);

          if (!result.success || !result.deployment) {
            throw new Error(result.error || "Deployment failed");
          }

          addEvent(
            "deploy",
            "success",
            "Deployment Started",
            `Deployment ${result.deployment.name} started on ${platform}`,
            {
              platform,
              deploymentId: result.deployment.id,
              serviceName: result.deployment.name,
              url: result.deployment.url,
            }
          );

          // Start background status polling
          deploymentApi.startPolling(platform, result.deployment.id);
        } else if (node.type === "environment") {
          // Environment node only shapes env vars; parsing already done above.
          appendLog(
            envFromNode.length
              ? `Using ${envFromNode.length} environment variables for downstream steps.`
              : "No environment variables configured; continuing with defaults."
          );
        } else if (node.type === "secrets") {
          appendLog(
            secretsText.trim()
              ? "Secrets references recorded for this pipeline run."
              : "No secrets references configured; ensure registry/cloud credentials are set."
          );
        }

        setPipelineNodes((nodes) =>
          nodes.map((n) => (n.id === node.id ? { ...n, status: "success" } : n))
        );
        appendLog(`✓ Completed step: ${node.title}`);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : `Step "${node.title}" failed with an unknown error.`;
        setPipelineNodes((nodes) =>
          nodes.map((n) => (n.id === node.id ? { ...n, status: "error" } : n))
        );
        appendLog(`✗ Step failed: ${node.title} → ${message}`);
        showError(message);
        break;
      }
    }

    appendLog("Pipeline finished.");
    setIsRunningPipeline(false);
  };

  const handleAddNodeFromPalette = (type: PipelineNodeType) => {
    const base: Omit<PipelineNode, "id"> = {
      type,
      title:
        type === "build"
          ? "Build Image"
          : type === "push"
          ? "Push to Registry"
          : type === "deploy"
          ? "Deploy"
          : type === "logs"
          ? "Logs"
          : type === "environment"
          ? "Environment"
          : "Secrets",
      icon:
        type === "build"
          ? "🧱"
          : type === "push"
          ? "📦"
          : type === "deploy"
          ? "🚀"
          : type === "logs"
          ? "📜"
          : type === "environment"
          ? "🌱"
          : "🔐",
      collapsed: type === "logs",
      status: "idle",
    };

    setPipelineNodes((nodes) => [
      ...nodes,
      {
        ...base,
        id: `${type}-${Date.now()}`,
      },
    ]);
  };

  const handleToggleCollapsed = (id: string) => {
    setPipelineNodes((nodes) =>
      nodes.map((n) => (n.id === id ? { ...n, collapsed: !n.collapsed } : n))
    );
  };

  const handleReorderNodes = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setPipelineNodes((nodes) => {
      const sourceIndex = nodes.findIndex((n) => n.id === sourceId);
      const targetIndex = nodes.findIndex((n) => n.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return nodes;
      const updated = [...nodes];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  const nodeDragState = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = nodeDragState;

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
              <li 
                key={project.id} 
                className="project"
                onClick={() => setSnapshotProject(project)}
                style={{
                  cursor: "pointer",
                  backgroundColor: snapshotProject?.id === project.id 
                    ? "rgba(58, 123, 255, 0.15)" 
                    : "rgba(255, 255, 255, 0.04)",
                  border: snapshotProject?.id === project.id
                    ? "1px solid rgba(58, 123, 255, 0.3)"
                    : "1px solid transparent",
                  transition: "all 0.2s ease",
                }}
              >
                <div>
                  <p className="name">{project.name}</p>
                  <p className="meta">{project.path}</p>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span className="status">
                  {project.dockerfile_path ? "Ready" : "No Dockerfile"}
                </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProject(project);
                      setEditProjectModalOpen(true);
                    }}
                    title="Edit project"
                    style={{
                      padding: "0.35rem 0.5rem",
                      backgroundColor: "rgba(58, 123, 255, 0.2)",
                      color: "var(--primary)",
                      border: "1px solid rgba(58, 123, 255, 0.3)",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "0.75rem",
                      fontWeight: 500,
                      transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "rgba(58, 123, 255, 0.3)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "rgba(58, 123, 255, 0.2)";
                    }}
                  >
                    ✎
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProject(project.id, project.name);
                    }}
                    title="Delete project"
                    style={{
                      padding: "0.35rem 0.5rem",
                      backgroundColor: "rgba(255, 107, 107, 0.2)",
                      color: "#ff6b6b",
                      border: "1px solid rgba(255, 107, 107, 0.3)",
                      borderRadius: "6px",
                      cursor: "pointer",
                      fontSize: "0.75rem",
                      fontWeight: 500,
                      transition: "all 0.2s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "rgba(255, 107, 107, 0.3)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "rgba(255, 107, 107, 0.2)";
                    }}
                  >
                    ×
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>

        {/* Block library */}
        <div
          style={{
            marginTop: "1.5rem",
            paddingTop: "1.25rem",
            borderTop: "1px dashed var(--border)",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span
              style={{
                fontWeight: 600,
                fontSize: "0.9rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--text-secondary)",
              }}
            >
              Blocks
            </span>
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--text-muted)",
              }}
            >
              Drag into canvas
            </span>
          </div>
          <div className="block-palette">
            {(
              [
                { type: "build", label: "Build", icon: "🧱" },
                { type: "push", label: "Push", icon: "📦" },
                { type: "deploy", label: "Deploy", icon: "🚀" },
                { type: "logs", label: "Logs", icon: "📜" },
                { type: "environment", label: "Environment", icon: "🌱" },
                { type: "secrets", label: "Secrets", icon: "🔐" },
              ] as { type: PipelineNodeType; label: string; icon: string }[]
            ).map((block) => (
              <button
                key={block.type}
                className="block-pill"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("application/deployoflow-block", block.type);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => handleAddNodeFromPalette(block.type)}
              >
                <span className="block-pill-icon">{block.icon}</span>
                <span className="block-pill-label">{block.label}</span>
              </button>
            ))}
          </div>
        </div>
      </aside>
      <main>
        <header className="top-bar">
          <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
            <div className="status-pill">
              <span className={`dot ${dockerStatus.running ? "ok" : "warn"}`} />
              {dockerLoading ? (
                "Checking Docker..."
              ) : dockerStatus.running ? (
                `Docker ${dockerStatus.version || "Ready"}`
              ) : dockerStatus.installed ? (
                "Docker Not Running"
              ) : (
                "Docker Not Installed"
              )}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.15rem",
                maxWidth: "320px",
              }}
            >
              <span
                style={{
                  fontSize: "0.7rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.12em",
                  color: "var(--text-muted)",
                }}
              >
                Project
              </span>
              <span
                style={{
                  fontWeight: 600,
                  fontSize: "1.05rem",
                  color: "var(--text-primary)",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                }}
              >
                {snapshotProject?.name || "No project selected"}
              </span>
              {snapshotProject?.path && (
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--text-muted)",
                    fontFamily: "'JetBrains Mono', monospace",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                  }}
                >
                  {snapshotProject.path}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
            <button
              onClick={() => {
                const html = document.documentElement;
                const currentTheme = html.getAttribute("data-theme");
                const newTheme = currentTheme === "dark" ? "light" : "dark";
                html.setAttribute("data-theme", newTheme);
                localStorage.setItem("theme", newTheme);
              }}
              style={{
                padding: "0.5rem 0.75rem",
                borderRadius: "999px",
                background: "var(--surface-alt)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
                fontSize: "1.1rem",
                cursor: "pointer",
                transition: "all 0.3s ease",
                boxShadow: "var(--shadow-sm)",
              }}
              title="Toggle theme"
            >
              🌓
            </button>
            <button
              className="accent"
              onClick={handleRunPipeline}
              disabled={isRunningPipeline || !snapshotProject}
              style={{
                fontSize: "0.95rem",
                padding: "0.7rem 1.6rem",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <span>{isRunningPipeline ? "Running..." : "Run Pipeline"}</span>
              <span>▶</span>
            </button>
          </div>
        </header>

        <div className="pipeline-layout">
          {/* Center canvas */}
          <section
            className="pipeline-canvas"
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes("application/deployoflow-block")) {
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
              }
            }}
            onDrop={(e) => {
              const type = e.dataTransfer.getData("application/deployoflow-block") as PipelineNodeType;
              if (type) {
                handleAddNodeFromPalette(type);
              }
            }}
          >
            <div className="pipeline-canvas-header">
              <div>
                <h2>Deployment Pipeline</h2>
                <p>Design how your build, push, deploy, and observability steps run end-to-end.</p>
              </div>
            </div>
            <div className="pipeline-flow">
              {pipelineNodes.map((node) => (
                <div
                  key={node.id}
                  className={`pipeline-node-wrapper ${
                    selectedNodeId === node.id ? "pipeline-node-wrapper--active" : ""
                  }`}
                  onClick={() => setSelectedNodeId(node.id)}
                  draggable={node.type !== "logs"}
                  onDragStart={(e) => {
                    if (node.type === "logs") return;
                    setDraggingNodeId(node.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (!draggingNodeId || draggingNodeId === node.id) return;
                    e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggingNodeId) {
                      handleReorderNodes(draggingNodeId, node.id);
                    }
                    setDraggingNodeId(null);
                  }}
                  onDragEnd={() => setDraggingNodeId(null)}
                >
                  <div className={`pipeline-node pipeline-node--${node.type}`}>
                    <div className="pipeline-node-header">
                      <div className="pipeline-node-title">
                        <span className="pipeline-node-icon">{node.icon}</span>
                        <div className="pipeline-node-text">
                          <span>{node.title}</span>
                          <span className="pipeline-node-subtitle">
                            {node.type === "build" && "Build Docker image from project"}
                            {node.type === "push" && "Push image to your container registry"}
                            {node.type === "deploy" && "Deploy to your chosen platform"}
                            {node.type === "logs" && "Stream pipeline and runtime logs"}
                            {node.type === "environment" && "Configure environment variables"}
                            {node.type === "secrets" && "Manage credentials & secrets"}
                          </span>
                        </div>
                      </div>
                      <div className="pipeline-node-controls">
                        <span className={`pipeline-node-status pipeline-node-status--${node.status}`}>
                          {node.status === "idle" && "Idle"}
                          {node.status === "pending" && "Pending"}
                          {node.status === "running" && "Running"}
                          {node.status === "success" && "Done"}
                          {node.status === "error" && "Error"}
                        </span>
                        <button
                          type="button"
                          className="pipeline-node-toggle"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleCollapsed(node.id);
                          }}
                          title={node.collapsed ? "Expand block" : "Collapse block"}
                        >
                          {node.collapsed ? "▾" : "▴"}
                        </button>
                      </div>
                    </div>
                    {!node.collapsed && (
                      <div className="pipeline-node-body">
                        {node.type === "build" && (
                          <p className="pipeline-node-hint">
                            Configure how your Docker image is built. Detailed options are available in the settings
                            panel on the right.
                          </p>
                        )}
                        {node.type === "push" && (
                          <p className="pipeline-node-hint">
                            Define which registry and image tags to push to. Fine-tune credentials in the settings
                            panel.
                          </p>
                        )}
                        {node.type === "deploy" && (
                          <p className="pipeline-node-hint">
                            Choose the target platform and deployment strategy. Advanced controls live in the settings
                            panel.
                          </p>
                        )}
                        {node.type === "logs" && (
                          <p className="pipeline-node-hint">
                            Attach live logs from the active step or running containers to this pipeline.
                          </p>
                        )}
                        {node.type === "environment" && (
                          <p className="pipeline-node-hint">
                            Map environment variables that are injected into build and runtime steps.
                          </p>
                        )}
                        {node.type === "secrets" && (
                          <p className="pipeline-node-hint">
                            Reference stored secrets or credential sets used by downstream steps.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="pipeline-connector">
                    <div className="pipeline-connector-line" />
                    <div className="pipeline-connector-dot" />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right settings panel */}
          <aside className="pipeline-settings">
            <div className="pipeline-settings-header">
              <span className="pipeline-settings-label">Settings</span>
              <span className="pipeline-settings-sub">
                {selectedNode ? selectedNode.title : "Select a block from the canvas"}
              </span>
            </div>

            <div className="pipeline-settings-body">
              {!selectedNode && (
                <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                  Click a block in the pipeline to configure it.
                </p>
              )}

              {selectedNode?.type === "build" && (
                <>
                  <ProjectSnapshot
                    project={snapshotProject}
                    onEdit={(project) => {
                      setSelectedProject(project);
                      setEditProjectModalOpen(true);
                    }}
                    onDelete={handleDeleteProject}
                  />
                  <div style={{ marginTop: "1rem" }}>
                    <BuildPanel />
                  </div>
                </>
              )}

              {selectedNode?.type === "push" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  <RegistryPanel image="deployoflow" tag="latest" />
                  <button
                    type="button"
                    className="secondary"
                    style={{ width: "100%", justifyContent: "center", display: "inline-flex" }}
                    onClick={() => {
                      setSelectedService("dockerhub");
                      setCredentialsModalOpen(true);
                    }}
                  >
                    Manage Registry Credentials
                  </button>
                </div>
              )}

              {selectedNode?.type === "deploy" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  <DeployProviders
                    onDeploy={(platform) => {
                      setSelectedPlatform(platform);
                      setDeploymentWizardOpen(true);
                    }}
                  />
                </div>
              )}

              {selectedNode?.type === "environment" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <label style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-secondary)" }}>
                    Environment Variables
                  </label>
                  <textarea
                    value={environmentText}
                    onChange={(e) => setEnvironmentText(e.target.value)}
                    placeholder='KEY=VALUE pairs, one per line (e.g. "NODE_ENV=production")'
                    rows={6}
                    style={{ resize: "vertical" }}
                  />
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    These values are available to build and deploy steps as environment variables.
                  </p>
                </div>
              )}

              {selectedNode?.type === "secrets" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <label style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--text-secondary)" }}>
                    Secret References
                  </label>
                  <textarea
                    value={secretsText}
                    onChange={(e) => setSecretsText(e.target.value)}
                    placeholder='Reference secret handles (e.g. "REGISTRY_TOKEN", "DB_URL")'
                    rows={5}
                    style={{ resize: "vertical" }}
                  />
                  <button
                    type="button"
                    className="secondary"
                    style={{ width: "100%", justifyContent: "center", display: "inline-flex" }}
                    onClick={() => {
                      setSelectedService("render");
                      setCredentialsModalOpen(true);
                    }}
                  >
                    Open Credentials Manager
                  </button>
                </div>
              )}

              {selectedNode?.type === "logs" && (
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  The logs panel at the bottom of the screen will reflect activity for the currently running step.
                </p>
              )}

              {selectedNode && selectedNode.type !== "build" && selectedNode.type !== "push" && (
                <div
                  style={{
                    marginTop: "1.5rem",
                    paddingTop: "1rem",
                    borderTop: "1px dashed var(--border)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.5rem",
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.8rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      color: "var(--text-muted)",
                    }}
                  >
                    Containers
                  </span>
                  {containersLoading ? (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Loading containers...</p>
                  ) : (
                    <ContainerList containers={containers} onRefresh={refreshContainers} />
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>

        {/* Bottom log stream */}
        <section
          className={`pipeline-logs-shell ${isLogPanelOpen ? "pipeline-logs-shell--open" : ""}`}
        >
          <header className="pipeline-logs-header">
            <button
              type="button"
              className="pipeline-logs-toggle"
              onClick={() => setIsLogPanelOpen((open) => !open)}
            >
              {isLogPanelOpen ? "Hide Logs" : "Show Logs"}
            </button>
            <span className="pipeline-logs-title">Live Pipeline Logs</span>
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "999px",
                  backgroundColor: isRunningPipeline ? "var(--accent)" : "var(--text-muted)",
                  boxShadow: isRunningPipeline ? "0 0 12px var(--accent-glow)" : "none",
                }}
              />
              <span
                style={{
                  fontSize: "0.8rem",
                  color: "var(--text-muted)",
                }}
              >
                {isRunningPipeline ? "Running" : "Idle"}
              </span>
            </div>
          </header>
          {isLogPanelOpen && (
            <div className="pipeline-logs-body">
              {pipelineLogs.length === 0 ? (
                <div className="pipeline-logs-empty">
                  Pipeline output will appear here when you run a pipeline.
                </div>
              ) : (
                <pre className="pipeline-logs-stream">
                  {pipelineLogs.join("\n")}
                </pre>
              )}
            </div>
          )}
        </section>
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
      <DeploymentWizard
        isOpen={deploymentWizardOpen}
        onClose={() => setDeploymentWizardOpen(false)}
        defaultPlatform={selectedPlatform}
      />
      <ToastContainer />
      <ActivityDrawer isOpen={activityDrawerOpen} onClose={() => setActivityDrawerOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
