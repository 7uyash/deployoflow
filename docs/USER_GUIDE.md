# DeployoFlow User Guide

Complete guide to using all features of DeployoFlow.

## Table of Contents

1. [Interface Overview](#interface-overview)
2. [Project Management](#project-management)
3. [Docker Operations](#docker-operations)
4. [Registry Operations](#registry-operations)
5. [Cloud Deployment](#cloud-deployment)
6. [Container Management](#container-management)
7. [Activity & History](#activity--history)
8. [Tips & Best Practices](#tips--best-practices)

---

## Interface Overview

### Layout Structure

```
┌─────┬──────────────┬─────────────────────────────┐
│     │              │  Top Bar: Docker Status     │
│  🏠 │  Projects    │  + Deploy Button            │
│  📁 │  Sidebar     ├─────────────────────────────┤
│  🕘 │              │                             │
│     │  - Project 1 │  Dashboard Cards:           │
│     │  - Project 2 │  - Project Snapshot         │
│     │  - Project 3 │  - Build Image              │
│     │              │  - Push to Registry         │
│     │  [+ Add]     │  - Deploy Providers         │
│     │              │  - Containers                │
└─────┴──────────────┴─────────────────────────────┘
```

### Navigation

- **Side Rail**: Quick navigation (Dashboard, Projects, Activity)
- **Projects Sidebar**: List of all projects with status indicators
- **Main Canvas**: Dashboard with action cards
- **Top Bar**: Docker status indicator and quick actions

---

## Project Management

### Adding a Project

1. Click **"＋ Add Project"** in the Projects sidebar
2. **Step 1 - Select Path**:
   - Click "Browse" or enter path manually
   - Path should point to your project root directory
3. **Step 2 - Name Project**:
   - Enter a friendly name (e.g., "My Web App")
   - This is for display only
4. **Step 3 - Review Detection**:
   - Review detected files:
     - ✅ Dockerfile found
     - ✅ .env file found
     - ✅ Project type (Node.js, Python, etc.)
     - ✅ Build command (if available)
   - Click "Create Project"

### What Gets Detected

**Dockerfile Detection:**
- Checks: `Dockerfile`, `docker/Dockerfile`, `docker/Dockerfile.prod`
- Shows full path if found

**Environment Files:**
- Checks: `.env`, `.env.local`, `.env.production`
- Lists all found files

**Project Type:**
- **Node.js**: Detects `package.json`
- **Python**: Detects `requirements.txt`
- **Rust**: Detects `Cargo.toml`
- **Go**: Detects `go.mod`

**Build Commands:**
- Extracts from `package.json` scripts
- Shows default build command if available

### Managing Projects

- **View Projects**: All projects listed in sidebar
- **Project Status**: 
  - "Ready" = Dockerfile found
  - "No Dockerfile" = No Dockerfile detected
- **Select Project**: Click on project to select (highlighting coming soon)

**Note**: Projects are saved automatically and persist across app restarts.

---

## Docker Operations

### Building Docker Images

#### Basic Build

1. Go to **"Build Image"** card
2. Enter **Image Tag**: `myapp:latest` (format: `name:tag`)
3. Enter **Context Path**: Usually `.` for current directory, or full path
4. **Dockerfile** (optional): Leave empty for default `Dockerfile`, or specify custom path
5. Click **"Build Image"**

#### Real-Time Build Output

- **Live Streaming**: See each build step as it happens
- **Color Coding**:
  - 🔵 Blue = Info messages
  - 🟡 Yellow = Warnings/stderr
  - 🔴 Red = Errors
  - ⚪ White = Standard output
- **Auto-Scroll**: Automatically scrolls to latest output (toggleable)
- **Clear Logs**: Button to clear build output

#### Build Best Practices

- **Tag Naming**: Use semantic versioning (`app:v1.0.0`) or descriptive tags
- **Context Path**: Should point to directory containing Dockerfile
- **Custom Dockerfile**: Use when Dockerfile is in subdirectory

### Viewing Build History

- All builds are tracked in **Activity Drawer** (🕘 button)
- Filter by "Build" type to see only build operations
- Shows success/failure status and timestamps

---

## Registry Operations

### Supported Registries

1. **Docker Hub** (`docker.io`)
   - Requires: Username + Password
   - Format: `username/image:tag`

2. **GitHub Container Registry** (`ghcr.io`)
   - Requires: GitHub Username + Personal Access Token
   - Format: `ghcr.io/username/image:tag`

3. **AWS ECR** (Coming Soon)
   - Requires: AWS CLI configured + Registry URL
   - Format: `{account}.dkr.ecr.{region}.amazonaws.com/image:tag`

### Configuring Registry Credentials

1. Go to **"Push to Registry"** card
2. Click **"Configure Credentials"**
3. **Step 1 - Select Service**:
   - Choose: Docker Hub, GHCR, AWS ECR, or Custom
4. **Step 2 - Enter Credentials**:
   - **Docker Hub**: Username (required) + Password (required)
   - **GHCR**: Username (optional) + Personal Access Token (required)
   - **Cloud Platforms**: API Token (required)
   - Toggle "Store in keychain" (recommended: ON)
5. **Step 3 - Confirm**:
   - Review entered information
   - Click "Save"

**Security Note**: Credentials are encrypted and stored in OS keychain. Never visible in UI or logs.

### Pushing Images

1. Go to **"Push to Registry"** card
2. **Select Registry**: Choose from dropdown (Docker Hub, GHCR, AWS ECR)
3. **Check Credentials**: 
   - ✅ Green check = Credentials configured
   - ⚠️ Warning = No credentials (click "Configure")
4. **Enter Image**: Image name (e.g., `myapp`)
5. **Enter Tag**: Tag name (e.g., `latest`)
6. Click **"Push Image"**

#### Real-Time Push Progress

- **Progress Bar**: Shows percentage completion
- **Layer Progress**: See each layer being uploaded
- **Status Messages**: Real-time updates from Docker
- **Completion**: Success toast when push completes

#### Image Tagging

DeployoFlow automatically handles image tagging:
- **Docker Hub**: Tags as `username/image:tag`
- **GHCR**: Tags as `ghcr.io/username/image:tag`
- Source image is tagged before push

---

## Cloud Deployment

### Supported Platforms

1. **Render** (`render.com`)
   - Regions: Oregon, Frankfurt, Singapore, Mumbai
   - Requires: API Token

2. **Railway** (`railway.app`)
   - Regions: US West, US East, EU West
   - Requires: API Token

3. **Fly.io** (`fly.io`)
   - Regions: IAD, SJC, LHR, CDG, NRT
   - Requires: API Token

### Deployment Wizard

#### Step 1: Select Provider & Basic Config

1. Click **"Deploy"** next to your platform
2. **Platform**: Pre-selected (can change)
3. **Service Name**: Unique name for your service (e.g., `my-web-app`)
4. **Docker Image**: Full image path:
   - Local: `myapp:latest`
   - Registry: `username/myapp:latest` or `ghcr.io/username/myapp:latest`
5. **Region** (optional): Choose closest to your users, or leave default

#### Step 2: Environment Variables

1. **Add Variables**: Click "+ Add" button
2. **Enter Key-Value Pairs**:
   - Key: `DATABASE_URL`
   - Value: `postgresql://...`
3. **Remove Variables**: Click "×" next to variable
4. **Empty Variables**: Automatically filtered out

**Common Environment Variables:**
- `NODE_ENV=production`
- `PORT=3000`
- `DATABASE_URL=...`
- `API_KEY=...`

#### Step 3: Review & Deploy

1. **Review Configuration**:
   - Platform, service name, image
   - Region (if specified)
   - Environment variables
2. **Verify**: Make sure everything looks correct
3. Click **"Deploy"**
4. **Wait**: Deployment starts (status shown in wizard)
5. **Success**: Get deployment URL when complete

### Deployment Status

- **Pending**: Deployment queued
- **Building**: Building container
- **Deploying**: Deploying to platform
- **Live**: Service is running
- **Failed**: Deployment failed (check error message)

### Getting Deployment URL

After successful deployment:
- URL shown in deployment wizard
- Also available in Activity Drawer
- Click URL to open in browser

---

## Container Management

### Viewing Containers

1. Go to **"Containers"** card
2. See all containers (running and stopped)
3. **Status Indicators**:
   - 🟢 Green dot = Running
   - 🔴 Red dot = Stopped/Exited

### Container Information

Each container shows:
- **Name**: Container name or ID (first 12 chars)
- **Image**: Docker image used
- **Status**: Current status (e.g., "Up 2 hours", "Exited")

### Container Actions

#### View Logs
1. Click **"Logs"** button on container
2. **Log Viewer Opens**:
   - Real-time streaming logs
   - Color-coded by type (error, warning, info, stdout)
   - Auto-scroll toggle
   - Clear logs button
3. **Streaming**: Logs update in real-time (like `docker logs -f`)

#### Stop Container
1. Click **"Stop"** button (only for running containers)
2. Container stops gracefully
3. Status updates to "Stopped"
4. Success toast notification

#### Remove Container
1. Click **"Remove"** button
2. **Confirmation**: Confirm deletion
3. Container removed from system
4. Success toast notification

**Note**: Containers list auto-refreshes every 5 seconds.

---

## Activity & History

### Activity Drawer

Open from **🕘 Activity** button in side rail.

### Features

- **Event Timeline**: Chronological list of all operations
- **Filtering**: Filter by type:
  - **All**: Show everything
  - **Build**: Docker builds only
  - **Push**: Registry pushes only
  - **Deploy**: Deployments only
  - **Container**: Container operations
  - **System**: System events

### Event Details

Each event shows:
- **Icon**: Type indicator (🔨 Build, 📤 Push, 🚀 Deploy, 📦 Container, ⚙️ System)
- **Status Color**: 
  - 🟢 Green = Success
  - 🔴 Red = Error
  - 🟡 Yellow = Warning
  - 🔵 Blue = In Progress
- **Title**: Operation name
- **Message**: Detailed description
- **Timestamp**: Relative time ("Just now", "5m ago", "2h ago")
- **Metadata**: Additional info (click to expand)

### Clearing History

- Click **"Clear"** button in Activity Drawer
- Removes all events from history
- Also clears from localStorage

**Note**: Activity history persists across app restarts (stored in localStorage).

---

## Tips & Best Practices

### Docker Builds

1. **Use Semantic Versioning**: Tag images with versions (`app:v1.0.0`)
2. **Optimize Dockerfile**: Use multi-stage builds for smaller images
3. **Build Context**: Keep context path minimal (use `.dockerignore`)
4. **Watch Output**: Monitor build logs for errors early

### Registry Pushes

1. **Tag Before Push**: Use descriptive tags (`production`, `staging`, `v1.0.0`)
2. **Verify Credentials**: Check credential status before pushing
3. **Monitor Progress**: Watch progress bar for large images
4. **Test Locally**: Always test images locally before pushing

### Deployments

1. **Environment Variables**: Use environment variables for configuration
2. **Region Selection**: Choose region closest to your users
3. **Service Names**: Use lowercase, hyphens (e.g., `my-web-app`)
4. **Test Deployments**: Deploy to staging before production
5. **Monitor Status**: Check deployment status in Activity Drawer

### Security

1. **Credentials**: Always use keychain storage (default)
2. **API Tokens**: Use least-privilege tokens
3. **Environment Variables**: Never commit secrets to code
4. **Review Deployments**: Always review configuration before deploying

### Performance

1. **Image Size**: Keep Docker images small for faster pushes/deployments
2. **Build Cache**: Docker automatically caches layers
3. **Parallel Operations**: You can build while another build is running
4. **Activity History**: Clear old events periodically

### Troubleshooting

1. **Docker Not Running**: Check top bar status, start Docker Desktop
2. **Build Fails**: Check Dockerfile syntax, context path
3. **Push Fails**: Verify credentials, check image tag format
4. **Deploy Fails**: Check API token, verify image exists, review error message
5. **Logs Not Streaming**: Ensure container is running

---

## Keyboard Shortcuts

Currently, all operations are mouse/touch-based. Keyboard shortcuts coming in future updates.

---

## Getting Help

- Check [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues
- Review [FEATURES.md](./FEATURES.md) for complete feature list
- See [TUTORIAL_DOCKER.md](./TUTORIAL_DOCKER.md) for Docker-specific tutorials

