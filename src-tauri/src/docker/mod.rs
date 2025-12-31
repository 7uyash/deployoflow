use serde::{Deserialize, Serialize};
use tokio::process::Command as AsyncCommand;
use tokio::io::{AsyncBufReadExt, BufReader};
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, Serialize)]
pub struct DockerStatus {
    pub installed: bool,
    pub running: bool,
    pub version: Option<String>,
    pub message: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Container {
    pub id: String,
    pub name: String,
    pub image: String,
    pub status: String,
    pub created: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunContainerConfig {
    pub image: String,
    pub name: Option<String>,
    pub ports: Vec<String>, // e.g., ["8080:80", "443:443"]
    pub env_vars: Vec<String>, // e.g., ["KEY=value"]
    pub volumes: Vec<String>, // e.g., ["./data:/app/data"]
    pub command: Option<Vec<String>>,
    pub detach: bool, // Run in detached mode
}

/// Helper to create a command with Windows console window suppression
#[cfg(windows)]
fn create_hidden_command(program: &str) -> AsyncCommand {
    use std::os::windows::process::CommandExt;
    use std::process::Command as StdCommand;
    
    let mut std_cmd = StdCommand::new(program);
    // CREATE_NO_WINDOW = 0x08000000 - prevents console window from appearing
    std_cmd.creation_flags(0x08000000);
    
    // Convert std::process::Command to tokio::process::Command
    AsyncCommand::from(std_cmd)
}

#[cfg(not(windows))]
fn create_hidden_command(program: &str) -> AsyncCommand {
    AsyncCommand::new(program)
}

/// Detect if Docker is installed and accessible
pub async fn detect_docker() -> DockerStatus {
    // Safely check if docker command exists and can be executed
    // Use a timeout to prevent hanging on corrupted docker.exe
    let installed = tokio::time::timeout(
        std::time::Duration::from_secs(2),
        async {
            // Try to execute docker --version with better error handling
            // Suppress console window on Windows
            match create_hidden_command("docker")
                .arg("--version")
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .output()
                .await
            {
                Ok(output) => output.status.success(),
                Err(_) => false, // Command failed to execute (not found, corrupted, etc.)
            }
        }
    )
    .await
    .unwrap_or(false); // Timeout or error = not installed

    if !installed {
        return DockerStatus {
            installed: false,
            running: false,
            version: None,
            message: "Docker is not installed or not in PATH".to_string(),
        };
    }

    // Get Docker version with timeout and error handling
    let version_output = tokio::time::timeout(
        std::time::Duration::from_secs(2),
        async {
            create_hidden_command("docker")
                .arg("--version")
                .output()
                .await
                .ok()
                .and_then(|o| {
                    if o.status.success() {
                        String::from_utf8(o.stdout).ok()
                    } else {
                        None
                    }
                })
                .map(|v| v.trim().to_string())
        }
    )
    .await
    .ok()
    .flatten();

    // Check if Docker daemon is running with timeout
    let running = tokio::time::timeout(
        std::time::Duration::from_secs(3),
        async {
            create_hidden_command("docker")
                .arg("info")
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .output()
                .await
                .map(|o| o.status.success())
                .unwrap_or(false)
        }
    )
    .await
    .unwrap_or(false);

    let message = if running {
        "Docker is running and ready".to_string()
    } else {
        "Docker is installed but daemon is not running".to_string()
    };

    DockerStatus {
        installed: true,
        running,
        version: version_output,
        message,
    }
}

/// Execute docker build command
/// Build Docker image with real-time output streaming
pub async fn build_image(
    context_path: &str,
    tag: &str,
    dockerfile: Option<&str>,
    app_handle: Option<&AppHandle>,
    build_args: Option<&[(String, String)]>,
) -> Result<String, String> {
    // Emit initial build event
    if let Some(handle) = app_handle {
        let _ = handle.emit("build://output", serde_json::json!({
            "line": format!("Building image {}...", tag),
            "type": "info"
        }));
    }

    let mut cmd = create_hidden_command("docker");
    cmd.arg("build");
    
    if let Some(df) = dockerfile {
        cmd.arg("-f").arg(df);
    }
    
    // Add build arguments
    if let Some(args) = build_args {
        for (key, value) in args {
            cmd.arg("--build-arg").arg(format!("{}={}", key, value));
        }
    }
    
    cmd.arg("-t").arg(tag);
    cmd.arg(context_path);
    cmd.current_dir(context_path);
    
    // Enable streaming output
    cmd.stdout(std::process::Stdio::piped());
    cmd.stderr(std::process::Stdio::piped());

    let mut child = cmd.spawn()
        .map_err(|e| format!("Failed to start docker build: {}", e))?;

    // Read stdout and stderr concurrently
    let stdout = child.stdout.take().ok_or("Failed to capture stdout")?;
    let stderr = child.stderr.take().ok_or("Failed to capture stderr")?;

    let mut stdout_reader = BufReader::new(stdout);
    let mut stderr_reader = BufReader::new(stderr);
    let mut stdout_line = String::new();
    let mut stderr_line = String::new();
    let mut all_output = Vec::new();
    let mut stdout_done = false;
    let mut stderr_done = false;

    // Stream both stdout and stderr
    loop {
        if stdout_done && stderr_done {
            break;
        }

        tokio::select! {
            result = stdout_reader.read_line(&mut stdout_line), if !stdout_done => {
                match result {
                    Ok(0) => {
                        stdout_done = true;
                    }
                    Ok(_) => {
                        let trimmed = stdout_line.trim();
                        if !trimmed.is_empty() {
                            all_output.push(trimmed.to_string());
                            if let Some(handle) = app_handle {
                                let _ = handle.emit("build://output", serde_json::json!({
                                    "line": trimmed.to_string(),
                                    "type": "stdout"
                                }));
                            }
                        }
                        stdout_line.clear();
                    }
                    Err(_) => {
                        stdout_done = true;
                    }
                }
            }
            result = stderr_reader.read_line(&mut stderr_line), if !stderr_done => {
                match result {
                    Ok(0) => {
                        stderr_done = true;
                    }
                    Ok(_) => {
                        let trimmed = stderr_line.trim();
                        if !trimmed.is_empty() {
                            all_output.push(trimmed.to_string());
                            // Determine if it's an error or info
                            let line_type = if trimmed.to_lowercase().contains("error") || 
                                             trimmed.to_lowercase().contains("failed") {
                                "error"
                            } else {
                                "stderr"
                            };
                            
                            if let Some(handle) = app_handle {
                                let _ = handle.emit("build://output", serde_json::json!({
                                    "line": trimmed.to_string(),
                                    "type": line_type
                                }));
                            }
                        }
                        stderr_line.clear();
                    }
                    Err(_) => {
                        stderr_done = true;
                    }
                }
            }
        }
    }

    // Wait for process to complete
    let status = child.wait().await
        .map_err(|e| format!("Failed to wait for docker build: {}", e))?;

    let output_text = all_output.join("\n");

    if status.success() {
        // Emit completion event
        if let Some(handle) = app_handle {
            let _ = handle.emit("build://complete", serde_json::json!({
                "tag": tag,
                "output": output_text.clone()
            }));
        }
        Ok(output_text)
    } else {
        // Emit error event
        if let Some(handle) = app_handle {
            let _ = handle.emit("build://error", serde_json::json!({
                "tag": tag,
                "error": output_text.clone()
            }));
        }
        Err(output_text)
    }
}

/// List all containers (running and stopped)
pub async fn list_containers(all: bool) -> Result<Vec<Container>, String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("ps");
    cmd.arg("--format");
    cmd.arg("{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.CreatedAt}}");
    
    if all {
        cmd.arg("-a");
    }

    let output = cmd.output().await.map_err(|e| format!("Failed to list containers: {}", e))?;

    if !output.status.success() {
        return Err(String::from_utf8_lossy(&output.stderr).to_string());
    }

    let stdout = String::from_utf8_lossy(&output.stdout);
    let containers: Vec<Container> = stdout
        .lines()
        .filter_map(|line| {
            let parts: Vec<&str> = line.split('|').collect();
            if parts.len() == 5 {
                Some(Container {
                    id: parts[0].to_string(),
                    name: parts[1].to_string(),
                    image: parts[2].to_string(),
                    status: parts[3].to_string(),
                    created: parts[4].to_string(),
                })
            } else {
                None
            }
        })
        .collect();

    Ok(containers)
}

/// Run a Docker container
pub async fn run_container(config: RunContainerConfig) -> Result<String, String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("run");
    
