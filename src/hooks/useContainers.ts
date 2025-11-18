import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

export interface Container {
  id: string;
  name: string;
  image: string;
  status: string;
  created: string;
}

export interface RunContainerConfig {
  image: string;
  name?: string;
  ports?: string[];
  env_vars?: string[];
  volumes?: string[];
  command?: string[];
  detach?: boolean;
}

export function useContainers(includeStopped = true) {
  const [containers, setContainers] = useState<Container[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<Container[]>("list_containers", { all: includeStopped });
      setContainers(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to list containers");
      console.error("Failed to list containers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // Refresh every 5 seconds
    const interval = setInterval(refresh, 5000);
    return () => clearInterval(interval);
  }, [includeStopped]);

  return { containers, loading, error, refresh };
}

export function useContainerOperations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runContainer = async (config: RunContainerConfig) => {
    setLoading(true);
    setError(null);
    try {
      const containerId = await invoke<string>("run_container", { config });
      return { success: true, containerId };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to run container";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const stopContainer = async (containerId: string, force = false) => {
    setLoading(true);
    setError(null);
    try {
      await invoke("stop_container", { containerId, force });
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to stop container";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const removeContainer = async (containerId: string, force = false) => {
    setLoading(true);
    setError(null);
    try {
      await invoke("remove_container", { containerId, force });
      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to remove container";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const getLogs = async (containerId: string, tail?: number) => {
    setLoading(true);
    setError(null);
    try {
      const logs = await invoke<string>("get_container_logs", { containerId, tail });
      return { success: true, logs };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to get container logs";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    runContainer,
    stopContainer,
    removeContainer,
    getLogs,
  };
}

