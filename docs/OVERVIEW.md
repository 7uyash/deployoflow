# DeployoFlow - Overview

## What is DeployoFlow?

DeployoFlow is a **local-first deployment control center** that helps developers build, manage, and deploy Docker containers to cloud platforms—all from a single, beautiful desktop application. Think of it as your command center for the entire container lifecycle.

## Core Philosophy

### Local-First Architecture
- **Everything runs on your machine** - No cloud dependencies, no external servers
- **Your data stays local** - Projects, configurations, and credentials are stored on your computer
- **Works offline** - Build and manage containers without internet (except for deployments)

### Security First
- **OS Keychain Integration** - Credentials stored securely in Windows Credential Vault or macOS Keychain
- **Never logs secrets** - Passwords and API tokens are never exposed in logs or UI
- **HTTPS-only** - All API calls use secure connections

### Real-Time Feedback
- **Live streaming** - See build output, push progress, and container logs in real-time
- **Event-driven** - Instant updates via Tauri events
- **Activity tracking** - Complete history of all operations

## What Can DeployoFlow Do?

### 🐳 Docker Management
- **Detect Docker** - Automatically checks if Docker is installed and running
- **Build Images** - Build Docker images with real-time output streaming
- **Manage Containers** - Run, stop, remove containers with a click
- **View Logs** - Stream container logs in real-time with color-coded output

### 📦 Container Registry
- **Push to Registries** - Push images to Docker Hub, GitHub Container Registry (GHCR), AWS ECR
- **Real-time Progress** - See layer-by-layer upload progress with percentages
- **Credential Management** - Securely store registry credentials in OS keychain

### 🚀 Cloud Deployment
- **Multi-Platform Support** - Deploy to Render, Railway, and Fly.io
- **Deployment Wizard** - Step-by-step guided deployment process
- **Environment Variables** - Configure env vars directly in the wizard
- **Status Tracking** - Monitor deployment status in real-time

### 📁 Project Management
- **Auto-Detection** - Automatically detects Dockerfiles, .env files, and project types
- **Local Storage** - Projects saved locally and persist across sessions
- **Multi-Project** - Manage multiple projects from one interface

### 🔔 Notifications & Activity
- **Toast Notifications** - Beautiful, non-intrusive notifications for all actions
- **Activity History** - Complete log of all build, push, and deployment operations
- **Filterable Events** - Filter activity by type (build, push, deploy, container, system)

## Technology Stack

### Frontend
- **React 18** - Modern UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **Custom CSS** - Dark theme with VS Code-inspired design

### Backend
- **Tauri 2.0** - Lightweight desktop framework
- **Rust** - High-performance system programming
- **Tokio** - Async runtime for concurrent operations

### Key Features
- **Real-time Events** - Tauri event system for live updates
- **OS Integration** - Native keychain APIs for secure storage
- **Cross-Platform** - Windows (MSI) and macOS (DMG) support

## Who Is This For?

### Developers
- Who want a visual interface for Docker operations
- Who deploy to multiple cloud platforms
- Who want to streamline their deployment workflow
- Who value security and local-first architecture

### Use Cases
- **Local Development** - Build and test containers locally
- **CI/CD Alternative** - Deploy directly from your machine
- **Multi-Cloud** - Manage deployments across different platforms
- **Team Collaboration** - Share project configurations (without secrets)

## Key Differentiators

### vs. Docker Desktop
- ✅ **Deployment Integration** - Built-in cloud deployment (not just container management)
- ✅ **Project Management** - Organize and track multiple projects
- ✅ **Activity History** - Complete audit trail of all operations
- ✅ **Real-time Streaming** - Better log and progress visualization

### vs. Cloud CLIs
- ✅ **Visual Interface** - No need to remember commands
- ✅ **Multi-Platform** - One tool for multiple cloud providers
- ✅ **Local-First** - No dependency on cloud services for local operations
- ✅ **Secure Storage** - OS-native credential management

### vs. CI/CD Platforms
- ✅ **No Setup Required** - Works immediately after installation
- ✅ **Local Control** - Deploy when you want, not on every commit
- ✅ **Cost-Free** - No per-deployment charges
- ✅ **Privacy** - All operations happen on your machine

## Architecture Overview

```
┌─────────────────────────────────────────────────┐
│           DeployoFlow Desktop App               │
├─────────────────────────────────────────────────┤
│                                                 │
│  ┌──────────────┐      ┌──────────────┐        │
│  │   React UI   │◄────►│  Tauri IPC   │        │
│  │  (Frontend)  │      │   (Bridge)   │        │
│  └──────────────┘      └──────────────┘        │
│         │                       │                │
│         │                       ▼                │
│         │              ┌──────────────┐         │
│         │              │ Rust Backend │         │
│         │              │  (Commands)  │         │
│         │              └──────────────┘         │
│         │                       │                │
│         └───────────────────────┼───────────────┘
│                                 │
│         ┌───────────────────────┼───────────────┐
│         │                       │                │
│    ┌────▼────┐  ┌──────▼──────┐  ┌──────▼──────┐│
│    │ Docker  │  │   Registry  │  │   Cloud     ││
│    │  CLI    │  │    APIs     │  │   APIs      ││
│    └─────────┘  └─────────────┘  └─────────────┘│
│                                                 │
│    ┌─────────────────────────────────────────┐│
│    │      OS Keychain (Credentials)          ││
│    └─────────────────────────────────────────┘│
└─────────────────────────────────────────────────┘
```

## Data Flow

1. **User Action** → React component triggers action
2. **Tauri Command** → Frontend calls Rust backend via IPC
3. **Backend Execution** → Rust executes Docker/API operations
4. **Event Emission** → Backend emits events for real-time updates
5. **UI Update** → Frontend receives events and updates UI
6. **Storage** → Results saved to local storage or keychain

## Security Model

- **Credentials**: Stored in OS keychain (Windows Credential Vault / macOS Keychain)
- **Projects**: Stored in local JSON files (OS app data directory)
- **No Cloud Sync**: Everything stays on your machine
- **HTTPS Only**: All external API calls use TLS
- **No Logging**: Secrets never appear in logs or UI

## Next Steps

- Read [GETTING_STARTED.md](./GETTING_STARTED.md) for installation instructions
- Check [USER_GUIDE.md](./USER_GUIDE.md) for detailed usage instructions
- Explore [FEATURES.md](./FEATURES.md) for complete feature documentation

