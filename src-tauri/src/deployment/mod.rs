use serde::{Deserialize, Serialize};
use reqwest::Client;
use crate::secrets::get_credential;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DeploymentPlatform {
    Render,
    Railway,
    FlyIo,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeploymentService {
    pub id: String,
    pub name: String,
    pub platform: DeploymentPlatform,
    pub image: Option<String>, // Docker image to deploy
    pub region: Option<String>, // Region for deployment
    pub env_vars: Vec<(String, String)>, // Environment variables
    pub status: DeploymentStatus,
    pub url: Option<String>, // Deployed service URL
    pub created_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum DeploymentStatus {
    Pending,
    Building,
    Deploying,
    Live,
    Failed,
    Stopped,
    Unknown,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[allow(dead_code)]
pub struct DeploymentProgress {
    pub stage: String, // "creating", "building", "deploying", "live", "error"
    pub message: String,
    pub progress_percent: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeploymentConfig {
    pub platform: DeploymentPlatform,
    pub service_name: String,
    pub image: String, // Full image path: registry/image:tag
    pub region: Option<String>,
    pub env_vars: Vec<(String, String)>,
}

/// Get API token from keychain for a platform
async fn get_api_token(platform: &DeploymentPlatform) -> Result<String, String> {
    let service_name = match platform {
        DeploymentPlatform::Render => "render_api_token",
        DeploymentPlatform::Railway => "railway_api_token",
        DeploymentPlatform::FlyIo => "flyio_api_token",
    };

    let credential = get_credential(service_name)?
        .ok_or_else(|| format!("No API token found for {:?}", platform))?;
    credential.password.ok_or_else(|| format!("No API token found for {:?}", platform))
}

// ==================== RENDER API ====================

/// Get Render owner ID from API
async fn get_render_owner_id(api_token: &str) -> Result<String, String> {
    let client = Client::new();
    let url = "https://api.render.com/v1/owners";
    
    let response = client
        .get(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .send()
        .await
        .map_err(|e| format!("Failed to fetch Render account: {}", e))?;

    if !response.status().is_success() {
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Failed to get Render account info: {}", error_text));
    }

    let owners: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Render owners response: {}", e))?;
    
    // Get first owner (user account or team)
    if let Some(owners_array) = owners.as_array() {
        if let Some(first_owner) = owners_array.first() {
            if let Some(owner_id) = first_owner["owner"]["id"].as_str() {
                return Ok(owner_id.to_string());
            }
        }
    }
    
    Err("No owner ID found. Please ensure your Render API token has access to an account.".to_string())
}

/// Deploy to Render
pub async fn deploy_to_render(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let api_token = get_api_token(&DeploymentPlatform::Render).await?;
    let client = Client::new();

    // First, get the owner ID
    let owner_id = get_render_owner_id(&api_token).await?;

    // Render API: Create a new web service from Docker image
    let url = "https://api.render.com/v1/services";
    
    let region = config.region.clone().unwrap_or_else(|| "oregon".to_string());
    
    // Convert env vars to Render's format
    let env_vars: Vec<serde_json::Value> = config.env_vars.iter()
        .map(|(k, v)| {
            serde_json::json!({
                "key": k,
                "value": v
            })
        })
        .collect();
    
    let body = serde_json::json!({
        "type": "web_service",
        "name": config.service_name,
        "ownerId": owner_id,
        "image": {
            "imagePath": config.image
        },
        "region": region,
        "envVars": env_vars,
        "planId": "starter", // Free tier plan
        "autoDeploy": false,
    });

    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Render API request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        
        // Provide helpful error messages
        let error_msg = if status == 401 {
            "Authentication failed. Please check your Render API token in credentials.".to_string()
        } else if status == 400 {
            format!("Invalid request: {}. Check service name (must be unique) and image format.", error_text)
        } else if status == 403 {
            "Permission denied. Your API token may not have permission to create services.".to_string()
        } else {
            error_text
        };
        
        return Err(format!("Render deployment failed (HTTP {}): {}", status, error_msg));
    }

    let service_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Render response: {}", e))?;

    // Extract service ID and URL from response
    let service_id = service_data["service"]["id"]
        .as_str()
        .or_else(|| service_data["id"].as_str())
        .ok_or("Missing service ID in response")?
        .to_string();
    
    let service_url = service_data["service"]["serviceDetails"]["url"]
        .as_str()
        .or_else(|| service_data["service"]["url"].as_str())
        .map(|s| s.to_string());

    Ok(DeploymentService {
        id: service_id,
        name: config.service_name,
        platform: DeploymentPlatform::Render,
        image: Some(config.image),
        region: config.region,
        env_vars: config.env_vars,
        status: DeploymentStatus::Building,
        url: service_url,
        created_at: Some(chrono::Utc::now().to_rfc3339()),
    })
}

/// Get deployment status from Render
pub async fn get_render_status(service_id: &str) -> Result<DeploymentStatus, String> {
    let api_token = get_api_token(&DeploymentPlatform::Render).await?;
    let client = Client::new();

    let url = format!("https://api.render.com/v1/services/{}", service_id);
    
    let response = client
        .get(&url)
        .header("Authorization", format!("Bearer {}", api_token))
        .send()
        .await
        .map_err(|e| format!("Render API request failed: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Failed to get Render status: HTTP {}", response.status()));
    }

    let service_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Render response: {}", e))?;

    let status_str = service_data["service"]["liveService"]
        .as_str()
        .unwrap_or("unknown");

    Ok(match status_str {
        "suspended" => DeploymentStatus::Stopped,
        "live" => DeploymentStatus::Live,
        _ => DeploymentStatus::Unknown,
    })
}

// ==================== RAILWAY API ====================

/// Get Railway project ID (creates project if needed)
async fn get_or_create_railway_project(api_token: &str, project_name: &str) -> Result<String, String> {
    let client = Client::new();
    let url = "https://backboard.railway.app/graphql/v2";
    
    // First, try to list projects to find existing one
    let query = r#"
        query {
            projects {
                edges {
                    node {
                        id
                        name
                    }
                }
            }
        }
    "#;
    
    let body = serde_json::json!({
        "query": query
    });
    
    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Railway API request failed: {}", e))?;

    if response.status().is_success() {
        if let Ok(data) = response.json::<serde_json::Value>().await {
            if let Some(edges) = data["data"]["projects"]["edges"].as_array() {
                for edge in edges {
                    if let Some(name) = edge["node"]["name"].as_str() {
                        if name == project_name {
                            if let Some(id) = edge["node"]["id"].as_str() {
                                return Ok(id.to_string());
                            }
                        }
                    }
                }
            }
        }
    }
    
    // Create new project if not found
    let mutation = r#"
        mutation($name: String!) {
            projectCreate(name: $name) {
                id
                name
            }
        }
    "#;
    
    let body = serde_json::json!({
        "query": mutation,
        "variables": {
            "name": project_name
        }
    });
    
    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Railway API request failed: {}", e))?;

    if !response.status().is_success() {
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Failed to create Railway project: {}", error_text));
    }

    let data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Railway response: {}", e))?;
    
    Ok(data["data"]["projectCreate"]["id"]
        .as_str()
        .ok_or("Missing project ID in response")?
        .to_string())
}

/// Deploy to Railway
pub async fn deploy_to_railway(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let api_token = get_api_token(&DeploymentPlatform::Railway).await?;
    let client = Client::new();

    // Railway API: Deploy from Docker image
    let url = "https://backboard.railway.app/graphql/v2";
    
    // Get or create project
    let project_id = get_or_create_railway_project(&api_token, &config.service_name).await?;
    
    // Create service in project
    let create_service_mutation = r#"
        mutation($projectId: String!, $name: String!) {
            serviceCreate(projectId: $projectId, name: $name) {
                id
                name
            }
        }
    "#;
    
    let body = serde_json::json!({
        "query": create_service_mutation,
        "variables": {
            "projectId": project_id,
            "name": config.service_name
        }
    });
    
    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Railway API request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Railway deployment failed (HTTP {}): {}. Note: Railway requires a project to exist first.", status, error_text));
    }

    let data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Railway response: {}", e))?;
    
    let service_id = data["data"]["serviceCreate"]["id"]
        .as_str()
        .ok_or("Missing service ID in response")?
        .to_string();
    
    // Create deployment with Docker image
    let deploy_mutation = r#"
        mutation($serviceId: String!, $image: String!) {
            deploymentCreate(serviceId: $serviceId, image: $image) {
                id
                status
            }
        }
    "#;
    
    let body = serde_json::json!({
        "query": deploy_mutation,
        "variables": {
            "serviceId": service_id,
            "image": config.image
        }
    });
    
    let _response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Railway deployment request failed: {}", e))?;

    let service_name = config.service_name.clone();
    Ok(DeploymentService {
        id: service_id,
        name: service_name.clone(),
        platform: DeploymentPlatform::Railway,
        image: Some(config.image),
        region: config.region,
        env_vars: config.env_vars,
        status: DeploymentStatus::Building,
        url: Some(format!("https://{}.railway.app", service_name)),
        created_at: Some(chrono::Utc::now().to_rfc3339()),
    })
}

/// Get deployment status from Railway
pub async fn get_railway_status(service_id: &str) -> Result<DeploymentStatus, String> {
    let api_token = get_api_token(&DeploymentPlatform::Railway).await?;
    let client = Client::new();
    let url = "https://backboard.railway.app/graphql/v2";
    
    let query = format!(r#"
        query {{
            service(id: "{}") {{
                deployments {{
                    edges {{
                        node {{
                            status
                        }}
                    }}
                }}
            }}
        }}
    "#, service_id);
    
    let body = serde_json::json!({
        "query": query
    });
    
    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Railway API request failed: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Failed to get Railway status: HTTP {}", response.status()));
    }

    let data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Railway response: {}", e))?;
    
    if let Some(deployments) = data["data"]["service"]["deployments"]["edges"].as_array() {
        if let Some(latest) = deployments.first() {
            if let Some(status_str) = latest["node"]["status"].as_str() {
                return Ok(match status_str {
                    "BUILDING" => DeploymentStatus::Building,
                    "DEPLOYING" => DeploymentStatus::Deploying,
                    "SUCCESS" | "ACTIVE" => DeploymentStatus::Live,
                    "FAILED" | "CRASHED" => DeploymentStatus::Failed,
                    "INACTIVE" => DeploymentStatus::Stopped,
                    _ => DeploymentStatus::Unknown,
                });
            }
        }
    }
    
    Ok(DeploymentStatus::Unknown)
}

// ==================== FLY.IO API ====================

/// Create Fly.io app if it doesn't exist
async fn ensure_flyio_app(api_token: &str, app_name: &str, org_slug: Option<&str>) -> Result<(), String> {
    let client = Client::new();
    let url = "https://api.machines.dev/v1/apps";
    
    // Check if app exists
    let check_url = format!("{}/{}", url, app_name);
    let response = client
        .get(&check_url)
        .header("Authorization", format!("Bearer {}", api_token))
        .send()
        .await;
    
    if let Ok(resp) = response {
        if resp.status().is_success() {
            return Ok(()); // App exists
        }
    }
    
    // Create app
    let mut body = serde_json::json!({
        "app_name": app_name,
    });
    
    if let Some(org) = org_slug {
        body["org_slug"] = serde_json::Value::String(org.to_string());
    }
    
    let response = client
        .post(url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Fly.io API request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        
        if status == 422 && error_text.contains("already exists") {
            return Ok(()); // App already exists (race condition)
        }
        
        return Err(format!("Failed to create Fly.io app (HTTP {}): {}. Note: App name must be globally unique.", status, error_text));
    }

    Ok(())
}

/// Deploy to Fly.io
pub async fn deploy_to_flyio(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let api_token = get_api_token(&DeploymentPlatform::FlyIo).await?;
    let client = Client::new();

    let app_name = config.service_name.clone();
    
    // Ensure app exists (create if needed)
    ensure_flyio_app(&api_token, &app_name, None).await?;

    // Fly.io API: Deploy Docker image as a machine
    let url = format!("https://api.machines.dev/v1/apps/{}/machines", app_name);

    // Convert env_vars Vec<(String, String)> to object
    let env_map: serde_json::Map<String, serde_json::Value> = config.env_vars.iter()
        .map(|(k, v)| (k.clone(), serde_json::Value::String(v.clone())))
        .collect();
    
    let region = config.region.clone().unwrap_or_else(|| "iad".to_string());
    
    let body = serde_json::json!({
        "config": {
            "image": config.image,
            "env": env_map,
            "region": region,
            "size": "shared-cpu-1x", // Default machine size
            "auto_start": true,
        }
    });

    let response = client
        .post(&url)
        .header("Authorization", format!("Bearer {}", api_token))
        .header("Content-Type", "application/json")
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("Fly.io API request failed: {}", e))?;

    if !response.status().is_success() {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        
        let error_msg = if status == 401 {
            "Authentication failed. Please check your Fly.io API token.".to_string()
        } else if status == 404 {
            format!("App '{}' not found. Ensure the app name is correct.", app_name)
        } else {
            error_text
        };
        
        return Err(format!("Fly.io deployment failed (HTTP {}): {}", status, error_msg));
    }

    let machine_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Fly.io response: {}", e))?;

    Ok(DeploymentService {
        id: machine_data["id"]
            .as_str()
            .or_else(|| machine_data["machine"]["id"].as_str())
            .ok_or("Missing machine ID in response")?
            .to_string(),
        name: config.service_name,
        platform: DeploymentPlatform::FlyIo,
        image: Some(config.image),
        region: config.region,
        env_vars: config.env_vars,
        status: DeploymentStatus::Deploying,
        url: Some(format!("https://{}.fly.dev", app_name)),
        created_at: Some(chrono::Utc::now().to_rfc3339()),
    })
}

/// Get deployment status from Fly.io
pub async fn get_flyio_status(machine_id: &str) -> Result<DeploymentStatus, String> {
    let api_token = get_api_token(&DeploymentPlatform::FlyIo).await?;
    let client = Client::new();

    let url = format!("https://api.machines.dev/v1/machines/{}", machine_id);
    
    let response = client
        .get(&url)
        .header("Authorization", format!("Bearer {}", api_token))
        .send()
        .await
        .map_err(|e| format!("Fly.io API request failed: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Failed to get Fly.io status: HTTP {}", response.status()));
    }

    let machine_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Fly.io response: {}", e))?;

    let state = machine_data["state"]
        .as_str()
        .unwrap_or("unknown");

    Ok(match state {
        "started" => DeploymentStatus::Live,
        "stopped" => DeploymentStatus::Stopped,
        "starting" => DeploymentStatus::Deploying,
        _ => DeploymentStatus::Unknown,
    })
}

/// Deploy to any platform
pub async fn deploy(config: DeploymentConfig) -> Result<DeploymentService, String> {
    match config.platform {
        DeploymentPlatform::Render => deploy_to_render(config).await,
        DeploymentPlatform::Railway => deploy_to_railway(config).await,
        DeploymentPlatform::FlyIo => deploy_to_flyio(config).await,
    }
}

/// Get deployment status for any platform
pub async fn get_deployment_status(platform: DeploymentPlatform, service_id: &str) -> Result<DeploymentStatus, String> {
    match platform {
        DeploymentPlatform::Render => get_render_status(service_id).await,
        DeploymentPlatform::Railway => get_railway_status(service_id).await,
        DeploymentPlatform::FlyIo => get_flyio_status(service_id).await,
    }
}

