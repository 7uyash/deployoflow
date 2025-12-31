use serde::{Deserialize, Serialize};
use tokio::process::Command as AsyncCommand;
use tokio::io::{AsyncBufReadExt, BufReader};
use tauri::{AppHandle, Emitter};
use crate::secrets::get_credential;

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

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum RegistryType {
    DockerHub,
    GHCR,
    AwsEcr,
    Custom(String), // Custom registry URL
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)] // Will be used for real-time push progress in future
pub struct PushProgress {
    pub stage: String, // "authenticating", "tagging", "pushing", "complete", "error"
    pub message: String,
    pub progress_percent: Option<f64>,
}

/// Authenticate with Docker Hub
pub async fn login_dockerhub(username: &str, password: &str) -> Result<(), String> {
    let mut output = create_hidden_command("docker")
        .arg("login")
        .arg("--username")
        .arg(username)
        .arg("--password-stdin")
        .arg("docker.io")
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start docker login: {}", e))?;

    // Write password to stdin
    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = output.stdin.take() {
        stdin
            .write_all(password.as_bytes())
            .await
            .map_err(|e| format!("Failed to write password: {}", e))?;
        stdin.flush().await.map_err(|e| format!("Failed to flush: {}", e))?;
        drop(stdin);
    }

    let output_result = output
        .wait_with_output()
        .await
        .map_err(|e| format!("Failed to complete docker login: {}", e))?;

    if output_result.status.success() {
        Ok(())
    } else {
        let error_msg = String::from_utf8_lossy(&output_result.stderr);
        Err(format!("Docker login failed: {}", error_msg))
    }
}

/// Authenticate with GitHub Container Registry
pub async fn login_ghcr(username: &str, token: &str) -> Result<(), String> {
    // GHCR uses GitHub username and personal access token
    let mut output = create_hidden_command("docker")
        .arg("login")
        .arg("ghcr.io")
        .arg("--username")
        .arg(username)
        .arg("--password-stdin")
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start docker login: {}", e))?;

    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = output.stdin.take() {
        stdin
            .write_all(token.as_bytes())
            .await
            .map_err(|e| format!("Failed to write token: {}", e))?;
        stdin.flush().await.map_err(|e| format!("Failed to flush: {}", e))?;
        drop(stdin);
    }

    let output_result = output
        .wait_with_output()
        .await
        .map_err(|e| format!("Failed to complete docker login: {}", e))?;

    if output_result.status.success() {
        Ok(())
    } else {
        let error_msg = String::from_utf8_lossy(&output_result.stderr);
        Err(format!("GHCR login failed: {}", error_msg))
    }
}

/// Authenticate with a custom registry
pub async fn login_custom_registry(registry_url: &str, username: &str, password: &str) -> Result<(), String> {
    let mut output = create_hidden_command("docker")
        .arg("login")
        .arg("--username")
        .arg(username)
        .arg("--password-stdin")
        .arg(registry_url)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start docker login: {}", e))?;

    // Write password to stdin
    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = output.stdin.take() {
        stdin
            .write_all(password.as_bytes())
            .await
            .map_err(|e| format!("Failed to write password: {}", e))?;
        stdin.flush().await.map_err(|e| format!("Failed to flush: {}", e))?;
        drop(stdin);
    }

    let output_result = output
        .wait_with_output()
        .await
        .map_err(|e| format!("Failed to complete docker login: {}", e))?;

    if output_result.status.success() {
        Ok(())
    } else {
        let error_msg = String::from_utf8_lossy(&output_result.stderr);
        Err(format!("Custom registry login failed: {}", error_msg))
    }
}

