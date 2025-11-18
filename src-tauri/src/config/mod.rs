use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::fs;
use chrono::{DateTime, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub path: String,
    pub dockerfile_path: Option<String>,
    pub env_file_path: Option<String>,
    pub build_command: Option<String>,
    pub default_tag: String,
    pub package_manager: Option<String>, // "npm", "yarn", "pip", etc.
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ProjectDetectionResult {
    pub dockerfile_path: Option<PathBuf>,
    pub env_file_path: Option<PathBuf>,
    pub package_manager: Option<String>,
    pub build_command: Option<String>,
    pub project_type: Option<String>, // "node", "python", "rust", etc.
}

/// Scan a directory for project files (Dockerfile, .env, package manifests)
pub fn detect_project_structure(project_path: &Path) -> Result<ProjectDetectionResult, String> {
    if !project_path.exists() || !project_path.is_dir() {
        return Err(format!("Path does not exist or is not a directory: {:?}", project_path));
    }

    let mut result = ProjectDetectionResult {
        dockerfile_path: None,
        env_file_path: None,
        package_manager: None,
        build_command: None,
        project_type: None,
    };

    // Detect Dockerfile
    let dockerfile_candidates = ["Dockerfile", "docker/Dockerfile", "docker/Dockerfile.prod"];
    for candidate in dockerfile_candidates.iter() {
        let dockerfile_path = project_path.join(candidate);
        if dockerfile_path.exists() {
            result.dockerfile_path = Some(dockerfile_path);
            break;
        }
    }

    // Detect .env file
    let env_candidates = [".env", ".env.local", ".env.production"];
    for candidate in env_candidates.iter() {
        let env_path = project_path.join(candidate);
        if env_path.exists() {
            result.env_file_path = Some(env_path);
            break;
        }
    }

    // Detect package.json (Node.js)
    let package_json_path = project_path.join("package.json");
    if package_json_path.exists() {
        result.project_type = Some("node".to_string());
        if let Ok(content) = fs::read_to_string(&package_json_path) {
            if let Ok(json) = serde_json::from_str::<serde_json::Value>(&content) {
                // Check for npm/yarn scripts
                if let Some(scripts) = json.get("scripts").and_then(|s| s.as_object()) {
                    // Prefer build script
                    if scripts.contains_key("build") {
                        if let Some(package_manager) = detect_package_manager(project_path) {
                            result.package_manager = Some(package_manager.clone());
                            result.build_command = Some(format!("{} build", package_manager));
                        } else {
                            result.build_command = Some("npm run build".to_string());
                        }
                    } else if scripts.contains_key("start") {
                        if let Some(package_manager) = detect_package_manager(project_path) {
                            result.package_manager = Some(package_manager.clone());
                            result.build_command = Some(format!("{} start", package_manager));
                        }
                    }
                }
            }
        }
    }
    // Detect requirements.txt (Python)
    else if project_path.join("requirements.txt").exists() {
        result.project_type = Some("python".to_string());
        result.package_manager = Some("pip".to_string());
    }
    // Detect Cargo.toml (Rust)
    else if project_path.join("Cargo.toml").exists() {
        result.project_type = Some("rust".to_string());
        result.package_manager = Some("cargo".to_string());
        result.build_command = Some("cargo build --release".to_string());
    }
    // Detect go.mod (Go)
    else if project_path.join("go.mod").exists() {
        result.project_type = Some("go".to_string());
        result.package_manager = Some("go".to_string());
        result.build_command = Some("go build".to_string());
    }

    Ok(result)
}

/// Detect package manager from lock files
fn detect_package_manager(project_path: &Path) -> Option<String> {
    if project_path.join("yarn.lock").exists() {
        Some("yarn".to_string())
    } else if project_path.join("pnpm-lock.yaml").exists() {
        Some("pnpm".to_string())
    } else if project_path.join("package-lock.json").exists() {
        Some("npm".to_string())
    } else {
        None
    }
}

/// Create a new project from a directory path
pub fn create_project(name: String, project_path: PathBuf) -> Result<Project, String> {
    let detection = detect_project_structure(&project_path)?;
    
    let project_path_str = project_path
        .to_str()
        .ok_or("Path contains invalid UTF-8")?
        .to_string();

    let default_tag = format!("{}:latest", name.to_lowercase().replace(' ', "-"));

    let now = Utc::now();

    Ok(Project {
        id: Uuid::new_v4().to_string(),
        name,
        path: project_path_str,
        dockerfile_path: detection.dockerfile_path
            .and_then(|p| p.to_str().map(|s| s.to_string())),
        env_file_path: detection.env_file_path
            .and_then(|p| p.to_str().map(|s| s.to_string())),
        build_command: detection.build_command,
        default_tag,
        package_manager: detection.package_manager,
        created_at: now,
        updated_at: now,
    })
}

/// Load projects from app data directory
pub async fn load_projects(app_data_dir: &Path) -> Result<Vec<Project>, String> {
    let projects_file = app_data_dir.join("projects.json");
    
    if !projects_file.exists() {
        return Ok(Vec::new());
    }

    let content = fs::read_to_string(&projects_file)
        .map_err(|e| format!("Failed to read projects file: {}", e))?;

    let projects: Vec<Project> = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse projects file: {}", e))?;

    Ok(projects)
}

/// Save projects to app data directory
pub async fn save_projects(app_data_dir: &Path, projects: &[Project]) -> Result<(), String> {
    // Ensure directory exists
    fs::create_dir_all(app_data_dir)
        .map_err(|e| format!("Failed to create app data directory: {}", e))?;

    let projects_file = app_data_dir.join("projects.json");

    let content = serde_json::to_string_pretty(projects)
        .map_err(|e| format!("Failed to serialize projects: {}", e))?;

    fs::write(&projects_file, content)
        .map_err(|e| format!("Failed to write projects file: {}", e))?;

    Ok(())
}

/// Add or update a project in the list
pub async fn save_project(app_data_dir: &Path, project: Project) -> Result<(), String> {
    let mut projects = load_projects(app_data_dir).await?;

    // Update existing or add new
    if let Some(existing) = projects.iter_mut().find(|p| p.id == project.id) {
        *existing = project;
    } else {
        projects.push(project);
    }

    save_projects(app_data_dir, &projects).await
}

/// Delete a project
pub async fn delete_project(app_data_dir: &Path, project_id: &str) -> Result<(), String> {
    let mut projects = load_projects(app_data_dir).await?;

    projects.retain(|p| p.id != project_id);

    save_projects(app_data_dir, &projects).await
}