    if config.detach {
        cmd.arg("-d");
    }
    
    if let Some(name) = config.name {
        cmd.arg("--name").arg(name);
    }
    
    for port in config.ports {
        cmd.arg("-p").arg(port);
    }
    
    for env_var in config.env_vars {
        cmd.arg("-e").arg(env_var);
    }
    
    for volume in config.volumes {
        cmd.arg("-v").arg(volume);
    }
    
    cmd.arg(&config.image);
    
    if let Some(command) = config.command {
        for arg in command {
            cmd.arg(arg);
        }
    }

    let output = cmd.output().await.map_err(|e| format!("Failed to run container: {}", e))?;

    if output.status.success() {
        let container_id = String::from_utf8_lossy(&output.stdout).trim().to_string();
        Ok(container_id)
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

/// Stop a running container
pub async fn stop_container(container_id: &str, force: bool) -> Result<(), String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("stop");
    
    if force {
        cmd.arg("--time").arg("0");
    }
    
    cmd.arg(container_id);

    let output = cmd.output().await.map_err(|e| format!("Failed to stop container: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

/// Remove a container
pub async fn remove_container(container_id: &str, force: bool) -> Result<(), String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("rm");
    
    if force {
        cmd.arg("-f");
    }
    
    cmd.arg(container_id);

    let output = cmd.output().await.map_err(|e| format!("Failed to remove container: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

/// Get container logs (non-streaming version for now)
/// Returns all logs up to the specified tail count
pub async fn get_container_logs(
    container_id: &str,
    tail: Option<usize>,
) -> Result<String, String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("logs");
    
    if let Some(n) = tail {
        cmd.arg("--tail").arg(n.to_string());
    }
    
    cmd.arg(container_id);

    let output = cmd.output().await.map_err(|e| format!("Failed to get container logs: {}", e))?;

    if output.status.success() {
        Ok(String::from_utf8_lossy(&output.stdout).to_string())
    } else {
        Err(String::from_utf8_lossy(&output.stderr).to_string())
    }
}

/// Stream container logs in real-time with follow mode
pub async fn stream_container_logs(
    container_id: &str,
    tail: Option<usize>,
    app_handle: &AppHandle,
) -> Result<(), String> {
    let mut cmd = create_hidden_command("docker");
    cmd.arg("logs");
    cmd.arg("-f"); // Follow mode
    
    if let Some(n) = tail {
        cmd.arg("--tail").arg(n.to_string());
    }
    
    cmd.arg(container_id);
    cmd.stdout(std::process::Stdio::piped());
    cmd.stderr(std::process::Stdio::piped());

    let mut child = cmd.spawn()
        .map_err(|e| format!("Failed to start docker logs: {}", e))?;

    // Read stdout (logs go to stdout)
    let stdout = child.stdout.take().ok_or("Failed to capture stdout")?;
    let mut reader = BufReader::new(stdout);
    let mut line = String::new();

    // Emit initial event
    let _ = app_handle.emit("container://log", serde_json::json!({
        "container_id": container_id,
        "line": format!("Streaming logs for container {}...", container_id),
        "type": "info"
    }));

    // Stream logs line by line
    loop {
        match reader.read_line(&mut line).await {
            Ok(0) => {
                // EOF - container might have stopped
                let _ = app_handle.emit("container://log", serde_json::json!({
                    "container_id": container_id,
                    "line": "Log stream ended (container may have stopped)",
                    "type": "info"
                }));
                break;
            }
            Ok(_) => {
                let trimmed = line.trim();
                if !trimmed.is_empty() {
                    // Determine log type (error detection)
                    let line_type = if trimmed.to_lowercase().contains("error") || 
                                     trimmed.to_lowercase().contains("fatal") ||
                                     trimmed.to_lowercase().contains("panic") {
                        "error"
                    } else if trimmed.to_lowercase().contains("warn") || 
                              trimmed.to_lowercase().contains("warning") {
                        "warning"
                    } else {
                        "stdout"
                    };

                    let _ = app_handle.emit("container://log", serde_json::json!({
                        "container_id": container_id,
                        "line": trimmed.to_string(),
                        "type": line_type
                    }));
                }
                line.clear();
            }
            Err(e) => {
                let _ = app_handle.emit("container://log", serde_json::json!({
                    "container_id": container_id,
                    "line": format!("Error reading logs: {}", e),
                    "type": "error"
                }));
                break;
            }
        }
    }

    // Wait for process (it will run until container stops or we kill it)
    let _ = child.wait().await;
    Ok(())
}

