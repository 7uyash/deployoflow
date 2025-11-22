import { useState, useEffect } from "react";
import { useDeployment, DeploymentPlatform, DeploymentConfig } from "../hooks/useDeployment";
import { useToast } from "../hooks/useToast";
import { useActivity } from "../hooks/useActivity";

interface DeploymentWizardProps {
  isOpen: boolean;
  onClose: () => void;
  defaultImage?: string;
  defaultPlatform?: DeploymentPlatform;
}

export function DeploymentWizard({ isOpen, onClose, defaultImage = "", defaultPlatform = "render" }: DeploymentWizardProps) {
  const [step, setStep] = useState(1);
  const [platform, setPlatform] = useState<DeploymentPlatform>(defaultPlatform);
  const [serviceName, setServiceName] = useState("");
  const [image, setImage] = useState(defaultImage);
  const [region, setRegion] = useState("");
  const [envVars, setEnvVars] = useState<Array<[string, string]>>([["", ""]]);
  const { loading, error, deployment, polling, deploy, startPolling, stopPolling } = useDeployment();
  const { success, error: showError } = useToast();
  const { addEvent } = useActivity();

  // Reset platform when defaultPlatform changes (when wizard opens with different platform)
  useEffect(() => {
    if (isOpen) {
      setPlatform(defaultPlatform);
      setStep(1);
    }
  }, [defaultPlatform, isOpen]);

  if (!isOpen) return null;

  const platformOptions: { value: DeploymentPlatform; label: string; regions: string[] }[] = [
    {
      value: "render",
      label: "Render",
      regions: ["oregon", "frankfurt", "singapore", "mumbai"],
    },
    {
      value: "railway",
      label: "Railway",
      regions: ["us-west", "us-east", "eu-west"],
    },
    {
      value: "flyio",
      label: "Fly.io",
      regions: ["iad", "sjc", "lhr", "cdg", "nrt"],
    },
  ];

  const selectedPlatform = platformOptions.find((p) => p.value === platform);

  const handleAddEnvVar = () => {
    setEnvVars([...envVars, ["", ""]]);
  };

  const handleRemoveEnvVar = (index: number) => {
    setEnvVars(envVars.filter((_, i) => i !== index));
  };

  const handleEnvVarChange = (index: number, field: 0 | 1, value: string) => {
    const newEnvVars = [...envVars];
    newEnvVars[index][field] = value;
    setEnvVars(newEnvVars);
  };

  const handleNext = () => {
    if (step === 1 && platform && serviceName && image) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleDeploy = async () => {
    const config: DeploymentConfig = {
      platform,
      service_name: serviceName,
      image,
      region: region || undefined,
      env_vars: envVars.filter(([key, value]) => key.trim() && value.trim()),
    };

    addEvent("deploy", "in_progress", "Deploying to Cloud", `Deploying ${serviceName} to ${platform}...`, {
      platform,
      serviceName,
      image,
    });
    const result = await deploy(config);
    if (result.success && result.deployment) {
      success(`Deployment started: ${result.deployment.name}`);
      addEvent("deploy", "success", "Deployment Started", `Deployment ${result.deployment.name} started on ${platform}`, {
        platform,
        deploymentId: result.deployment.id,
        serviceName: result.deployment.name,
        url: result.deployment.url,
      });
      // Start polling for status updates
      startPolling(platform, result.deployment.id);
      // Stay on review step to show success
    } else if (result.error) {
      showError(result.error);
      addEvent("deploy", "error", "Deployment Failed", result.error, {
        platform,
        serviceName,
        error: result.error,
      });
    }
  };

  const handleClose = () => {
    stopPolling(); // Stop polling when closing
    setStep(1);
    setServiceName("");
    setImage(defaultImage);
    setRegion("");
    setEnvVars([["", ""]]);
    onClose();
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  const canProceed = () => {
    if (step === 1) {
      return platform && serviceName.trim() && image.trim();
    }
    return true;
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        style={{
          backgroundColor: "#131a2c",
          borderRadius: "12px",
          padding: "2rem",
          width: "90%",
          maxWidth: "600px",
          maxHeight: "90vh",
          overflowY: "auto",
          border: "1px solid rgba(255, 255, 255, 0.1)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
          <h2 style={{ margin: 0, color: "#e3ecff" }}>Deploy to Cloud</h2>
          <button
            onClick={handleClose}
            style={{
              background: "none",
              border: "none",
              color: "#e3ecff",
              fontSize: "1.5rem",
              cursor: "pointer",
              padding: "0.25rem 0.5rem",
            }}
          >
            ×
          </button>
        </div>

        {/* Step Indicator */}
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "2rem" }}>
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              style={{
                flex: 1,
                height: "4px",
                backgroundColor: s <= step ? "var(--accent)" : "rgba(255, 255, 255, 0.1)",
                borderRadius: "2px",
              }}
            />
          ))}
        </div>

        {/* Step 1: Select Provider & Basic Config */}
        {step === 1 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "0.9rem",
                }}
              >
                Platform
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as DeploymentPlatform)}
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
                {platformOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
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
                Service Name
              </label>
              <input
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="my-service"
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

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "0.9rem",
                }}
              >
                Docker Image
              </label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="myapp:latest or registry.io/myapp:tag"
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

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                  fontSize: "0.9rem",
                }}
              >
                Region (optional)
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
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
                <option value="">Default</option>
                {selectedPlatform?.regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Step 2: Environment Variables */}
        {step === 2 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0, color: "#e3ecff", fontSize: "1rem" }}>Environment Variables</h3>
              <button
                onClick={handleAddEnvVar}
                style={{
                  padding: "0.4rem 0.8rem",
                  backgroundColor: "rgba(58, 123, 255, 0.2)",
                  color: "var(--primary)",
                  border: "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "0.85rem",
                }}
              >
                + Add
              </button>
            </div>

            {envVars.map(([key, value], index) => (
              <div key={index} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <input
                  type="text"
                  value={key}
                  onChange={(e) => handleEnvVarChange(index, 0, e.target.value)}
                  placeholder="KEY"
                  style={{
                    flex: 1,
                    padding: "0.6rem",
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: "6px",
                    color: "#e3ecff",
                    fontSize: "0.9rem",
                  }}
                />
                <input
                  type="text"
                  value={value}
                  onChange={(e) => handleEnvVarChange(index, 1, e.target.value)}
                  placeholder="value"
                  style={{
                    flex: 1,
                    padding: "0.6rem",
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: "6px",
                    color: "#e3ecff",
                    fontSize: "0.9rem",
                  }}
                />
                {envVars.length > 1 && (
                  <button
                    onClick={() => handleRemoveEnvVar(index)}
                    style={{
                      padding: "0.6rem",
                      backgroundColor: "rgba(255, 107, 107, 0.1)",
                      color: "#ff6b6b",
                      border: "1px solid rgba(255, 107, 107, 0.2)",
                      borderRadius: "6px",
                      cursor: "pointer",
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Step 3: Review & Deploy */}
        {step === 3 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h3 style={{ margin: 0, color: "#e3ecff", fontSize: "1rem" }}>Review Configuration</h3>

            {deployment && (
              <div
                style={{
                  padding: "1rem",
                  backgroundColor:
                    deployment.status === "Live"
                      ? "rgba(86, 245, 154, 0.1)"
                      : deployment.status === "Failed"
                      ? "rgba(255, 107, 107, 0.1)"
                      : "rgba(58, 123, 255, 0.1)",
                  border:
                    deployment.status === "Live"
                      ? "1px solid rgba(86, 245, 154, 0.3)"
                      : deployment.status === "Failed"
                      ? "1px solid rgba(255, 107, 107, 0.3)"
                      : "1px solid rgba(58, 123, 255, 0.3)",
                  borderRadius: "6px",
                  color:
                    deployment.status === "Live"
                      ? "var(--accent)"
                      : deployment.status === "Failed"
                      ? "#ff6b6b"
                      : "var(--secondary)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <span style={{ fontWeight: "bold" }}>
                    {deployment.status === "Live" && "✓"}
                    {deployment.status === "Failed" && "✗"}
                    {deployment.status !== "Live" && deployment.status !== "Failed" && polling && "⟳"}
                    {deployment.status !== "Live" && deployment.status !== "Failed" && !polling && "○"}
                  </span>
                  <span>Status: {deployment.status}</span>
                  {polling && deployment.status !== "Live" && deployment.status !== "Failed" && (
                    <span style={{ fontSize: "0.85rem", opacity: 0.7 }}>(Polling...)</span>
                  )}
                </div>
                {deployment.url && (
                  <div style={{ marginTop: "0.5rem" }}>
                    <a
                      href={deployment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: deployment.status === "Live" ? "var(--accent)" : "var(--secondary)",
                        textDecoration: "underline",
                      }}
                    >
                      {deployment.url}
                    </a>
                  </div>
                )}
              </div>
            )}

            {deployment && deployment.status === "Live" ? (
              <div
                style={{
                  padding: "1rem",
                  backgroundColor: "rgba(86, 245, 154, 0.1)",
                  border: "1px solid rgba(86, 245, 154, 0.3)",
                  borderRadius: "6px",
                  color: "var(--accent)",
                }}
              >
                <p style={{ margin: 0, fontWeight: "bold" }}>✓ Deployment Successful!</p>
                {deployment.url && (
                  <p style={{ margin: "0.5rem 0 0 0" }}>
                    <a href={deployment.url} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>
                      {deployment.url}
                    </a>
                  </p>
                )}
              </div>
            ) : !deployment ? (
              <>
                <div
                  style={{
                    padding: "1rem",
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    borderRadius: "6px",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "0.85rem",
                    color: "#e3ecff",
                  }}
                >
                  <div style={{ marginBottom: "0.5rem" }}>
                    <strong>Platform:</strong> {selectedPlatform?.label}
                  </div>
                  <div style={{ marginBottom: "0.5rem" }}>
                    <strong>Service:</strong> {serviceName}
                  </div>
                  <div style={{ marginBottom: "0.5rem" }}>
                    <strong>Image:</strong> {image}
                  </div>
                  {region && (
                    <div style={{ marginBottom: "0.5rem" }}>
                      <strong>Region:</strong> {region}
                    </div>
                  )}
                  {envVars.filter(([k, v]) => k && v).length > 0 && (
                    <div>
                      <strong>Environment Variables:</strong>
                      <ul style={{ margin: "0.5rem 0 0 1.5rem", padding: 0 }}>
                        {envVars
                          .filter(([k, v]) => k && v)
                          .map(([key, value], i) => (
                            <li key={i} style={{ marginBottom: "0.25rem" }}>
                              {key} = {value}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>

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
              </>
            ) : null}
          </div>
        )}

        {/* Navigation Buttons */}
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "2rem", justifyContent: "flex-end" }}>
          {step > 1 && (
            <button
              onClick={handleBack}
              disabled={loading}
              style={{
                padding: "0.6rem 1.5rem",
                backgroundColor: "rgba(255, 255, 255, 0.1)",
                color: "#e3ecff",
                border: "1px solid rgba(255, 255, 255, 0.2)",
                borderRadius: "6px",
                cursor: loading ? "not-allowed" : "pointer",
              }}
            >
              Back
            </button>
          )}
          {step < 3 ? (
            <button
              onClick={handleNext}
              disabled={!canProceed()}
              className="primary"
              style={{
                padding: "0.6rem 1.5rem",
                opacity: !canProceed() ? 0.5 : 1,
                cursor: !canProceed() ? "not-allowed" : "pointer",
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleDeploy}
              disabled={loading || (deployment?.status === "Live")}
              className="accent"
              style={{
                padding: "0.6rem 1.5rem",
                opacity: loading || deployment?.status === "Live" ? 0.5 : 1,
                cursor: loading || deployment?.status === "Live" ? "not-allowed" : "pointer",
              }}
            >
              {loading ? "Deploying..." : deployment?.status === "Live" ? "Deployed" : "Deploy"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

