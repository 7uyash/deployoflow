import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export type DeploymentPlatform = "render" | "railway" | "flyio";

export interface DeploymentService {
  id: string;
  name: string;
  platform: DeploymentPlatform;
  image?: string;
  region?: string;
  env_vars: Array<[string, string]>;
  status: "Pending" | "Building" | "Deploying" | "Live" | "Failed" | "Stopped" | "Unknown";
  url?: string;
  created_at?: string;
}

export interface DeploymentConfig {
  platform: DeploymentPlatform;
  service_name: string;
  image: string;
  region?: string;
  env_vars: Array<[string, string]>;
}

export function useDeployment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deployment, setDeployment] = useState<DeploymentService | null>(null);

  const deploy = async (config: DeploymentConfig): Promise<{ success: boolean; deployment?: DeploymentService; error?: string }> => {
    setLoading(true);
    setError(null);

    try {
      const result = await invoke<DeploymentService>("deploy_to_cloud", {
        platform: config.platform,
        serviceName: config.service_name,
        image: config.image,
        region: config.region || null,
        envVars: config.env_vars,
      });

      setDeployment(result);
      return { success: true, deployment: result };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to deploy";
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const getStatus = async (platform: DeploymentPlatform, serviceId: string): Promise<DeploymentService["status"]> => {
    try {
      const status = await invoke<DeploymentService["status"]>("get_cloud_deployment_status", {
        platform,
        serviceId,
      });
      return status;
    } catch (err) {
      console.error("Failed to get deployment status:", err);
      return "Unknown";
    }
  };

  return {
    loading,
    error,
    deployment,
    deploy,
    getStatus,
  };
}