/// Authenticate with AWS ECR (requires AWS CLI and configured credentials)
/// For MVP, we'll use AWS CLI to get the login token
#[allow(dead_code)] // Will be used when AWS ECR is fully implemented
pub async fn login_awsecr(region: &str, registry_url: &str) -> Result<(), String> {
    // Get ECR login password using AWS CLI
    // Requires AWS CLI to be installed and credentials configured
    let ecr_output = create_hidden_command("aws")
        .arg("ecr")
        .arg("get-login-password")
        .arg("--region")
        .arg(region)
        .output()
        .await
        .map_err(|e| format!("Failed to get ECR login token. Make sure AWS CLI is installed and configured: {}", e))?;

    if !ecr_output.status.success() {
        let error_msg = String::from_utf8_lossy(&ecr_output.stderr);
        return Err(format!("Failed to get ECR login token: {}", error_msg));
    }

    let ecr_password = String::from_utf8(ecr_output.stdout)
        .map_err(|e| format!("Failed to parse ECR password: {}", e))?
        .trim()
        .to_string();

    // Login to ECR
    let mut login_output = create_hidden_command("docker")
        .arg("login")
        .arg("--username")
        .arg("AWS")
        .arg("--password-stdin")
        .arg(registry_url)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start docker login: {}", e))?;

    use tokio::io::AsyncWriteExt;
    if let Some(mut stdin) = login_output.stdin.take() {
        stdin
            .write_all(ecr_password.as_bytes())
            .await
            .map_err(|e| format!("Failed to write password: {}", e))?;
        stdin.flush().await.map_err(|e| format!("Failed to flush: {}", e))?;
        drop(stdin);
    }

    let login_result = login_output
        .wait_with_output()
        .await
        .map_err(|e| format!("Failed to complete docker login: {}", e))?;

    if login_result.status.success() {
        Ok(())
    } else {
        let error_msg = String::from_utf8_lossy(&login_result.stderr);
        Err(format!("ECR login failed: {}", error_msg))
    }
}

/// Tag image for registry
pub async fn tag_image(source: &str, target: &str) -> Result<(), String> {
    let output = create_hidden_command("docker")
        .arg("tag")
        .arg(source)
        .arg(target)
        .output()
        .await
        .map_err(|e| format!("Failed to tag image: {}", e))?;

    if output.status.success() {
        Ok(())
    } else {
        let error_msg = String::from_utf8_lossy(&output.stderr);
        Err(format!("Failed to tag image: {}", error_msg))
    }
}

/// Push image to registry with real-time progress streaming
/// Returns the full registry URL where the image was pushed
pub async fn push_image(
    registry_type: RegistryType,
    image: &str,
    tag: &str,
    app_handle: Option<&AppHandle>,
    registry_url: Option<&str>,
    region: Option<&str>,
) -> Result<String, String> {
    // Get credentials from keychain
    let credential = match &registry_type {
        RegistryType::DockerHub => get_credential("dockerhub")?,
        RegistryType::GHCR => get_credential("ghcr")?,
        RegistryType::AwsEcr => get_credential("awsecr")?,
        RegistryType::Custom(registry_url) => {
            // For custom registries, use the registry URL as the service name
            // Users should configure credentials with the registry URL as the service name
            get_credential(registry_url)?
        },
    };

    let credential = credential.ok_or_else(|| {
        format!("No credentials found for registry. Please configure credentials first.")
    })?;

    // Authenticate with registry
    match registry_type {
        RegistryType::DockerHub => {
            let username = credential.username.ok_or("Docker Hub requires username")?;
            let password = credential.password.ok_or("Docker Hub requires password")?;
            login_dockerhub(&username, &password).await?;
            
            // Tag image: image:tag -> username/image:tag
            let registry_image = format!("{}/{}", username, image);
            let registry_tag = format!("{}:{}", registry_image, tag);
            
            // If source image doesn't have the registry prefix, tag it
            if !image.contains('/') || !image.starts_with(&username) {
                let source_tag = format!("{}:{}", image, tag);
                tag_image(&source_tag, &registry_tag).await?;
            }

            // Push to Docker Hub with streaming
            push_image_with_progress(&registry_tag, app_handle).await
        }
        RegistryType::GHCR => {
            // GHCR format: ghcr.io/username/image:tag
            // For GHCR: username is GitHub username, password is personal access token
            let username = credential.username.as_deref().ok_or("GHCR requires GitHub username")?;
            let token = credential.password.ok_or("GHCR requires personal access token")?;
            
            // GHCR login uses username and token as password
            login_ghcr(username, &token).await?;

            // Tag image for GHCR
            let registry_image = format!("ghcr.io/{}/{}", username, image);
            let registry_tag = format!("{}:{}", registry_image, tag);
            let source_tag = format!("{}:{}", image, tag);
            
            tag_image(&source_tag, &registry_tag).await?;

            // Push to GHCR with streaming
            push_image_with_progress(&registry_tag, app_handle).await
        }
        RegistryType::AwsEcr => {
            // For AWS ECR, we need registry URL and region
            // Format: {account_id}.dkr.ecr.{region}.amazonaws.com/{image}:{tag}
            let registry_url = registry_url.ok_or("AWS ECR requires registry URL (e.g., 123456789012.dkr.ecr.us-east-1.amazonaws.com)")?;
            let region = region.ok_or("AWS ECR requires region (e.g., us-east-1)")?;
            
            // Login to ECR using AWS CLI
            login_awsecr(region, registry_url).await?;
            
            // Tag image for ECR
            let registry_image = format!("{}/{}", registry_url, image);
            let registry_tag = format!("{}:{}", registry_image, tag);
            let source_tag = format!("{}:{}", image, tag);
            
            tag_image(&source_tag, &registry_tag).await?;
            
            // Push to ECR with streaming
            push_image_with_progress(&registry_tag, app_handle).await
        }
        RegistryType::Custom(registry_url) => {
            // For custom registries, we need username and password
            let username = credential.username.ok_or("Custom registry requires username")?;
            let password = credential.password.ok_or("Custom registry requires password")?;
            
            // Login to custom registry
            login_custom_registry(&registry_url, &username, &password).await?;
            
            // Tag image for custom registry
            // Format: registry_url/image:tag
            let registry_image = format!("{}/{}", registry_url, image);
            let registry_tag = format!("{}:{}", registry_image, tag);
            let source_tag = format!("{}:{}", image, tag);
            
            tag_image(&source_tag, &registry_tag).await?;
            
            // Push to custom registry with streaming
            push_image_with_progress(&registry_tag, app_handle).await
        }
    }
}

