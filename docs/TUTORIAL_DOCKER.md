# Docker Operations Tutorial

Complete guide to using Docker features in DeployoFlow.

## Table of Contents

1. [Building Docker Images](#building-docker-images)
2. [Managing Containers](#managing-containers)
3. [Viewing Container Logs](#viewing-container-logs)
4. [Real-Time Streaming](#real-time-streaming)
5. [Common Docker Workflows](#common-docker-workflows)

---

## Building Docker Images

### Understanding the Build Process

When you build a Docker image in DeployoFlow:
1. **Command Executed**: `docker build -t <tag> <context_path>`
2. **Real-Time Output**: Each build step streams to UI
3. **Error Detection**: Errors highlighted in red
4. **Completion**: Success or error notification

### Step-by-Step: Building Your First Image

#### Prerequisites
- Docker Desktop running (check top bar)
- Project with Dockerfile
- Project added to DeployoFlow

#### Build Steps

1. **Navigate to Build Panel**
   - Located in "Build Image" card on dashboard

2. **Enter Image Tag**
   ```
   Format: name:tag
   Examples:
   - myapp:latest
   - webapp:v1.0.0
   - api:production
   ```

3. **Set Context Path**
   ```
   Options:
   - . (current directory)
   - ./project-folder
   - C:\Projects\myapp (Windows)
   - /Users/name/projects/myapp (macOS)
   ```

4. **Specify Dockerfile** (Optional)
   ```
   Leave empty for: Dockerfile
   Or specify:
   - docker/Dockerfile
   - Dockerfile.prod
   - custom/path/Dockerfile
   ```

5. **Click "Build Image"**
   - Watch real-time output
   - See each layer being built
   - Monitor for errors

### Understanding Build Output

#### Build Steps
```
Step 1/5 : FROM node:18-alpine
Step 2/5 : WORKDIR /app
Step 3/5 : COPY package*.json ./
Step 4/5 : RUN npm install
Step 5/5 : COPY . .
```

#### Color Coding
- **White (stdout)**: Normal build output
- **Cyan (info)**: Informational messages
- **Yellow (stderr)**: Warnings
- **Red (error)**: Errors or failures

#### Common Build Messages

**Success Indicators:**
- `Successfully built <image-id>`
- `Successfully tagged <tag>`

**Error Indicators:**
- `ERROR: ...`
- `failed to solve: ...`
- `executor failed running: ...`

### Advanced Build Scenarios

#### Multi-Stage Builds
DeployoFlow supports multi-stage Dockerfiles:
```dockerfile
FROM node:18 AS builder
WORKDIR /app
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
```

Build output shows all stages.

#### Build Arguments
Currently, build arguments are passed via Dockerfile. Future update will add UI for build args.

#### Build Cache
Docker automatically caches layers. You'll see:
```
Step 3/5 : RUN npm install
 ---> Using cache
 ---> abc123def456
```

### Troubleshooting Builds

#### Build Fails: "Cannot find Dockerfile"
- **Check**: Context path is correct
- **Check**: Dockerfile exists in context directory
- **Solution**: Specify Dockerfile path explicitly

#### Build Fails: "Permission denied"
- **Check**: Docker has access to context directory
- **Solution**: Run Docker Desktop as administrator (Windows) or check file permissions

#### Build Slow
- **Check**: Large context directory
- **Solution**: Use `.dockerignore` to exclude unnecessary files
- **Tip**: Build context should be minimal

#### Build Succeeds but Image Not Found
- **Check**: Image tag format is correct
- **Verify**: Run `docker images` in terminal to confirm
- **Note**: Images are stored in local Docker daemon

---

## Managing Containers

### Running Containers

Currently, containers are managed via the Containers card. To run a container:

1. **Build Image First** (if not already built)
2. **Use Docker CLI** (for now):
   ```bash
   docker run -d -p 3000:80 --name myapp myapp:latest
   ```
3. **View in DeployoFlow**: Container appears in Containers list

**Future Update**: UI for running containers coming soon.

### Container List

The Containers card shows:
- **All Containers**: Running and stopped
- **Auto-Refresh**: Updates every 5 seconds
- **Status Indicators**: Visual status at a glance

### Container Information

Each container displays:
- **Name**: Container name or ID (truncated)
- **Image**: Source Docker image
- **Status**: Current state and uptime
- **Created**: Creation timestamp

### Stopping Containers

1. **Find Container**: Locate in Containers list
2. **Check Status**: Must be running (green dot)
3. **Click "Stop"**: Graceful stop (SIGTERM)
4. **Wait**: Container stops within 10 seconds
5. **Verify**: Status changes to "Stopped"

**Force Stop** (if needed):
- Currently uses graceful stop
- Future: Force stop option

### Removing Containers

1. **Find Container**: In Containers list
2. **Click "Remove"**: Red remove button
3. **Confirm**: Dialog asks for confirmation
4. **Wait**: Container removed
5. **Verify**: Container disappears from list

**Note**: Can remove stopped or running containers.

---

## Viewing Container Logs

### Opening Log Viewer

1. **Find Container**: In Containers list
2. **Click "Logs"**: Blue "Logs" button
3. **Modal Opens**: Full-screen log viewer

### Log Viewer Features

#### Real-Time Streaming
- **Follow Mode**: Automatically follows new log lines (like `docker logs -f`)
- **Live Updates**: New logs appear as they're generated
- **No Refresh Needed**: Updates automatically

#### Color Coding
- **🔴 Red (error)**: Error messages, fatal errors, panics
- **🟡 Yellow (warning)**: Warning messages, stderr
- **🔵 Cyan (info)**: Informational messages
- **⚪ White (stdout)**: Standard output

#### Auto-Scroll
- **Enabled by Default**: Automatically scrolls to latest logs
- **Toggle**: Uncheck "Auto-scroll" to manually scroll
- **Smart Behavior**: Re-enables when you scroll to bottom

#### Log Controls
- **Clear**: Remove all logs from viewer (doesn't affect container)
- **Streaming Indicator**: Shows if logs are actively streaming
- **Line Count**: Displays number of log lines

### Log Streaming Behavior

#### When Container is Running
- Logs stream continuously
- New lines appear in real-time
- Stream continues until container stops or you close viewer

#### When Container Stops
- Stream ends automatically
- Message: "Log stream ended (container may have stopped)"
- Previous logs remain visible

#### Starting Logs for Stopped Container
- Shows last 100 lines (configurable)
- Streams any new logs if container starts
- Useful for debugging stopped containers

### Log Examples

#### Node.js Application
```
[INFO] Server starting on port 3000
[INFO] Database connected
[ERROR] Failed to connect to Redis
[WARN] Rate limit exceeded
```

#### Python Application
```
INFO:     Started server process [12345]
INFO:     Waiting for application startup.
ERROR:    Database connection failed
INFO:     Application startup complete.
```

### Best Practices

1. **Monitor During Development**: Keep log viewer open while developing
2. **Filter by Type**: Use color coding to quickly spot errors
3. **Auto-Scroll**: Keep enabled for real-time monitoring
4. **Clear When Needed**: Clear logs to focus on recent output

---

## Real-Time Streaming

### How It Works

DeployoFlow uses Tauri events for real-time updates:

1. **Backend**: Rust code streams output line-by-line
2. **Event Emission**: Each line sent as `container://log` event
3. **Frontend**: React listens and updates UI immediately
4. **No Polling**: True real-time, not periodic checks

### Build Streaming

- **Event**: `build://output`
- **Frequency**: Each line of Docker build output
- **Types**: stdout, stderr, error, info
- **Completion**: `build://complete` or `build://error`

### Push Streaming

- **Event**: `registry://progress`
- **Frequency**: Each progress update from Docker
- **Progress**: Percentage extracted from Docker output
- **Stages**: authenticating, pushing, complete, error

### Log Streaming

- **Event**: `container://log`
- **Frequency**: Each log line from container
- **Types**: stdout, stderr, error, warning, info
- **Continuous**: Streams until container stops

---

## Common Docker Workflows

### Workflow 1: Build and Test Locally

1. **Build Image**
   ```
   Tag: myapp:dev
   Context: .
   ```

2. **Run Container** (via Docker CLI for now)
   ```bash
   docker run -p 3000:3000 myapp:dev
   ```

3. **View Logs**
   - Click "Logs" in DeployoFlow
   - Monitor application output

4. **Stop Container**
   - Click "Stop" when done testing

### Workflow 2: Build, Push, Deploy

1. **Build Image**
   ```
   Tag: myapp:v1.0.0
   Context: .
   ```

2. **Push to Registry**
   - Select registry (Docker Hub, GHCR)
   - Push `myapp:v1.0.0`

3. **Deploy to Cloud**
   - Use pushed image: `username/myapp:v1.0.0`
   - Configure environment variables
   - Deploy!

### Workflow 3: Development Loop

1. **Make Code Changes**
2. **Rebuild Image**: `myapp:dev`
3. **Stop Old Container**: If running
4. **Run New Container**: With updated image
5. **Monitor Logs**: Watch for errors
6. **Repeat**: Iterate quickly

### Workflow 4: Production Release

1. **Build Production Image**
   ```
   Tag: myapp:v1.0.0
   Context: .
   Dockerfile: Dockerfile.prod (if different)
   ```

2. **Test Locally**
   - Run container
   - Verify functionality
   - Check logs

3. **Push to Registry**
   - Push `myapp:v1.0.0` to production registry

4. **Deploy to Production**
   - Use production image
   - Set production environment variables
   - Deploy to production platform

5. **Monitor**
   - Check deployment status
   - View logs in cloud platform
   - Verify service is live

---

## Docker Tips & Tricks

### Optimizing Builds

1. **Use .dockerignore**
   ```
   node_modules
   .git
   .env
   dist
   *.log
   ```

2. **Layer Caching**
   - Order Dockerfile commands from least to most changing
   - Copy package files before source code
   - Use multi-stage builds

3. **Build Context**
   - Keep context minimal
   - Use specific paths when possible

### Debugging Builds

1. **Read Build Output**: Errors are highlighted in red
2. **Check Dockerfile**: Verify syntax
3. **Test Locally**: Build in terminal to compare
4. **Check Context**: Ensure all files are accessible

### Container Management

1. **Naming**: Use descriptive names for containers
2. **Cleanup**: Regularly remove stopped containers
3. **Monitoring**: Keep log viewer open during development
4. **Resource Usage**: Monitor container resource usage in Docker Desktop

---

## Next Steps

- Learn about [Registry Operations](./TUTORIAL_REGISTRY.md)
- Explore [Cloud Deployment](./TUTORIAL_DEPLOYMENT.md)
- Check [USER_GUIDE.md](./USER_GUIDE.md) for general usage

