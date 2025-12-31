export interface ParsedError {
  title: string;
  message: string;
  suggestions: string[];
  severity: "error" | "warning" | "info";
}

export function parseBuildError(error: string): ParsedError {
  const lowerError = error.toLowerCase();

  // Docker not running
  if (lowerError.includes("cannot connect to the docker daemon") || 
      lowerError.includes("docker daemon") ||
      lowerError.includes("connection refused")) {
    return {
      title: "Docker Not Running",
      message: "Cannot connect to Docker daemon. Docker Desktop or Docker service is not running.",
      suggestions: [
        "Start Docker Desktop or Docker service",
        "Check if Docker is installed correctly",
        "Verify Docker is running: `docker ps` in terminal"
      ],
      severity: "error"
    };
  }

  // Dockerfile not found
  if (lowerError.includes("dockerfile") && (lowerError.includes("not found") || lowerError.includes("no such file"))) {
    return {
      title: "Dockerfile Not Found",
      message: "The specified Dockerfile could not be found in the build context.",
      suggestions: [
        "Verify the Dockerfile exists in the context path",
        "Check the Dockerfile name (case-sensitive)",
        "Ensure the context path is correct"
      ],
      severity: "error"
    };
  }

  // Build context issues
  if (lowerError.includes("context") || lowerError.includes("path") && lowerError.includes("not found")) {
    return {
      title: "Invalid Build Context",
      message: "The build context path is invalid or doesn't exist.",
      suggestions: [
        "Verify the context path is correct",
        "Use absolute path or relative path from project root",
        "Check if the directory exists"
      ],
      severity: "error"
    };
  }

  // Permission errors
  if (lowerError.includes("permission denied") || lowerError.includes("access denied")) {
    return {
      title: "Permission Denied",
      message: "Insufficient permissions to perform the build operation.",
      suggestions: [
        "Run Docker with appropriate permissions",
        "Check file/folder permissions",
        "On Linux/Mac, you may need to add user to docker group"
      ],
      severity: "error"
    };
  }

  // Image tag issues
  if (lowerError.includes("invalid tag") || lowerError.includes("invalid reference format")) {
    return {
      title: "Invalid Image Tag",
      message: "The image tag format is invalid.",
      suggestions: [
        "Use format: `name:tag` (e.g., `myapp:latest`)",
        "Avoid special characters except `-`, `_`, `.`",
        "Tag names should be lowercase"
      ],
      severity: "error"
    };
  }

  // Network issues
  if (lowerError.includes("network") || lowerError.includes("connection") || lowerError.includes("timeout")) {
    return {
      title: "Network Error",
      message: "Network connection issue during build.",
      suggestions: [
        "Check your internet connection",
        "Verify Docker can access external resources",
        "Check firewall settings"
      ],
      severity: "error"
    };
  }

  // Build step failures
  if (lowerError.includes("failed") && lowerError.includes("step")) {
    return {
      title: "Build Step Failed",
      message: "A step in the Dockerfile failed during execution.",
      suggestions: [
        "Check the Dockerfile for errors",
        "Review build logs for specific failing command",
        "Verify all dependencies are available",
        "Check if base image exists and is accessible"
      ],
      severity: "error"
    };
  }

  // Default error
  return {
    title: "Build Failed",
    message: error,
    suggestions: [
      "Check Docker is running",
      "Verify Dockerfile syntax",
      "Review build logs for details",
      "Ensure all required files are in the build context"
    ],
    severity: "error"
  };
}

export function parsePushError(error: string): ParsedError {
  const lowerError = error.toLowerCase();

  // Authentication errors
  if (lowerError.includes("unauthorized") || 
      lowerError.includes("authentication required") ||
      lowerError.includes("login") ||
      lowerError.includes("credentials")) {
    return {
      title: "Authentication Failed",
      message: "Failed to authenticate with the container registry.",
      suggestions: [
        "Verify your credentials are correct",
        "Update credentials in the credentials modal",
        "Check if your account has push permissions",
        "For Docker Hub: Verify username and access token",
        "For GHCR: Use a Personal Access Token with `write:packages` permission",
        "For AWS ECR: Ensure AWS credentials are configured"
      ],
      severity: "error"
    };
  }

  // Image not found
  if (lowerError.includes("image") && (lowerError.includes("not found") || lowerError.includes("does not exist"))) {
    return {
      title: "Image Not Found",
      message: "The Docker image you're trying to push doesn't exist locally.",
      suggestions: [
        "Build the image first using the Build Image panel",
        "Verify the image tag matches the one you built",
        "Check available images: `docker images`"
      ],
      severity: "error"
    };
  }

  // Network/connection errors
  if (lowerError.includes("connection") || 
      lowerError.includes("network") ||
      lowerError.includes("timeout") ||
      lowerError.includes("refused")) {
    return {
      title: "Connection Error",
      message: "Cannot connect to the container registry.",
      suggestions: [
        "Check your internet connection",
        "Verify the registry URL is correct",
        "Check firewall/proxy settings",
        "For custom registries: Ensure the registry is accessible"
      ],
      severity: "error"
    };
  }

  // Permission errors
  if (lowerError.includes("denied") || lowerError.includes("forbidden") || lowerError.includes("permission")) {
    return {
      title: "Permission Denied",
      message: "You don't have permission to push to this registry/repository.",
      suggestions: [
        "Verify your account has push permissions",
        "Check repository access settings",
        "For Docker Hub: Ensure you own the repository or have write access",
        "For GHCR: Verify package permissions in GitHub settings"
      ],
      severity: "error"
    };
  }

  // Tag/name format errors
  if (lowerError.includes("invalid") && (lowerError.includes("tag") || lowerError.includes("name"))) {
    return {
      title: "Invalid Image Name or Tag",
      message: "The image name or tag format is invalid for this registry.",
      suggestions: [
        "Docker Hub: Use format `username/repository:tag`",
        "GHCR: Use format `ghcr.io/username/repository:tag`",
        "AWS ECR: Use format `account.dkr.ecr.region.amazonaws.com/repository:tag`",
        "Ensure image name follows registry naming conventions"
      ],
      severity: "error"
    };
  }

  // AWS ECR specific
  if (lowerError.includes("ecr") || lowerError.includes("aws")) {
    return {
      title: "AWS ECR Error",
      message: "Error pushing to AWS ECR.",
      suggestions: [
        "Verify AWS credentials are configured",
        "Check if AWS CLI is installed and configured",
        "Ensure registry URL and region are correct",
        "Verify repository exists in ECR",
        "Check IAM permissions for ECR push"
      ],
      severity: "error"
    };
  }

  // Default error
  return {
    title: "Push Failed",
    message: error,
    suggestions: [
      "Verify credentials are correct",
      "Check image exists locally",
      "Ensure registry is accessible",
      "Review error message for specific details"
    ],
    severity: "error"
  };
}