/// Push image with real-time progress streaming
async fn push_image_with_progress(
    image_tag: &str,
    app_handle: Option<&AppHandle>,
) -> Result<String, String> {
    // Emit initial progress
    if let Some(handle) = app_handle {
        let _ = handle.emit("registry://progress", serde_json::json!({
            "stage": "pushing",
            "message": format!("Pushing {}...", image_tag),
            "progress_percent": None::<f64>
        }));
    }

    let mut child = create_hidden_command("docker")
        .arg("push")
        .arg(image_tag)
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("Failed to start docker push: {}", e))?;

    // Read stderr (Docker push progress goes to stderr)
    let stderr = child.stderr.take().ok_or("Failed to capture stderr")?;
    let mut reader = BufReader::new(stderr);
    let mut line = String::new();

    // Parse progress from Docker output
    // Docker output format: "Layer 1/5: abc123... 50%"
    while reader.read_line(&mut line).await.is_ok() && !line.is_empty() {
        let trimmed = line.trim();
        if !trimmed.is_empty() {
            // Extract progress information
            let progress_msg = if trimmed.contains('%') {
                // Try to extract percentage
                if let Some(percent_start) = trimmed.rfind('%') {
                    let before_percent = &trimmed[..percent_start];
                    if let Some(num_start) = before_percent.rfind(|c: char| c.is_whitespace() || c == ':') {
                        if let Ok(percent) = before_percent[num_start + 1..].trim().parse::<f64>() {
                            if let Some(handle) = app_handle {
                                let _ = handle.emit("registry://progress", serde_json::json!({
                                    "stage": "pushing",
                                    "message": trimmed.to_string(),
                                    "progress_percent": percent
                                }));
                            }
                            line.clear();
                            continue;
                        }
                    }
                }
                trimmed.to_string()
            } else {
                trimmed.to_string()
            };

            // Emit progress event
            if let Some(handle) = app_handle {
                let _ = handle.emit("registry://progress", serde_json::json!({
                    "stage": "pushing",
                    "message": progress_msg,
                    "progress_percent": None::<f64>
                }));
            }
        }
        line.clear();
    }

    // Wait for process to complete
    let status = child.wait().await.map_err(|e| format!("Failed to wait for docker push: {}", e))?;

    if status.success() {
        // Emit completion event
        if let Some(handle) = app_handle {
            let _ = handle.emit("registry://progress", serde_json::json!({
                "stage": "complete",
                "message": format!("Successfully pushed {}", image_tag),
                "progress_percent": 100.0
            }));
        }
        Ok(image_tag.to_string())
    } else {
        // Emit error event
        if let Some(handle) = app_handle {
            let _ = handle.emit("registry://progress", serde_json::json!({
                "stage": "error",
                "message": "Push failed",
                "progress_percent": None::<f64>
            }));
        }
        Err(format!("Failed to push image: {}", image_tag))
    }
}

/// Check if credentials exist for a registry
pub fn has_registry_credentials(registry: &str) -> bool {
    crate::secrets::has_credential(registry)
}

