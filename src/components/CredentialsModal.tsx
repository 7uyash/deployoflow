import { useState, useEffect } from "react";
import { useCredentialOperations, ServiceType } from "../hooks/useCredentials";

interface CredentialsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  serviceType?: ServiceType;
}

const SERVICE_OPTIONS: { value: ServiceType; label: string }[] = [
  { value: "dockerhub", label: "Docker Hub" },
  { value: "ghcr", label: "GitHub Container Registry" },
  { value: "awsecr", label: "AWS ECR" },
  { value: "render", label: "Render" },
  { value: "railway", label: "Railway" },
  { value: "flyio", label: "Fly.io" },
  { value: "custom", label: "Custom" },
];

export function CredentialsModal({
  isOpen,
  onClose,
  onSaved,
  serviceType = "dockerhub",
}: CredentialsModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedService, setSelectedService] = useState<ServiceType>(serviceType);
  const [customServiceName, setCustomServiceName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [storeInKeychain, setStoreInKeychain] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const { storeCredential, loading, error } = useCredentialOperations();

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedService(serviceType);
      setCustomServiceName("");
      setUsername("");
      setPassword("");
      setStoreInKeychain(true);
      setValidationError(null);
    }
  }, [isOpen, serviceType]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (step === 1) {
      if (selectedService === "custom" && !customServiceName.trim()) {
        setValidationError("Please enter a custom service name");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!password.trim()) {
        setValidationError("Password/token is required");
        return;
      }
      setStep(3);
    }
  };

  const handleSave = async () => {
    if (!storeInKeychain) {
      // Just close without saving
      onClose();
      return;
    }

    const service = selectedService === "custom" ? customServiceName.trim() : selectedService;
    
    const result = await storeCredential({
      service,
      username: username.trim() || null,
      password: password.trim() || null,
      custom_name: selectedService === "custom" ? customServiceName.trim() : null,
    });

    if (result) {
      onSaved();
      onClose();
    }
  };

  const getServiceLabel = (service: ServiceType) => {
    return SERVICE_OPTIONS.find((opt) => opt.value === service)?.label || service;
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
    >
      <div
        style={{
          backgroundColor: "var(--surface)",
          borderRadius: "16px",
          padding: "2rem",
          maxWidth: "600px",
          width: "90%",
          border: "1px solid rgba(107, 234, 255, 0.2)",
        }}
      >
        {/* Step Header */}
        <div style={{ marginBottom: "2rem" }}>
          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                style={{
                  flex: 1,
                  height: "4px",
                  borderRadius: "2px",
                  backgroundColor:
                    step >= s ? "var(--accent)" : "rgba(255, 255, 255, 0.2)",
                }}
              />
            ))}
          </div>
          <h2 style={{ margin: 0, color: "#e3ecff" }}>
            {step === 1 && "Select Service"}
            {step === 2 && "Enter Credentials"}
            {step === 3 && "Confirm"}
          </h2>
        </div>

        {/* Step 1: Service Selection */}
        {step === 1 && (
          <div>
            <label
              style={{
                display: "block",
                marginBottom: "0.5rem",
                color: "rgba(255, 255, 255, 0.8)",
              }}
            >
              Service Provider
            </label>
            <select
              value={selectedService}
              onChange={(e) => setSelectedService(e.target.value as ServiceType)}
              style={{
                width: "100%",
                padding: "0.6rem",
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: "6px",
                color: "#e3ecff",
                marginBottom: "1rem",
              }}
            >
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {selectedService === "custom" && (
              <input
                type="text"
                value={customServiceName}
                onChange={(e) => setCustomServiceName(e.target.value)}
                placeholder="Enter custom service name"
                style={{
                  width: "100%",
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                }}
              />
            )}
          </div>
        )}

        {/* Step 2: Credentials Input */}
        {step === 2 && (
          <div>
            <div style={{ marginBottom: "1rem" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                }}
              >
                Username (optional)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username or email"
                style={{
                  width: "100%",
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                }}
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  color: "rgba(255, 255, 255, 0.8)",
                }}
              >
                Password / Token *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="password or API token"
                style={{
                  width: "100%",
                  padding: "0.6rem",
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "6px",
                  color: "#e3ecff",
                }}
              />
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                cursor: "pointer",
                color: "rgba(255, 255, 255, 0.8)",
              }}
            >
              <input
                type="checkbox"
                checked={storeInKeychain}
                onChange={(e) => setStoreInKeychain(e.target.checked)}
                style={{ cursor: "pointer" }}
              />
              Store in system keychain (recommended)
            </label>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {step === 3 && (
          <div>
            <div
              style={{
                padding: "1rem",
                backgroundColor: "rgba(58, 123, 255, 0.1)",
                borderRadius: "8px",
                marginBottom: "1rem",
              }}
            >
              <div style={{ fontSize: "0.9rem", color: "var(--secondary)", marginBottom: "0.5rem" }}>
                Service: <strong>{getServiceLabel(selectedService)}</strong>
              </div>
              {username && (
                <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                  Username: {username}
                </div>
              )}
              <div style={{ fontSize: "0.85rem", color: "rgba(255, 255, 255, 0.7)" }}>
                Password: {password ? "•".repeat(8) : "Not set"}
              </div>
              {storeInKeychain && (
                <div
                  style={{
                    marginTop: "0.5rem",
                    fontSize: "0.8rem",
                    color: "var(--accent)",
                  }}
                >
                  ✓ Will be stored securely in OS keychain
                </div>
              )}
            </div>
          </div>
        )}

        {(validationError || error) && (
          <div
            style={{
              marginBottom: "1rem",
              padding: "0.75rem",
              backgroundColor: "rgba(255, 107, 107, 0.1)",
              border: "1px solid rgba(255, 107, 107, 0.3)",
              borderRadius: "6px",
              color: "#ff6b6b",
              fontSize: "0.85rem",
            }}
          >
            {validationError || error}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: "0.5rem", justifyContent: "flex-end" }}>
          <button
            onClick={() => {
              if (step === 1) {
                onClose();
              } else {
                setStep((step - 1) as 1 | 2 | 3);
              }
            }}
            style={{
              padding: "0.6rem 1.2rem",
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              color: "#e3ecff",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "6px",
              cursor: "pointer",
            }}
          >
            {step === 1 ? "Cancel" : "Back"}
          </button>
          {step < 3 ? (
            <button
              onClick={handleNext}
              style={{
                padding: "0.6rem 1.2rem",
                backgroundColor: "var(--primary)",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={loading}
              style={{
                padding: "0.6rem 1.2rem",
                backgroundColor: loading ? "rgba(86, 245, 154, 0.3)" : "var(--accent)",
                color: "#0b111f",
                border: "none",
                borderRadius: "6px",
                cursor: loading ? "not-allowed" : "pointer",
                fontWeight: 600,
              }}
            >
              {loading ? "Saving..." : storeInKeychain ? "Save to Keychain" : "Skip"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

