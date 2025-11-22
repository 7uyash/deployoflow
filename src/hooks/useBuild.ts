import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface BuildOutput {
  line: string;
  type: "stdout" | "stderr" | "error" | "info";
}

interface BuildComplete {
  tag: string;
  output: string;
}

interface BuildError {
  tag: string;
  error: string;
}

export function useBuild() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [logTypes, setLogTypes] = useState<("stdout" | "stderr" | "error" | "info")[]>([]);
  const logsRef = useRef<string[]>([]);
  const logTypesRef = useRef<("stdout" | "stderr" | "error" | "info")[]>([]);

  // Listen for real-time build events
  useEffect(() => {
    const unlistenOutput = listen<BuildOutput>("build://output", (event) => {
      const data = event.payload;
      logsRef.current.push(data.line);
      logTypesRef.current.push(data.type);
      setLogs([...logsRef.current]);
      setLogTypes([...logTypesRef.current]);
    });

    const unlistenComplete = listen<BuildComplete>("build://complete", (event) => {
      setLoading(false);
      setError(null);
    });

    const unlistenError = listen<BuildError>("build://error", (event) => {
      setLoading(false);
      setError(event.payload.error);
    });

    return () => {
      unlistenOutput.then((fn) => fn());
      unlistenComplete.then((fn) => fn());
      unlistenError.then((fn) => fn());
    };
  }, []);

  const buildImage = async (
    contextPath: string,
    tag: string,
    dockerfile?: string,
    buildArgs?: Array<[string, string]>
  ): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    setError(null);
    logsRef.current = [];
    logTypesRef.current = [];
    setLogs([]);
    setLogTypes([]);

    try {
      await invoke<string>("build_docker_image", {
        contextPath,
        tag,
        dockerfile: dockerfile || null,
        buildArgs: buildArgs && buildArgs.length > 0 ? buildArgs : null,
      });

      return { success: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to build image";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const clearLogs = () => {
    logsRef.current = [];
    logTypesRef.current = [];
    setLogs([]);
    setLogTypes([]);
  };

  return {
    loading,
    error,
    logs,
    logTypes,
    buildImage,
    clearLogs,
  };
}

