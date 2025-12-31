import { useState, useEffect } from "react";
import { useRegistryPush, RegistryType } from "../hooks/useRegistry";
import { CredentialsModal } from "./CredentialsModal";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";
import { parsePushError } from "../utils/errorParser";

interface RegistryPanelProps {
  image?: string;
  tag?: string;
}

export function RegistryPanel({ image = "myapp", tag = "latest" }: RegistryPanelProps) {
  const [selectedRegistry, setSelectedRegistry] = useState<RegistryType>("dockerhub");
  const [credentialsModalOpen, setCredentialsModalOpen] = useState(false);
  const [hasCreds, setHasCreds] = useState(false);
  const [imageInput, setImageInput] = useState(image);
  const [tagInput, setTagInput] = useState(tag);
  const [registryUrl, setRegistryUrl] = useState("");
  const [region, setRegion] = useState("");

  const { pushImage, loading, error, progress, progressPercent, hasCredentials } = useRegistryPush();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();

  useEffect(() => {
    // Check credentials for selected registry
    if (selectedRegistry === "custom") {
      // For custom registries, check credentials using the registry URL
      if (registryUrl.trim()) {
        hasCredentials(registryUrl.trim()).then(setHasCreds);
      } else {
        setHasCreds(false);
      }
    } else {
      hasCredentials(selectedRegistry).then(setHasCreds);
    }
    // Clear AWS ECR fields when switching away
    if (selectedRegistry !== "awsecr" && selectedRegistry !== "custom") {
      setRegistryUrl("");
      setRegion("");
    }
    // Clear region when switching to custom (custom doesn't need region)
    if (selectedRegistry === "custom") {
      setRegion("");
    }
  }, [selectedRegistry, registryUrl]);

  const handlePush = async () => {
    if (!hasCreds) {
      setCredentialsModalOpen(true);
      return;
    }

    if (selectedRegistry === "awsecr" && (!registryUrl.trim() || !region.trim())) {
      showError("Registry URL and region are required for AWS ECR");
      return;
    }

    if (selectedRegistry === "custom" && !registryUrl.trim()) {
      showError("Registry URL is required for custom registry");
      return;
    }

    const imageTag = `${imageInput}:${tagInput}`;
    addEvent("push", "in_progress", "Pushing to Registry", `Pushing ${imageTag} to ${selectedRegistry}...`, {
      registry: selectedRegistry,
      image: imageTag,
    });
    const result = await pushImage(
      selectedRegistry,
      imageInput,
      tagInput,
      selectedRegistry === "awsecr" || selectedRegistry === "custom" ? registryUrl.trim() : undefined,
      selectedRegistry === "awsecr" ? region.trim() : undefined
    );
    
    if (result.success) {
      success(`Successfully pushed ${result.imageUrl}!`);
      addEvent("push", "success", "Push Complete", `Successfully pushed ${result.imageUrl}`, {
        registry: selectedRegistry,
        imageUrl: result.imageUrl,
      });
    } else {
      const errorMsg = result.error || "Failed to push image";
      const parsedError = parsePushError(errorMsg);
      const errorMessage = `${parsedError.title}: ${parsedError.message}\n\nSuggestions:\n${parsedError.suggestions.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;
      showError(errorMessage);
      addEvent("push", "error", "Push Failed", parsedError.message, {
        registry: selectedRegistry,
        image: imageTag,
        error: errorMsg,
      });
    }
  };

  const registryOptions: { value: RegistryType; label: string }[] = [
    { value: "dockerhub", label: "Docker Hub" },
    { value: "ghcr", label: "GitHub Container Registry" },
    { value: "awsecr", label: "AWS ECR" },
    { value: "custom", label: "Custom Registry" },
  ];

  return (
    <>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", width: "100%", boxSizing: "border-box" }}>
        <div>
          <label
            style={{
              display: "block",
              marginBottom: "0.5rem",
              color: "rgba(255, 255, 255, 0.8)",
              fontSize: "0.9rem",
            }}
          >
            Registry
          </label>
          <select
            value={selectedRegistry}
            onChange={(e) => setSelectedRegistry(e.target.value as RegistryType)}
            style={{
              width: "100%",
              padding: "0.6rem",
              backgroundColor: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "6px",
              color: "#e3ecff",
              fontSize: "0.9rem",
            }}
          >
            {registryOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {selectedRegistry === "awsecr" && (
          <>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "0.9rem",
                }}
              >
                Registry URL <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <input
                type="text"
                value={registryUrl}
                onChange={(e) => setRegistryUrl(e.target.value)}
                placeholder="123456789012.dkr.ecr.us-east-1.amazonaws.com"
                style={{
                  width: "100%",
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                  fontSize: "0.9rem",
                }}
              />
              <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
                Format: account_id.dkr.ecr.region.amazonaws.com
              </div>
            </div>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "0.9rem",
                }}
              >
                Region <span style={{ color: "#ff6b6b" }}>*</span>
              </label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="us-east-1"
                style={{
                  width: "100%",
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                  fontSize: "0.9rem",
                }}
              />
              <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
                AWS region (e.g., us-east-1, eu-west-1)
              </div>
            </div>
          </>
        )}

        {selectedRegistry === "custom" && (
          <div>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
                fontSize: "0.9rem",
              }}
            >
              Registry URL <span style={{ color: "#ff6b6b" }}>*</span>
            </label>
            <input
              type="text"
              value={registryUrl}
              onChange={(e) => setRegistryUrl(e.target.value)}
              placeholder="registry.example.com"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
                fontSize: "0.9rem",
              }}
            />
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.25rem" }}>
              Enter your custom registry URL (e.g., registry.example.com, localhost:5000)
            </div>
            <div style={{ fontSize: "0.75rem", color: "rgba(255, 255, 255, 0.5)", marginTop: "0.5rem", padding: "0.5rem", backgroundColor: "rgba(58, 123, 255, 0.1)", borderRadius: "4px" }}>
              <strong>Note:</strong> Configure credentials using the registry URL as the service name in the credentials modal.
            </div>
          </div>
        )}

        <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
          <div style={{ flex: 2 }}>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
                fontSize: "0.9rem",
              }}
            >
              Image
            </label>
            <input
              type="text"
              value={imageInput}
              onChange={(e) => setImageInput(e.target.value)}
              placeholder="myapp"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
                fontSize: "0.9rem",
              }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
                fontSize: "0.9rem",
              }}
            >
              Tag
            </label>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="latest"
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
                fontSize: "0.9rem",
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {hasCreds ? (
            <span
              style={{
                fontSize: "0.85rem",
                color: "var(--accent)",
                display: "flex",
                alignItems: "center",
                gap: "0.3rem",
              }}
            >
              ✓ Credentials configured
            </span>
          ) : (
            <span
              style={{
                fontSize: "0.85rem",
                color: "#ffba3a",
                display: "flex",
                alignItems: "center",
                gap: "0.3rem",
              }}
            >
              ⚠️ No credentials
            </span>
          )}
          <button
            onClick={() => setCredentialsModalOpen(true)}
            style={{
              padding: "0.5rem 1rem",
              backgroundColor: "rgba(255, 255, 255, 0.12)",
              color: "#e3ecff",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
              transition: "all 0.2s ease",
            }}
          >
            {hasCreds ? "⚙️ Update" : "🔐 Configure"}
          </button>
        </div>

        {progress && (
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(58, 123, 255, 0.1)",
              border: "1px solid rgba(58, 123, 255, 0.2)",
              borderRadius: "6px",
              color: "var(--secondary)",
              fontSize: "0.85rem",
            }}
          >
            <div style={{ marginBottom: progressPercent !== null ? "0.5rem" : "0" }}>
              {progress}
            </div>
            {progressPercent !== null && (
              <div
                style={{
                  width: "100%",
                  height: "6px",
                  backgroundColor: "rgba(255, 255, 255, 0.1)",
                  borderRadius: "3px",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${progressPercent}%`,
                    height: "100%",
                    backgroundColor: "var(--accent)",
                    transition: "width 0.3s ease",
                  }}
                />
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "0.75rem",
              backgroundColor: "rgba(255, 107, 107, 0.1)",
              border: "1px solid rgba(255, 107, 107, 0.3)",
              borderRadius: "6px",
              color: "#ff6b6b",
              fontSize: "0.85rem",
            }}
          >
            {error}
          </div>
        )}

        <button
          onClick={handlePush}
          disabled={
            loading ||
            !imageInput ||
            !tagInput ||
            (selectedRegistry === "awsecr" && (!registryUrl.trim() || !region.trim())) ||
            (selectedRegistry === "custom" && !registryUrl.trim())
          }
          className="secondary"
          style={{
            width: "100%",
            opacity:
              loading ||
              !imageInput ||
              !tagInput ||
              (selectedRegistry === "awsecr" && (!registryUrl.trim() || !region.trim())) ||
              (selectedRegistry === "custom" && !registryUrl.trim())
                ? 0.5
                : 1,
            cursor:
              loading ||
              !imageInput ||
              !tagInput ||
              (selectedRegistry === "awsecr" && (!registryUrl.trim() || !region.trim())) ||
              (selectedRegistry === "custom" && !registryUrl.trim())
                ? "not-allowed"
                : "pointer",
          }}
        >
          {loading ? "Pushing..." : hasCreds ? "Push Image" : "Configure & Push"}
        </button>
      </div>

      <CredentialsModal
        isOpen={credentialsModalOpen}
        onClose={() => setCredentialsModalOpen(false)}
        onSaved={() => {
          setCredentialsModalOpen(false);
          hasCredentials(selectedRegistry).then(setHasCreds);
        }}
        serviceType={selectedRegistry}
      />
    </>
  );
}

