import { Toast as ToastType } from "../hooks/useToast";

interface ToastProps {
  toast: ToastType;
  onClose: () => void;
}

export function Toast({ toast, onClose }: ToastProps) {
  const getToastStyles = () => {
    const baseStyles = {
      padding: "0.75rem 1rem",
      borderRadius: "8px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "1rem",
      minWidth: "320px",
      maxWidth: "500px",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
      animation: "slideIn 0.3s ease-out",
    };

    switch (toast.type) {
      case "success":
        return {
          ...baseStyles,
          backgroundColor: "rgba(86, 245, 154, 0.15)",
          border: "1px solid rgba(86, 245, 154, 0.4)",
          color: "var(--accent)",
        };
      case "error":
        return {
          ...baseStyles,
          backgroundColor: "rgba(255, 107, 107, 0.15)",
          border: "1px solid rgba(255, 107, 107, 0.4)",
          color: "#ff6b6b",
        };
      case "warning":
        return {
          ...baseStyles,
          backgroundColor: "rgba(255, 186, 58, 0.15)",
          border: "1px solid rgba(255, 186, 58, 0.4)",
          color: "#ffba3a",
        };
      case "info":
        return {
          ...baseStyles,
          backgroundColor: "rgba(58, 123, 255, 0.15)",
          border: "1px solid rgba(58, 123, 255, 0.4)",
          color: "var(--primary)",
        };
    }
  };

  const getIcon = () => {
    switch (toast.type) {
      case "success":
        return "✓";
      case "error":
        return "✕";
      case "warning":
        return "⚠";
      case "info":
        return "ℹ";
    }
  };

  const hasMultipleLines = toast.message.includes("\n");
  
  return (
    <div style={getToastStyles()}>
      <div style={{ display: "flex", alignItems: hasMultipleLines ? "flex-start" : "center", gap: "0.75rem", flex: 1 }}>
        <span style={{ fontSize: "1.2rem", fontWeight: "bold", marginTop: hasMultipleLines ? "0.25rem" : "0" }}>{getIcon()}</span>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <span style={{ 
            fontSize: "0.9rem", 
            lineHeight: "1.5",
            whiteSpace: "pre-line",
            wordBreak: "break-word"
          }}>
            {toast.message}
          </span>
        </div>
      </div>
      <button
        onClick={onClose}
        style={{
          background: "none",
          border: "none",
          color: "inherit",
          cursor: "pointer",
          fontSize: "1.2rem",
          padding: "0.25rem",
          opacity: 0.7,
          transition: "opacity 0.2s",
          alignSelf: "flex-start",
          marginTop: hasMultipleLines ? "0.25rem" : "0",
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.7")}
      >
        ×
      </button>
    </div>
  );
}

