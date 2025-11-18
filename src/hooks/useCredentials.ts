import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

export interface Credential {
  service: string;
  username: string | null;
  password: string | null;
  custom_name: string | null;
}

export type ServiceType = 
  | "dockerhub"
  | "ghcr"
  | "awsecr"
  | "render"
  | "railway"
  | "flyio"
  | "custom";

export function useCredentials() {
  const [services, setServices] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<string[]>("list_credential_services_command");
      setServices(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to list credentials");
      console.error("Failed to list credentials:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return { services, loading, error, refresh };
}

export function useCredentialOperations() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const storeCredential = async (credential: Credential): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await invoke("store_credential_command", { credential });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to store credential";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const getCredential = async (service: string): Promise<Credential | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await invoke<Credential | null>("get_credential_command", { service });
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to get credential";
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const deleteCredential = async (service: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await invoke("delete_credential_command", { service });
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete credential";
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const hasCredential = async (service: string): Promise<boolean> => {
    try {
      return await invoke<boolean>("has_credential_command", { service });
    } catch (err) {
      console.error("Failed to check credential:", err);
      return false;
    }
  };

  return {
    loading,
    error,
    storeCredential,
    getCredential,
    deleteCredential,
    hasCredential,
  };
}

