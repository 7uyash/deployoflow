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

/// Deploy to Render
pub async fn deploy_to_render(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let api_token = get_api_token(&DeploymentPlatform::Render).await?;
    let client = Client::new();

    // Render API: Create a new web service from Docker image
    let url = "https://api.render.com/v1/services";
    
    // Render expects ownerId (account/team ID) - this would need to be fetched from user's account
    // For MVP, we'll create a simple deployment config
    let region = config.region.clone().unwrap_or_else(|| "oregon".to_string());
    let body = serde_json::json!({
        "type": "web_service",
        "name": config.service_name,
        "image": config.image,
        "region": region,
        "envVars": config.env_vars.iter().map(|(k, v)| {
            serde_json::json!({
                "key": k,
                "value": v
            })
        }).collect::<Vec<_>>(),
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
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Render deployment failed: {}", error_text));
    }

    let service_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Render response: {}", e))?;

    Ok(DeploymentService {
        id: service_data["service"]["id"]
            .as_str()
            .ok_or("Missing service ID")?
            .to_string(),
        name: config.service_name,
        platform: DeploymentPlatform::Render,
        image: Some(config.image),
        region: config.region,
        env_vars: config.env_vars,
        status: DeploymentStatus::Building,
        url: service_data["service"]["serviceDetails"]["url"]
            .as_str()
            .map(|s| s.to_string()),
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

/// Deploy to Railway
pub async fn deploy_to_railway(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let _api_token = get_api_token(&DeploymentPlatform::Railway).await?;
    let _client = Client::new();

    // Railway API: Deploy from Docker image
    // Railway uses GraphQL API
    let _url = "https://backboard.railway.app/graphql/v1";
    
    // For MVP, we'll use a simplified approach with REST if available
    // Railway also supports deploying from Docker images via their CLI
    // This is a placeholder implementation - Railway's API requires project setup first
    
    let _mutation = format!(r#"
        mutation {{
            deploymentCreate(
                serviceId: "{}",
                image: "{}",
                variables: {}
            ) {{
                id
                status
            }}
        }}
    "#, config.service_name, config.image, 
        serde_json::to_string(&config.env_vars).unwrap_or_else(|_| "{}".to_string()));

    // Note: Railway's API requires project/service creation first
    // This is a simplified implementation for MVP
    Ok(DeploymentService {
        id: uuid::Uuid::new_v4().to_string(),
        name: config.service_name,
        platform: DeploymentPlatform::Railway,
        image: Some(config.image),
        region: config.region,
        env_vars: config.env_vars,
        status: DeploymentStatus::Building,
        url: None,
        created_at: Some(chrono::Utc::now().to_rfc3339()),
    })
}

/// Get deployment status from Railway
pub async fn get_railway_status(_service_id: &str) -> Result<DeploymentStatus, String> {
    let _api_token = get_api_token(&DeploymentPlatform::Railway).await?;
    
    // Placeholder - Railway status check implementation
    Ok(DeploymentStatus::Unknown)
}

// ==================== FLY.IO API ====================

/// Deploy to Fly.io
pub async fn deploy_to_flyio(config: DeploymentConfig) -> Result<DeploymentService, String> {
    let api_token = get_api_token(&DeploymentPlatform::FlyIo).await?;
    let client = Client::new();

    // Fly.io API: Deploy Docker image
    let app_name = config.service_name.clone();
    let url = format!("https://api.machines.dev/v1/apps/{}/machines", app_name);

    // Fly.io requires an app to be created first (via `fly apps create`)
    // For MVP, we'll create a deployment config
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
        let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
        return Err(format!("Fly.io deployment failed: {}", error_text));
    }

    let machine_data: serde_json::Value = response.json().await
        .map_err(|e| format!("Failed to parse Fly.io response: {}", e))?;

    Ok(DeploymentService {
        id: machine_data["id"]
            .as_str()
            .ok_or("Missing machine ID")?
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

