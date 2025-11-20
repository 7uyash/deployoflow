# DeployoFlow Quick Start

**5-minute guide to get started with DeployoFlow**

## What is DeployoFlow?

DeployoFlow is a desktop app that helps you:
1. **Build** Docker images with real-time output
2. **Push** images to registries (Docker Hub, GHCR)
3. **Deploy** containers to cloud platforms (Render, Railway, Fly.io)
4. **Manage** everything from one beautiful interface

**All running locally on your machine - no cloud dependencies!**

## Installation

1. **Install Prerequisites**:
   - Docker Desktop: [docker.com](https://www.docker.com/products/docker-desktop)
   - Node.js 18+: [nodejs.org](https://nodejs.org/)
   - Rust: [rustup.rs](https://rustup.rs/)
   - Windows: Visual Studio Build Tools
   - macOS: Xcode Command Line Tools

2. **Build the App**:
   ```bash
   npm install
   npm run tauri:dev
   ```

## First 5 Minutes

### 1. Check Docker (30 seconds)
- Open DeployoFlow
- Look at top-left corner
- 🟢 Green = Ready, 🟡 Yellow = Start Docker Desktop

### 2. Add a Project (1 minute)
- Click "＋ Add Project" in sidebar
- Browse to your project folder
- Enter a name
- Click "Create Project"

### 3. Build an Image (2 minutes)
- Go to "Build Image" card
- Enter tag: `myapp:latest`
- Context: `.` (current directory)
- Click "Build Image"
- Watch real-time output!

### 4. Push to Registry (1 minute)
- Go to "Push to Registry" card
- Click "Configure Credentials" (first time only)
- Enter Docker Hub username/password
- Select "Docker Hub"
- Enter image: `myapp`, tag: `latest`
- Click "Push Image"

### 5. Deploy to Cloud (1 minute)
- Go to "Deploy Providers" card
- Click "Deploy" next to Render/Railway/Fly.io
- Enter service name: `my-app`
- Enter image: `username/myapp:latest`
- Add environment variables (if needed)
- Click "Deploy"
- Get your live URL!

## Common Tasks

### View Container Logs
1. Go to "Containers" card
2. Find your container
3. Click "Logs"
4. Watch real-time streaming logs!

### Check Activity
1. Click 🕘 Activity button (side rail)
2. See all operations
3. Filter by type (Build, Push, Deploy)

### Configure Credentials
1. Click "Configure Credentials" in any card
2. Select service (Docker Hub, GHCR, Render, etc.)
3. Enter credentials
4. Toggle "Store in keychain" (recommended)
5. Save

## Key Features

✅ **Real-Time Streaming** - See builds, pushes, and logs as they happen  
✅ **Secure Storage** - Credentials stored in OS keychain  
✅ **Multi-Platform** - Deploy to Render, Railway, Fly.io  
✅ **Activity History** - Complete log of all operations  
✅ **Beautiful UI** - Dark theme, VS Code-inspired design  

## Next Steps

- **Detailed Guide**: [USER_GUIDE.md](./USER_GUIDE.md)
- **Docker Tutorial**: [TUTORIAL_DOCKER.md](./TUTORIAL_DOCKER.md)
- **Registry Tutorial**: [TUTORIAL_REGISTRY.md](./TUTORIAL_REGISTRY.md)
- **Deployment Tutorial**: [TUTORIAL_DEPLOYMENT.md](./TUTORIAL_DEPLOYMENT.md)
- **Troubleshooting**: [TROUBLESHOOTING.md](./TROUBLESHOOTING.md)

## Need Help?

- Check [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues
- Review [USER_GUIDE.md](./USER_GUIDE.md) for detailed instructions
- See [FEATURES.md](./FEATURES.md) for complete feature list

---

**That's it! You're ready to deploy. 🚀**

