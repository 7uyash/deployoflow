# Backend Deployment Flow

## What Happens When You Click "Deploy"

When you click the "Deploy" button in the Deploy Providers section, here's the complete backend flow:

### 1. Frontend → Backend Communication

**Frontend (`useDeployment.ts`):**
- Calls Tauri command: `invoke("deploy_to_cloud", { platform, serviceName, image, region, envVars })`

**Backend (`main.rs`):**
- Receives command: `deploy_to_cloud()`
- Validates platform string ("render", "railway", "flyio")
- Creates `DeploymentConfig` struct
- Routes to platform-specific deployment function

### 2. Platform-Specific Deployment

#### **Render Deployment** (`deploy_to_render`)

**Steps:**
1. **Get API Token**: Retrieves Render API token from OS keychain
2. **Get Owner ID**: 
   - Calls `GET https://api.render.com/v1/owners`
   - Extracts first owner ID (user account or team)
   - Required for creating services
3. **Create Service**:
   - `POST https://api.render.com/v1/services`
   - Payload includes:
     - `type`: "web_service"
     - `name`: Service name
     - `ownerId`: Account/team ID
     - `image`: Docker image path
     - `region`: Deployment region
     - `envVars`: Environment variables array
     - `planId`: "starter" (free tier)
4. **Parse Response**:
   - Extracts service ID
   - Extracts service URL (if available)
   - Returns `DeploymentService` with status "Building"

**Error Handling:**
- 401: Authentication failed - check API token
- 400: Invalid request - check service name uniqueness and image format
- 403: Permission denied - token lacks permissions
- Other: Returns API error message

#### **Railway Deployment** (`deploy_to_railway`)

**Steps:**
1. **Get API Token**: Retrieves Railway API token from OS keychain
2. **Get or Create Project**:
   - Calls GraphQL: `query { projects { edges { node { id, name } } } }`
   - Searches for project with matching name
   - If not found, creates new project: `mutation { projectCreate(name: $name) { id } }`
3. **Create Service**:
   - GraphQL mutation: `mutation { serviceCreate(projectId: $id, name: $name) { id } }`
   - Creates service within the project
4. **Create Deployment**:
   - GraphQL mutation: `mutation { deploymentCreate(serviceId: $id, image: $image) { id, status } }`
   - Deploys Docker image to the service
5. **Return Result**:
   - Service ID from service creation
   - URL format: `https://{service-name}.railway.app`
   - Status: "Building"

**Error Handling:**
- GraphQL errors are parsed and returned
- Missing project/service creation errors are caught
- Returns helpful error messages

#### **Fly.io Deployment** (`deploy_to_flyio`)

**Steps:**
1. **Get API Token**: Retrieves Fly.io API token from OS keychain
2. **Ensure App Exists**:
   - Calls `GET https://api.machines.dev/v1/apps/{app_name}`
   - If app doesn't exist, creates it: `POST https://api.machines.dev/v1/apps`
   - App name must be globally unique
3. **Create Machine**:
   - `POST https://api.machines.dev/v1/apps/{app_name}/machines`
   - Payload includes:
     - `image`: Docker image
     - `env`: Environment variables object
     - `region`: Deployment region
     - `size`: "shared-cpu-1x" (default)
     - `auto_start`: true
4. **Return Result**:
   - Machine ID from response
   - URL format: `https://{app-name}.fly.dev`
   - Status: "Deploying"

**Error Handling:**
- 401: Authentication failed
- 404: App not found (shouldn't happen after ensure_app)
- 422: App name already exists (handled gracefully)
- Other: Returns API error message

### 3. Status Polling

After deployment starts, the frontend polls for status updates:

**Frontend (`useDeployment.ts`):**
- Calls `startPolling(platform, serviceId)`
- Polls every 5 seconds: `invoke("get_cloud_deployment_status", { platform, serviceId })`

**Backend Status Checking:**

**Render** (`get_render_status`):
- `GET https://api.render.com/v1/services/{service_id}`
- Checks `service.liveService` field
- Maps to: "live" → Live, "suspended" → Stopped, else → Unknown

**Railway** (`get_railway_status`):
- GraphQL query: `query { service(id: $id) { deployments { edges { node { status } } } } }`
- Gets latest deployment status
- Maps: "SUCCESS"/"ACTIVE" → Live, "FAILED"/"CRASHED" → Failed, "BUILDING" → Building, etc.

**Fly.io** (`get_flyio_status`):
- `GET https://api.machines.dev/v1/machines/{machine_id}`
- Checks `state` field
- Maps: "started" → Live, "stopped" → Stopped, "starting" → Deploying, else → Unknown

### 4. Error Scenarios

**Common Errors and Solutions:**

1. **"No API token found"**
   - **Cause**: Credentials not configured
   - **Solution**: Configure API token in credentials modal

2. **"Authentication failed" (401)**
   - **Cause**: Invalid or expired API token
   - **Solution**: Update API token in credentials

3. **"Invalid request" (400)**
   - **Cause**: Invalid service name, image format, or missing required fields
   - **Solution**: Check service name format, ensure image exists and is accessible

4. **"Permission denied" (403)**
   - **Cause**: API token lacks required permissions
   - **Solution**: Ensure token has deployment permissions

5. **"App/Service name already exists"**
   - **Cause**: Name must be globally unique
   - **Solution**: Use a different service name

6. **"Missing owner ID" (Render)**
   - **Cause**: Cannot fetch account information
   - **Solution**: Verify API token has account access

### 5. Data Flow Summary

```
User clicks "Deploy"
    ↓
Frontend: DeploymentWizard.handleDeploy()
    ↓
Frontend: useDeployment.deploy(config)
    ↓
Tauri IPC: invoke("deploy_to_cloud", config)
    ↓
Backend: deploy_to_cloud() command
    ↓
Backend: deploy(config) - routes to platform
    ↓
Platform-specific function:
  - Render: deploy_to_render()
  - Railway: deploy_to_railway()
  - Fly.io: deploy_to_flyio()
    ↓
API Calls:
  - Get API token from keychain
  - Platform-specific API requests
  - Parse response
    ↓
Return: DeploymentService
    ↓
Frontend: Receives result
    ↓
Frontend: Starts status polling
    ↓
Backend: get_cloud_deployment_status() (every 5s)
    ↓
Frontend: Updates UI with status
```

### 6. Required Credentials

Each platform requires an API token stored in OS keychain:

- **Render**: `render_api_token` - Get from https://dashboard.render.com/account/api-keys
- **Railway**: `railway_api_token` - Get from https://railway.app/account/tokens
- **Fly.io**: `flyio_api_token` - Get from https://fly.io/user/personal_access_tokens

### 7. Current Implementation Status

✅ **Render**: Fully implemented with owner ID fetching
✅ **Fly.io**: Fully implemented with app creation
⚠️ **Railway**: Implemented but may need GraphQL adjustments based on API version

All implementations include:
- Proper error handling
- Helpful error messages
- Status polling support
- Environment variable support
- Region selection