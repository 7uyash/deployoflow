import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

export interface Project {
  id: string;
  name: string;
  path: string;
  dockerfile_path: string | null;
  env_file_path: string | null;
  build_command: string | null;
  default_tag: string;
  package_manager: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetection {
  dockerfile_path: string | null;
  env_file_path: string | null;
  package_manager: string | null;
  build_command: string | null;
  project_type: string | null;
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<Project[]>("list_projects");
      setProjects(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to list projects");
      console.error("Failed to list projects:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return { projects, loading, error, refresh };
}

export function useProjectOperations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectProject = async (projectPath: string): Promise<ProjectDetection | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<ProjectDetection>("detect_project", { projectPath });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to detect project";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (name: string, projectPath: string): Promise<Project | null> => {
    setLoading(true);
    setError(null);
    try {
      const project = await invoke<Project>("create_project_command", { name, projectPath });
      return project;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to create project";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateProject = async (project: Project): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await invoke("update_project", { project });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update project";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteProject = async (projectId: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await invoke("delete_project_command", { projectId });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete project";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    detectProject,
    createProject,
    updateProject,
    deleteProject,
  };
}

