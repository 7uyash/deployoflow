import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

interface DockerStatus {
  installed: boolean;
  running: boolean;
  version: string | null;
  message: string;
}

export function useDockerStatus() {
  const [status, setStatus] = useState<DockerStatus>({
    installed: false,
    running: false,
    version: null,
    message: "Checking Docker status...",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unlisten: (() => void) | null = null;

    const checkStatus = async () => {
      try {
        const result = await invoke<DockerStatus>("get_docker_status");
        setStatus(result);
        setLoading(false);
      } catch (error) {
        console.error("Failed to get Docker status:", error);
        setStatus({
          installed: false,
          running: false,
          version: null,
          message: "Failed to check Docker status",
        });
        setLoading(false);
      }
    };

    // Listen for real-time status updates
    listen<DockerStatus>("docker://status", (event) => {
      setStatus(event.payload);
    }).then((cleanup) => {
      unlisten = cleanup;
    });

    // Initial check
    checkStatus();

    // Periodic refresh every 5 seconds
    const interval = setInterval(checkStatus, 5000);

    return () => {
      if (unlisten) unlisten();
      clearInterval(interval);
    };
  }, []);

  return { status, loading };
}

