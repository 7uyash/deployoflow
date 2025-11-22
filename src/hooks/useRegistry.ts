import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export type RegistryType = "dockerhub" | "ghcr" | "awsecr" | "custom";

interface PushProgress {
  stage: string;
  message: string;
  progress_percent?: number;
}

export function useRegistryPush() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);

  // Listen for real-time progress events
  useEffect(() => {
    const unlisten = listen<PushProgress>("registry://progress", (event) => {
      const data = event.payload;
      setProgress(data.message);
      
      if (data.progress_percent !== undefined && data.progress_percent !== null) {
        setProgressPercent(data.progress_percent);
      }

      if (data.stage === "complete") {
        setProgressPercent(100);
        setLoading(false);
      } else if (data.stage === "error") {
        setError(data.message);
        setLoading(false);
        setProgressPercent(null);
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  const pushImage = async (
    registryType: RegistryType,
    image: string,
    tag: string,
    registryUrl?: string,
    region?: string
  ): Promise<{ success: boolean; imageUrl?: string; error?: string }> => {
    setLoading(true);
    setError(null);
    setProgress("Authenticating with registry...");
    setProgressPercent(null);

    try {
      // Check if credentials exist
      const hasCredentials = await invoke<boolean>("has_registry_credentials_command", {
        registry: registryType,
      });

      if (!hasCredentials) {
        return {
          success: false,
          error: `No credentials found for ${registryType}. Please configure credentials first.`,
        };
      }

      setProgress("Starting push...");
      
      const imageUrl = await invoke<string>("push_to_registry", {
        registryType,
        image,
        tag,
        registryUrl: registryType === "awsecr" || registryType === "custom" ? registryUrl : undefined,
        region: registryType === "awsecr" ? region : undefined,
      });

      // Progress will be updated via events
      if (!progressPercent || progressPercent < 100) {
        setProgress("Push complete!");
        setProgressPercent(100);
      }
      
      return { success: true, imageUrl };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to push image";
      setError(message);
      setProgress(null);
      setProgressPercent(null);
      return { success: false, error: message };
    } finally {
      setLoading(false);
      // Clear progress after a delay
      setTimeout(() => {
        setProgress(null);
        setProgressPercent(null);
      }, 5000);
    }
  };

  const hasCredentials = async (registryType: RegistryType): Promise<boolean> => {
    try {
      return await invoke<boolean>("has_registry_credentials_command", {
        registry: registryType,
      });
    } catch (err) {
      console.error("Failed to check credentials:", err);
      return false;
    }
  };

  return {
    loading,
    error,
    progress,
    progressPercent,
    pushImage,
    hasCredentials,
  };
}

