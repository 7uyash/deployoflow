use serde::{Deserialize, Serialize};

/// Credential service types
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[allow(dead_code)]
pub enum ServiceType {
    DockerHub,
    GHCR,
    AwsEcr,
    Render,
    Railway,
    FlyIo,
    Custom,
}

impl ServiceType {
    #[allow(dead_code)]
    pub fn as_str(&self) -> &'static str {
        match self {
            ServiceType::DockerHub => "dockerhub",
            ServiceType::GHCR => "ghcr",
            ServiceType::AwsEcr => "awsecr",
            ServiceType::Render => "render",
            ServiceType::Railway => "railway",
            ServiceType::FlyIo => "flyio",
            ServiceType::Custom => "custom",
        }
    }

    #[allow(dead_code)]
    pub fn from_str(s: &str) -> Self {
        match s {
            "dockerhub" => ServiceType::DockerHub,
            "ghcr" => ServiceType::GHCR,
            "awsecr" => ServiceType::AwsEcr,
            "render" => ServiceType::Render,
            "railway" => ServiceType::Railway,
            "flyio" => ServiceType::FlyIo,
            _ => ServiceType::Custom,
        }
    }

    #[allow(dead_code)]
    pub fn display_name(&self) -> &'static str {
        match self {
            ServiceType::DockerHub => "Docker Hub",
            ServiceType::GHCR => "GitHub Container Registry",
            ServiceType::AwsEcr => "AWS ECR",
            ServiceType::Render => "Render",
            ServiceType::Railway => "Railway",
            ServiceType::FlyIo => "Fly.io",
            ServiceType::Custom => "Custom",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Credential {
    pub service: String, // e.g., "dockerhub", "render"
    pub username: Option<String>,
    pub password: Option<String>, // Password or token
    pub custom_name: Option<String>, // For custom services
}

/// Store a credential in the OS keychain
pub fn store_credential(credential: &Credential) -> Result<(), String> {
    let service_name = format!("deployoflow:{}", credential.service);
    
    let entry = keyring::Entry::new(&service_name, &credential.service)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;

    // Store credential as JSON (username:password or just password)
    let credential_data = if let Some(ref username) = credential.username {
        format!("{}:{}", username, credential.password.as_deref().unwrap_or(""))
    } else {
        credential.password.as_deref().unwrap_or("").to_string()
    };

    entry
        .set_password(&credential_data)
        .map_err(|e| format!("Failed to store credential in keychain: {}", e))?;

    Ok(())
}

/// Retrieve a credential from the OS keychain
pub fn get_credential(service: &str) -> Result<Option<Credential>, String> {
    let service_name = format!("deployoflow:{}", service);
    
    let entry = keyring::Entry::new(&service_name, service)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;

    match entry.get_password() {
        Ok(password_data) => {
            // Parse credential data (format: "username:password" or just "password")
            let (username, password) = if password_data.contains(':') {
                let parts: Vec<&str> = password_data.splitn(2, ':').collect();
                (Some(parts[0].to_string()), Some(parts[1].to_string()))
            } else {
                (None, Some(password_data))
            };

            Ok(Some(Credential {
                service: service.to_string(),
                username,
                password,
                custom_name: None,
            }))
        }
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(format!("Failed to retrieve credential from keychain: {}", e)),
    }
}

/// Delete a credential from the OS keychain
pub fn delete_credential(service: &str) -> Result<(), String> {
    let service_name = format!("deployoflow:{}", service);
    
    let entry = keyring::Entry::new(&service_name, service)
        .map_err(|e| format!("Failed to create keyring entry: {}", e))?;

    entry
        .delete_password()
        .map_err(|e| format!("Failed to delete credential from keychain: {}", e))?;

    Ok(())
}

/// List all stored credential services (keyring doesn't support listing, so we maintain a registry)
/// For MVP, we'll check for common services
/// Check if a credential exists for a service
pub fn has_credential(service: &str) -> bool {
    get_credential(service).map(|opt| opt.is_some()).unwrap_or(false)
}

/// Get list of services that might have credentials (checks common ones)
pub fn list_credential_services() -> Vec<String> {
    let common_services = vec![
        "dockerhub",
        "ghcr",
        "awsecr",
        "render",
        "railway",
        "flyio",
    ];

    common_services
        .into_iter()
        .filter(|service| has_credential(service))
        .map(|s| s.to_string())
        .collect()
}

