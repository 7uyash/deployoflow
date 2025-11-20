# Registry Push Tutorial

Complete guide to pushing Docker images to container registries.

## Table of Contents

1. [Understanding Container Registries](#understanding-container-registries)
2. [Setting Up Credentials](#setting-up-credentials)
3. [Pushing to Docker Hub](#pushing-to-docker-hub)
4. [Pushing to GitHub Container Registry](#pushing-to-github-container-registry)
5. [Push Progress & Monitoring](#push-progress--monitoring)
6. [Troubleshooting](#troubleshooting)

---

## Understanding Container Registries

### What is a Container Registry?

A container registry is a storage and distribution system for Docker images. Think of it like GitHub for Docker images—you push images there, and others (or your deployment platforms) can pull them.

### Supported Registries

#### 1. Docker Hub
- **URL**: `docker.io` (default registry)
- **Public**: Free public repositories
- **Private**: Paid private repositories
- **Format**: `username/image:tag`

#### 2. GitHub Container Registry (GHCR)
- **URL**: `ghcr.io`
- **Integrated**: With GitHub accounts
- **Free**: For public repos, paid for private
- **Format**: `ghcr.io/username/image:tag`

#### 3. AWS ECR (Coming Soon)
- **URL**: `{account}.dkr.ecr.{region}.amazonaws.com`
- **AWS**: Integrated with AWS services
- **Format**: `{account}.dkr.ecr.{region}.amazonaws.com/image:tag`

---

## Setting Up Credentials

### Why Credentials Are Needed

Registries require authentication to:
- Push images (upload)
- Pull private images
- Manage repositories

### Security Model

- **OS Keychain**: Credentials stored in Windows Credential Vault or macOS Keychain
- **Encrypted**: Uses OS-native encryption (AES-256 equivalent)
- **Never Logged**: Credentials never appear in logs or UI
- **Per-Service**: Each registry has separate credential entry

### Setting Up Docker Hub Credentials

#### Step 1: Get Your Credentials

1. **Create Account** (if needed):
   - Go to [hub.docker.com](https://hub.docker.com)
   - Sign up for free account

2. **Get Username**: Your Docker Hub username

3. **Get Password**: Your Docker Hub password (or access token)

#### Step 2: Configure in DeployoFlow

1. Go to **"Push to Registry"** card
2. Click **"Configure Credentials"**
3. **Select Service**: Choose "Docker Hub"
4. **Enter Username**: Your Docker Hub username
5. **Enter Password**: Your Docker Hub password
6. **Store in Keychain**: Toggle ON (recommended)
7. **Confirm**: Review and save

**Verification**: After saving, you'll see ✅ "Credentials configured" in the registry panel.

### Setting Up GHCR Credentials

#### Step 1: Create Personal Access Token

1. **Go to GitHub**:
   - Visit [github.com/settings/tokens](https://github.com/settings/tokens)
   - Click "Generate new token" → "Generate new token (classic)"

2. **Configure Token**:
   - **Note**: "DeployoFlow GHCR Access"
   - **Expiration**: Choose duration (90 days recommended)
   - **Scopes**: Check `write:packages` and `read:packages`
   - Click "Generate token"

3. **Copy Token**: Save token immediately (won't be shown again)

#### Step 2: Configure in DeployoFlow

1. Go to **"Push to Registry"** card
2. Click **"Configure Credentials"**
3. **Select Service**: Choose "GitHub Container Registry"
4. **Enter Username**: Your GitHub username (optional but recommended)
5. **Enter Token**: Paste your personal access token
6. **Store in Keychain**: Toggle ON
7. **Confirm**: Review and save

**Note**: For GHCR, the token acts as the password.

### Setting Up Cloud Platform Credentials

#### Render API Token

1. **Get Token**:
   - Go to [dashboard.render.com](https://dashboard.render.com)
   - Navigate to Account Settings → API Keys
   - Create new API key

2. **Configure**:
   - Select "Render" in credentials modal
   - Enter token (username optional)
   - Save

#### Railway API Token

1. **Get Token**:
   - Go to [railway.app](https://railway.app)
   - Navigate to Account Settings → API
   - Generate new token

2. **Configure**:
   - Select "Railway" in credentials modal
   - Enter token
   - Save

#### Fly.io API Token

1. **Get Token**:
   - Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
   - Run: `fly auth token`
   - Copy the token

2. **Configure**:
   - Select "Fly.io" in credentials modal
   - Enter token
   - Save

---

## Pushing to Docker Hub

### Prerequisites

- ✅ Docker Hub account created
- ✅ Credentials configured in DeployoFlow
- ✅ Docker image built locally

### Step-by-Step Push

#### 1. Build Your Image

First, build the image you want to push:
```
Tag: myapp:latest
Context: .
```

#### 2. Prepare for Push

1. Go to **"Push to Registry"** card
2. **Select Registry**: Choose "Docker Hub"
3. **Verify Credentials**: Should show ✅ "Credentials configured"

#### 3. Enter Image Details

- **Image**: Image name (e.g., `myapp`)
  - Don't include username here
  - DeployoFlow automatically prefixes with your username
  
- **Tag**: Tag name (e.g., `latest`, `v1.0.0`)

**Note**: Final image will be `username/myapp:tag`

#### 4. Push Image

1. Click **"Push Image"**
2. **Watch Progress**:
   - "Authenticating with registry..."
   - "Tagging image..."
   - "Pushing..." with progress bar
   - Layer-by-layer progress
3. **Wait for Completion**: Success toast appears

#### 5. Verify Push

- **Docker Hub**: Check [hub.docker.com](https://hub.docker.com) → Your repositories
- **Activity Drawer**: See push event in history
- **Success Message**: Shows full image URL

### Image Naming Rules

**Docker Hub Format**: `username/image:tag`

- **Username**: Your Docker Hub username (from credentials)
- **Image**: Image name (what you enter)
- **Tag**: Tag name (what you enter)

**Examples**:
- Input: Image=`myapp`, Tag=`latest` → Output: `johndoe/myapp:latest`
- Input: Image=`web-api`, Tag=`v1.0.0` → Output: `johndoe/web-api:v1.0.0`

---

## Pushing to GitHub Container Registry

### Prerequisites

- ✅ GitHub account
- ✅ Personal Access Token with `write:packages` scope
- ✅ Credentials configured
- ✅ Docker image built locally

### Step-by-Step Push

#### 1. Build Your Image

```
Tag: myapp:latest
Context: .
```

#### 2. Prepare for Push

1. Go to **"Push to Registry"** card
2. **Select Registry**: Choose "GitHub Container Registry"
3. **Verify Credentials**: Should show ✅ "Credentials configured"

#### 3. Enter Image Details

- **Image**: Image name (e.g., `myapp`)
- **Tag**: Tag name (e.g., `latest`)

**Note**: Final image will be `ghcr.io/username/myapp:tag`

#### 4. Push Image

1. Click **"Push Image"**
2. **Watch Progress**: Same as Docker Hub
3. **Wait for Completion**: Success toast

#### 5. Verify Push

- **GitHub**: Go to your GitHub profile → Packages
- **Activity Drawer**: See push event
- **Success Message**: Shows full image URL

### GHCR Image Format

**Format**: `ghcr.io/username/image:tag`

- **Username**: Your GitHub username
- **Image**: Image name you enter
- **Tag**: Tag name you enter

**Examples**:
- `ghcr.io/johndoe/myapp:latest`
- `ghcr.io/johndoe/web-api:v1.0.0`

### Making GHCR Images Public

By default, GHCR images are private. To make public:

1. Go to GitHub → Your profile → Packages
2. Click on your package
3. Go to Package settings
4. Change visibility to Public

---

## Push Progress & Monitoring

### Understanding Progress

#### Progress Bar
- **0-100%**: Shows overall push progress
- **Updates in Real-Time**: As Docker reports progress
- **Per-Layer**: Progress for each layer being uploaded

#### Progress Messages

**Stages**:
1. **"Authenticating with registry..."**: Logging in
2. **"Tagging image..."**: Preparing image
3. **"Pushing..."**: Uploading layers
4. **"Push complete!"**: Success

**Layer Progress**:
```
Layer 1/5: abc123... 100%
Layer 2/5: def456... 75%
Layer 3/5: ghi789... 50%
```

### Real-Time Updates

- **Event-Driven**: Updates via Tauri events
- **No Polling**: True real-time, not periodic checks
- **Smooth Progress**: Progress bar animates smoothly

### Monitoring Large Pushes

For large images:
- **Be Patient**: Large images take time
- **Watch Progress**: Monitor progress bar
- **Check Network**: Ensure stable internet connection
- **Don't Close**: Keep app open during push

---

## Troubleshooting

### Push Fails: "Authentication Failed"

**Symptoms**:
- Error: "Docker login failed"
- Error: "Authentication required"

**Solutions**:
1. **Check Credentials**: Verify username/password are correct
2. **Re-enter Credentials**: Delete and re-add in credentials modal
3. **Test Login**: Try `docker login` in terminal
4. **Check Token**: For GHCR, verify token has `write:packages` scope

### Push Fails: "Image Not Found"

**Symptoms**:
- Error: "image not found"
- Error: "tag does not exist"

**Solutions**:
1. **Build First**: Make sure image is built locally
2. **Check Tag**: Verify image tag matches what you're pushing
3. **List Images**: Run `docker images` to see available images
4. **Rebuild**: Rebuild image if needed

### Push Fails: "Permission Denied"

**Symptoms**:
- Error: "denied: requested access to the resource is denied"
- Error: "unauthorized"

**Solutions**:
1. **Check Username**: Verify Docker Hub username is correct
2. **Check Repository**: Ensure repository exists (Docker Hub creates automatically)
3. **GHCR**: Verify token has correct permissions
4. **Private Repos**: Check if you have access to private repositories

### Push Slow or Stuck

**Symptoms**:
- Progress bar doesn't move
- Push seems frozen

**Solutions**:
1. **Check Network**: Verify internet connection
2. **Large Image**: Large images take time, be patient
3. **Retry**: Cancel and try again
4. **Check Docker**: Ensure Docker Desktop is running properly

### Progress Not Showing

**Symptoms**:
- No progress bar
- No progress messages

**Solutions**:
1. **Wait**: Progress may take a moment to start
2. **Check Docker**: Ensure Docker is running
3. **Restart**: Close and reopen DeployoFlow
4. **Check Logs**: Look for error messages

---

## Best Practices

### Image Tagging

1. **Use Semantic Versioning**: `app:v1.0.0`, `app:v1.0.1`
2. **Use Descriptive Tags**: `production`, `staging`, `dev`
3. **Avoid `latest` for Production**: Use specific versions
4. **Tag Consistently**: Use same tagging scheme across projects

### Security

1. **Use Access Tokens**: Prefer tokens over passwords when possible
2. **Rotate Tokens**: Regularly update API tokens
3. **Least Privilege**: Only grant necessary permissions
4. **Private Images**: Use private repositories for sensitive images

### Performance

1. **Optimize Images**: Keep images small for faster pushes
2. **Use .dockerignore**: Exclude unnecessary files
3. **Multi-Stage Builds**: Reduce final image size
4. **Layer Caching**: Leverage Docker's layer caching

### Workflow

1. **Build Locally First**: Always test builds before pushing
2. **Tag Before Push**: Use meaningful tags
3. **Push to Dev First**: Test in development environment
4. **Monitor Progress**: Watch for errors during push
5. **Verify After Push**: Check registry to confirm image exists

---

## Registry-Specific Notes

### Docker Hub

- **Rate Limits**: Free accounts have pull rate limits
- **Public Repos**: Free unlimited public repositories
- **Private Repos**: Requires paid plan
- **Organization**: Can push to organization repos if member

### GitHub Container Registry

- **Package Limits**: Free accounts have storage/bandwidth limits
- **Visibility**: Can be public or private
- **GitHub Integration**: Appears in your GitHub profile
- **CI/CD**: Easy integration with GitHub Actions

### AWS ECR (Coming Soon)

- **Region-Specific**: Each region has separate registry
- **IAM Permissions**: Requires proper IAM roles
- **AWS Integration**: Works with ECS, Lambda, etc.
- **Lifecycle Policies**: Can configure image retention

---

## Next Steps

- Learn about [Cloud Deployment](./TUTORIAL_DEPLOYMENT.md)
- Review [Docker Operations](./TUTORIAL_DOCKER.md)
- Check [USER_GUIDE.md](./USER_GUIDE.md) for general usage

