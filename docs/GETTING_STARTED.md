# Getting Started with DeployoFlow

## Installation

### Prerequisites

#### Windows
1. **Rust Toolchain**
   - Install from [rustup.rs](https://rustup.rs/)
   - Run: `rustup install stable`

2. **Visual Studio Build Tools 2019+**
   - Download from [Microsoft](https://visualstudio.microsoft.com/downloads/)
   - Install "Desktop development with C++" workload
   - **Important**: Include Windows 10 SDK (required for system libraries)

3. **Node.js 18+**
   - Download from [nodejs.org](https://nodejs.org/)
   - Verify: `node --version` and `npm --version`

4. **Docker Desktop**
   - Download from [docker.com](https://www.docker.com/products/docker-desktop/)
   - Make sure Docker is running before using DeployoFlow

#### macOS
1. **Rust Toolchain**
   - Install from [rustup.rs](https://rustup.rs/)
   - Run: `rustup install stable`

2. **Xcode Command Line Tools**
   - Run: `xcode-select --install`

3. **Node.js 18+**
   - Download from [nodejs.org](https://nodejs.org/)

4. **Docker Desktop**
   - Download from [docker.com](https://www.docker.com/products/docker-desktop/)

### Building from Source

1. **Clone or Download the Project**
   ```bash
   cd D:\Projects_working\deployoflow
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Run in Development Mode**
   ```bash
   npm run tauri:dev
   ```
   This will:
   - Start Vite dev server (frontend)
   - Compile Rust backend
   - Launch the Tauri application

4. **Build Production Bundle**
   ```bash
   npm run tauri:build
   ```
   This creates:
   - **Windows**: `src-tauri/target/release/bundle/msi/deployoflow_0.1.0_x64_en-US.msi`
   - **macOS**: `src-tauri/target/release/bundle/dmg/deployoflow_0.1.0_x64.dmg`

## First Launch

### 1. Check Docker Status

When you first open DeployoFlow, check the top-left corner:
- **🟢 Green dot** = Docker is running and ready
- **🟡 Yellow dot** = Docker installed but not running
- **🔴 Red/warning** = Docker not installed

**If Docker is not running:**
- Windows: Open Docker Desktop from Start menu
- macOS: Open Docker Desktop from Applications

### 2. Add Your First Project

1. Click the **"＋ Add Project"** button in the Projects sidebar
2. Browse to your project directory (or enter the path)
3. Enter a project name
4. Review the detected files (Dockerfile, .env, etc.)
5. Click "Create Project"

**What gets detected:**
- Dockerfile (checks: `Dockerfile`, `docker/Dockerfile`, `docker/Dockerfile.prod`)
- Environment files (`.env`, `.env.local`, `.env.production`)
- Project type (Node.js, Python, Rust, Go based on manifest files)
- Build commands (from `package.json` scripts)

### 3. Configure Credentials (Optional but Recommended)

Before pushing to registries or deploying, configure your credentials:

1. Click **"Configure Credentials"** in the "Push to Registry" card
2. Select a service (Docker Hub, GHCR, Render, Railway, Fly.io)
3. Enter your credentials:
   - **Docker Hub**: Username + Password
   - **GHCR**: GitHub Username + Personal Access Token
   - **Cloud Platforms**: API Token
4. Toggle "Store in keychain" (enabled by default)
5. Review and confirm

**Credentials are stored securely:**
- Windows: Windows Credential Vault
- macOS: macOS Keychain
- Never visible in logs or UI

## Quick Start Workflow

### Scenario: Build and Deploy a Simple Web App

1. **Add Project**
   - Click "＋ Add Project"
   - Select your project folder
   - Name it (e.g., "my-web-app")

2. **Build Docker Image**
   - Go to "Build Image" card
   - Enter image tag (e.g., `my-web-app:latest`)
   - Enter context path (usually `.` for current directory)
   - Click "Build Image"
   - Watch real-time build output

3. **Push to Registry** (Optional)
   - Go to "Push to Registry" card
   - Select registry (Docker Hub, GHCR, etc.)
   - Enter image name and tag
   - Click "Push Image"
   - Watch real-time progress

4. **Deploy to Cloud**
   - Go to "Deploy Providers" card
   - Click "Deploy" next to your platform (Render, Railway, or Fly.io)
   - Follow the wizard:
     - Step 1: Select platform, enter service name, Docker image
     - Step 2: Configure environment variables
     - Step 3: Review configuration
     - Step 4: Deploy!
   - Get deployment URL when complete

## Understanding the Interface

### Side Rail (Left)
- **DF Logo** - App branding
- **🏠 Dashboard** - Main view (currently always active)
- **📁 Projects** - Project list (always visible in sidebar)
- **🕘 Activity** - Opens activity drawer

### Projects Sidebar (Middle)
- Lists all your projects
- Shows project name, path, and status
- **"＋ Add Project"** button at top

### Main Canvas (Right)
- **Top Bar**: Docker status + Deploy button
- **Dashboard Cards**:
  - Project Snapshot
  - Build Image
  - Push to Registry
  - Deploy Providers
  - Containers

### Activity Drawer (Right Side)
- Opens from Activity button (🕘)
- Shows all recent operations
- Filter by type (Build, Push, Deploy, Container, System)
- Clear history option

## Common First Tasks

### Task 1: Build Your First Image
1. Ensure Docker is running (check top-left status)
2. Add your project (if not already added)
3. In "Build Image" card:
   - Tag: `myapp:latest`
   - Context: `.` (or your project path)
   - Dockerfile: Leave empty for default `Dockerfile`
4. Click "Build Image"
5. Watch the real-time output

### Task 2: View Container Logs
1. Go to "Containers" card
2. Find your container in the list
3. Click "Logs" button
4. View real-time streaming logs
5. Toggle auto-scroll if needed

### Task 3: Deploy to Render
1. Configure Render API token (if not done):
   - Click "Configure Credentials" in Push to Registry
   - Select "Render"
   - Enter your API token
2. Build your image first
3. In "Deploy Providers", click "Deploy" next to Render
4. Follow the wizard:
   - Service name: `my-app`
   - Image: `myapp:latest` (or your registry image)
   - Region: Choose closest to you
   - Environment variables: Add any needed
5. Click "Deploy" and wait for success

## Troubleshooting First Launch

### Docker Not Detected
- **Symptom**: Red warning in top bar
- **Solution**: 
  - Install Docker Desktop
  - Make sure Docker Desktop is running
  - Restart DeployoFlow

### Build Fails
- **Check**: Docker is running
- **Check**: Dockerfile exists in context path
- **Check**: Context path is correct (usually `.` for current directory)
- **View**: Error details in build output panel

### Credentials Not Saving
- **Check**: OS keychain permissions
- **Windows**: Check Windows Credential Manager
- **macOS**: Check Keychain Access app
- **Try**: Re-entering credentials

### Project Not Detected
- **Check**: Project path is correct
- **Check**: Dockerfile exists in project root
- **Try**: Manually entering Dockerfile path in project creation

## Next Steps

- Read [USER_GUIDE.md](./USER_GUIDE.md) for detailed feature usage
- Check [TUTORIAL_DOCKER.md](./TUTORIAL_DOCKER.md) for Docker operations
- Explore [TUTORIAL_DEPLOYMENT.md](./TUTORIAL_DEPLOYMENT.md) for deployment guides

