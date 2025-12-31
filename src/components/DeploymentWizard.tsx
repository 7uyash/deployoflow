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
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        animation: "fadeIn 0.2s ease",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        style={{
          backgroundColor: "var(--surface)",
          borderRadius: "20px",
          padding: "2rem",
          width: "90%",
          maxWidth: "700px",
          maxHeight: "90vh",
          overflowY: "auto",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
          position: "relative",
          animation: "slideUp 0.3s ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ 
          display: "flex", 
          justifyContent: "space-between", 
          alignItems: "center", 
          marginBottom: "2rem",
          paddingBottom: "1.5rem",
          borderBottom: "1px solid var(--border)",
        }}>
          <div>
            <h2 style={{ 
              margin: 0, 
              color: "var(--text-primary)",
              fontSize: "1.5rem",
              fontWeight: 700,
              background: "linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}>
              Deploy to Cloud
            </h2>
            <p style={{ 
              margin: "0.5rem 0 0 0", 
              color: "var(--text-secondary)",
              fontSize: "0.9rem",
            }}>
              Configure and deploy your Docker image to {selectedPlatform?.label || "cloud platform"}
            </p>
          </div>
          <button
            onClick={handleClose}
            style={{
              background: "var(--surface-alt)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              color: "var(--text-primary)",
              fontSize: "1.5rem",
              cursor: "pointer",
              padding: "0.25rem 0.75rem",
              transition: "all 0.2s ease",
              lineHeight: 1,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--danger)";
              e.currentTarget.style.color = "#ffffff";
              e.currentTarget.style.borderColor = "var(--danger)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "var(--surface-alt)";
              e.currentTarget.style.color = "var(--text-primary)";
              e.currentTarget.style.borderColor = "var(--border)";
            }}
          >
            ×
          </button>
        </div>

        {/* Step Indicator */}
        <div style={{ 
          display: "flex", 
          gap: "0.75rem", 
          marginBottom: "2.5rem",
          alignItems: "center",
        }}>
          {[
            { num: 1, label: "Configuration" },
            { num: 2, label: "Environment" },
            { num: 3, label: "Review" }
          ].map((s) => (
            <div key={s.num} style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div
                  style={{
                    width: "32px",
                    height: "32px",
                    borderRadius: "50%",
                    backgroundColor: s.num <= step ? "var(--primary)" : "var(--surface-alt)",
                    color: s.num <= step ? "#ffffff" : "var(--text-muted)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: "0.9rem",
                    border: s.num === step ? "2px solid var(--primary)" : "2px solid var(--border)",
                    boxShadow: s.num <= step ? "0 0 0 4px var(--primary-glow)" : "none",
                    transition: "all 0.3s ease",
                  }}
                >
                  {s.num < step ? "✓" : s.num}
                </div>
                <div
                  style={{
                    flex: 1,
                    height: "3px",
                    backgroundColor: s.num < step ? "var(--primary)" : "var(--border)",
                    borderRadius: "2px",
                    transition: "all 0.3s ease",
                  }}
                />
              </div>
              <span style={{
                fontSize: "0.75rem",
                color: s.num <= step ? "var(--text-primary)" : "var(--text-muted)",
                fontWeight: s.num === step ? 600 : 400,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}>
                {s.label}
              </span>
            </div>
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
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                }}
              >
                Platform <span style={{ color: "var(--danger)" }}>*</span>
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as DeploymentPlatform)}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  backgroundColor: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  transition: "all 0.3s ease",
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
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                }}
              >
                Service Name <span style={{ color: "var(--danger)" }}>*</span>
              </label>
              <input
                type="text"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="my-service"
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  backgroundColor: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                }}
              />
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                Unique name for your service (lowercase, hyphens allowed)
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                }}
              >
                Docker Image <span style={{ color: "var(--danger)" }}>*</span>
              </label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="myapp:latest or registry.io/myapp:tag"
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  backgroundColor: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                }}
              />
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
                Full image path (e.g., username/myapp:latest, ghcr.io/user/repo:tag)
              </div>
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  fontWeight: 500,
                }}
              >
                Region <span style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontWeight: 400 }}>(optional)</span>
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  backgroundColor: "var(--surface-alt)",
                  border: "1px solid var(--border)",
                  borderRadius: "10px",
                  color: "var(--text-primary)",
                  fontSize: "0.9rem",
                  cursor: "pointer",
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
              <h3 style={{ margin: 0, color: "var(--text-primary)", fontSize: "1.1rem", fontWeight: 600 }}>
                Environment Variables
              </h3>
              <button
                onClick={handleAddEnvVar}
                className="primary"
                style={{
                  padding: "0.5rem 1rem",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                }}
              >
                + Add Variable
              </button>
            </div>
            <p style={{ margin: "0 0 1rem 0", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
              Configure environment variables for your deployment (optional)
            </p>

            {envVars.map(([key, value], index) => (
              <div key={index} style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <input
                  type="text"
                  value={key}
                  onChange={(e) => handleEnvVarChange(index, 0, e.target.value)}
                  placeholder="KEY"
                  style={{
                    flex: 1,
                    padding: "0.75rem 1rem",
                    backgroundColor: "var(--surface-alt)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    color: "var(--text-primary)",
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
                    padding: "0.75rem 1rem",
                    backgroundColor: "var(--surface-alt)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    color: "var(--text-primary)",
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
            <h3 style={{ margin: "0 0 1rem 0", color: "var(--text-primary)", fontSize: "1.1rem", fontWeight: 600 }}>
              Review Configuration
            </h3>
            <p style={{ margin: "0 0 1.5rem 0", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
              Review your deployment settings before deploying to {selectedPlatform?.label}
            </p>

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
                    padding: "1.5rem",
                    backgroundColor: "var(--surface-alt)",
                    borderRadius: "12px",
                    border: "1px solid var(--border)",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "0.85rem",
                    color: "var(--text-primary)",
                    boxShadow: "var(--shadow-sm)",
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
                      padding: "1rem",
                      backgroundColor: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      borderRadius: "10px",
                      color: "var(--danger)",
                      fontSize: "0.85rem",
                      marginTop: "1rem",
                    }}
                  >
                    <strong>Error:</strong> {error}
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
                backgroundColor: "var(--surface-alt)",
                color: "var(--text-primary)",
                border: "1px solid var(--border)",
                borderRadius: "10px",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 500,
                transition: "all 0.2s ease",
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.backgroundColor = "var(--surface-elevated)";
                  e.currentTarget.style.borderColor = "var(--primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.backgroundColor = "var(--surface-alt)";
                  e.currentTarget.style.borderColor = "var(--border)";
                }
              }}
            >
              ← Back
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

