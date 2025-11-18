import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface LogLine {
  container_id: string;
  line: string;
  type: "stdout" | "stderr" | "error" | "warning" | "info";
}

export function useStreamLogs(containerId: string | null) {
  const [logs, setLogs] = useState<string[]>([]);
  const [logTypes, setLogTypes] = useState<LogLine["type"][]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logsRef = useRef<string[]>([]);
  const logTypesRef = useRef<LogLine["type"][]>([]);

  // Listen for log events
  useEffect(() => {
    if (!containerId) return;

    const unlisten = listen<LogLine>("container://log", (event) => {
      const data = event.payload;
      
      // Only process logs for the current container
      if (data.container_id === containerId) {
        logsRef.current.push(data.line);
        logTypesRef.current.push(data.type);
        setLogs([...logsRef.current]);
        setLogTypes([...logTypesRef.current]);
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, [containerId]);

  const startStreaming = async (tail?: number) => {
    if (!containerId) return;

    setStreaming(true);
    setError(null);
    logsRef.current = [];
    logTypesRef.current = [];
    setLogs([]);
    setLogTypes([]);

    try {
      // Start streaming in background (non-blocking)
      invoke("stream_container_logs", {
        containerId,
        tail: tail || null,
      }).catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to stream logs");
        setStreaming(false);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start streaming");
      setStreaming(false);
    }
  };

  const stopStreaming = () => {
    // Note: We can't easily stop the docker logs -f process from frontend
    // The process will stop when container stops or we'd need a kill mechanism
    setStreaming(false);
  };

  const clearLogs = () => {
    logsRef.current = [];
    logTypesRef.current = [];
    setLogs([]);
    setLogTypes([]);
  };

  return {
    logs,
    logTypes,
    streaming,
    error,
    startStreaming,
    stopStreaming,
    clearLogs,
  };
}

