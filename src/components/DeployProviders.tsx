import { useState } from "react";
import { DeploymentPlatform } from "../hooks/useDeployment";

interface DeployProvidersProps {
  onDeploy: (platform: DeploymentPlatform) => void;
}

const providers = [
  {
    id: "render" as DeploymentPlatform,
    name: "Render",
    description: "Simple cloud platform for apps and databases",
    icon: "🎨",
    color: "#46E3B7",
    status: "Ready",
  },
  {
    id: "railway" as DeploymentPlatform,
    name: "Railway",
    description: "Deploy with zero configuration",
    icon: "🚂",
    color: "#0B0D0F",
    status: "Ready",
  },
  {
    id: "flyio" as DeploymentPlatform,
    name: "Fly.io",
    description: "Run your full stack apps close to users",
    icon: "✈️",
    color: "#8B5CF6",
    status: "Ready",
  },
];

export function DeployProviders({ onDeploy }: DeployProvidersProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      {providers.map((provider) => (
        <div
          key={provider.id}
          onClick={() => onDeploy(provider.id)}
          style={{
            padding: "1.25rem",
            background: `linear-gradient(135deg, ${provider.color}15 0%, ${provider.color}08 100%)`,
            border: `1px solid ${provider.color}30`,
            borderRadius: "12px",
            cursor: "pointer",
            transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
            position: "relative",
            overflow: "hidden",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "translateY(-2px)";
            e.currentTarget.style.borderColor = `${provider.color}50`;
            e.currentTarget.style.boxShadow = `0 8px 24px ${provider.color}20`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.borderColor = `${provider.color}30`;
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1 }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  background: `linear-gradient(135deg, ${provider.color}, ${provider.color}CC)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                  boxShadow: `0 4px 12px ${provider.color}40`,
                }}
              >
                {provider.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.25rem" }}>
                  <h3 style={{ margin: 0, fontSize: "1.1rem", fontWeight: 600, color: "var(--text-primary)" }}>
                    {provider.name}
                  </h3>
                  <span
                    style={{
                      padding: "0.25rem 0.6rem",
                      borderRadius: "12px",
                      background: `${provider.color}20`,
                      color: provider.color,
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      border: `1px solid ${provider.color}40`,
                    }}
                  >
                    {provider.status}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                  {provider.description}
                </p>
              </div>
            </div>
            <button
              className="primary"
              onClick={(e) => {
                e.stopPropagation();
                onDeploy(provider.id);
              }}
              style={{
                padding: "0.65rem 1.5rem",
                fontSize: "0.9rem",
                fontWeight: 600,
                borderRadius: "10px",
              }}
            >
              Deploy →
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}


