#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod docker;
mod config;
mod secrets;
mod registry;
mod deployment;

use docker::{detect_docker, Container, RunContainerConfig};
use config::{Project, create_project, load_projects, save_project, delete_project, detect_project_structure};
use secrets::{Credential, store_credential, get_credential, delete_credential, list_credential_services};
use registry::{RegistryType, push_image, has_registry_credentials};
use deployment::{DeploymentPlatform, DeploymentConfig, DeploymentService, DeploymentStatus, deploy, get_deployment_status};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use std::path::PathBuf;

#[derive(Serialize)]
struct DockerStatusResponse {
    installed: bool,
    running: bool,
    version: Option<String>,
    message: String,
}

#[tauri::command]
async fn get_docker_status(app_handle: AppHandle) -> Result<DockerStatusResponse, String> {
    let status = detect_docker().await;
    
    // Emit event for real-time updates
    app_handle
        .emit("docker://status", &status)
        .map_err(|e| format!("Failed to emit event: {}", e))?;

    Ok(DockerStatusResponse {
        installed: status.installed,
        running: status.running,
        version: status.version,
        message: status.message,
    })
}

#[tauri::command]
async fn build_docker_image(
    app_handle: AppHandle,
    context_path: String,
    tag: String,
    dockerfile: Option<String>,
    build_args: Option<Vec<(String, String)>>,
) -> Result<String, String> {
    docker::build_image(
        &context_path,
        &tag,
        dockerfile.as_deref(),
        Some(&app_handle),
        build_args.as_deref(),
    )
    .await
}

#[tauri::command]
async fn list_containers(all: bool) -> Result<Vec<Container>, String> {
    docker::list_containers(all).await
}

#[tauri::command]
async fn run_container(config: RunContainerConfig) -> Result<String, String> {
    docker::run_container(config).await
}

#[tauri::command]
async fn stop_container(container_id: String, force: bool) -> Result<(), String> {
    docker::stop_container(&container_id, force).await
}

#[tauri::command]
async fn remove_container(container_id: String, force: bool) -> Result<(), String> {
    docker::remove_container(&container_id, force).await
}

#[tauri::command]
async fn get_container_logs(container_id: String, tail: Option<usize>) -> Result<String, String> {
    docker::get_container_logs(&container_id, tail).await
}

#[tauri::command]
async fn stream_container_logs(
    app_handle: AppHandle,
    container_id: String,
    tail: Option<usize>,
) -> Result<(), String> {
    docker::stream_container_logs(&container_id, tail, &app_handle).await
}

#[tauri::command]
async fn detect_project(project_path: String) -> Result<serde_json::Value, String> {
    let path = PathBuf::from(project_path);
    let detection = detect_project_structure(&path)?;
    
    Ok(serde_json::json!({
        "dockerfile_path": detection.dockerfile_path.and_then(|p| p.to_str().map(|s| s.to_string())),
        "env_file_path": detection.env_file_path.and_then(|p| p.to_str().map(|s| s.to_string())),
        "package_manager": detection.package_manager,
        "build_command": detection.build_command,
        "project_type": detection.project_type,
    }))
}

#[tauri::command]
async fn create_project_command(
    name: String,
    project_path: String,
    app_handle: AppHandle,
) -> Result<Project, String> {
    let path = PathBuf::from(project_path);
    let project = create_project(name, path)?;
    
    // Get app data directory
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    // Save project
    save_project(&app_data_dir, project.clone()).await?;
    
    Ok(project)
}

#[tauri::command]
async fn list_projects(app_handle: AppHandle) -> Result<Vec<Project>, String> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    load_projects(&app_data_dir).await
}

#[tauri::command]
async fn update_project(
    project: Project,
    app_handle: AppHandle,
) -> Result<(), String> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    save_project(&app_data_dir, project).await
}

#[tauri::command]
async fn delete_project_command(
    project_id: String,
    app_handle: AppHandle,
) -> Result<(), String> {
    let app_data_dir = app_handle
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    delete_project(&app_data_dir, &project_id).await
}

#[tauri::command]
async fn store_credential_command(credential: Credential) -> Result<(), String> {
    store_credential(&credential)
}

#[tauri::command]
async fn get_credential_command(service: String) -> Result<Option<Credential>, String> {
    get_credential(&service)
}

#[tauri::command]
async fn delete_credential_command(service: String) -> Result<(), String> {
    delete_credential(&service)
}

#[tauri::command]
async fn list_credential_services_command() -> Result<Vec<String>, String> {
    Ok(list_credential_services())
}

#[tauri::command]
async fn has_credential_command(service: String) -> Result<bool, String> {
    Ok(secrets::has_credential(&service))
}

#[tauri::command]
async fn push_to_registry(
    app_handle: AppHandle,
    registry_type: String,
    image: String,
    tag: String,
    registry_url: Option<String>,
    region: Option<String>,
) -> Result<String, String> {
    let registry = match registry_type.as_str() {
        "dockerhub" => RegistryType::DockerHub,
        "ghcr" => RegistryType::GHCR,
        "awsecr" => RegistryType::AwsEcr,
        custom => {
            // If it's a custom registry, we need the registry URL
            // For now, we'll use the registry_type as the URL if it's not a known type
            // The frontend should pass the actual registry URL
            RegistryType::Custom(
                registry_url
                    .as_ref()
                    .map(|s| s.clone())              // clone the String, not the Option
                    .unwrap_or_else(|| custom.to_string())
            )
            },
    };

    push_image(
        registry,
        &image,
        &tag,
        Some(&app_handle),
        registry_url.as_deref(),
        region.as_deref(),
    )
    .await
}

#[tauri::command]
async fn has_registry_credentials_command(registry: String) -> Result<bool, String> {
    Ok(has_registry_credentials(&registry))
}

#[tauri::command]
async fn deploy_to_cloud(
    platform: String,
    service_name: String,
    image: String,
    region: Option<String>,
    env_vars: Vec<(String, String)>,
) -> Result<DeploymentService, String> {
    let deployment_platform = match platform.as_str() {
        "render" => DeploymentPlatform::Render,
        "railway" => DeploymentPlatform::Railway,
        "flyio" => DeploymentPlatform::FlyIo,
        _ => return Err(format!("Unknown platform: {}", platform)),
    };

    let config = DeploymentConfig {
        platform: deployment_platform,
        service_name,
        image,
        region,
        env_vars,
    };

    deploy(config).await
}

#[tauri::command]
async fn get_cloud_deployment_status(
    platform: String,
    service_id: String,
) -> Result<DeploymentStatus, String> {
    let deployment_platform = match platform.as_str() {
        "render" => DeploymentPlatform::Render,
        "railway" => DeploymentPlatform::Railway,
        "flyio" => DeploymentPlatform::FlyIo,
        _ => return Err(format!("Unknown platform: {}", platform)),
    };

    get_deployment_status(deployment_platform, &service_id).await
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_docker_status,
            build_docker_image,
            list_containers,
            run_container,
            stop_container,
            remove_container,
            get_container_logs,
            stream_container_logs,
            detect_project,
            create_project_command,
            list_projects,
            update_project,
            delete_project_command,
            store_credential_command,
            get_credential_command,
            delete_credential_command,
            list_credential_services_command,
            has_credential_command,
            push_to_registry,
            has_registry_credentials_command,
            deploy_to_cloud,
            get_cloud_deployment_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running DeployoFlow");
}
