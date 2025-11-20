# Troubleshooting Guide

Common issues and solutions for DeployoFlow.

## Table of Contents

1. [Installation Issues](#installation-issues)
2. [Docker Issues](#docker-issues)
3. [Build Issues](#build-issues)
4. [Registry Issues](#registry-issues)
5. [Deployment Issues](#deployment-issues)
6. [UI Issues](#ui-issues)
7. [Performance Issues](#performance-issues)

---

## Installation Issues

### Rust Not Found

**Symptoms**:
- Error: "rustc not found"
- Error: "cargo not found"

**Solutions**:
1. **Install Rust**: Go to [rustup.rs](https://rustup.rs/) and install
2. **Verify Installation**: Run `rustc --version` and `cargo --version`
3. **Restart Terminal**: Close and reopen terminal/IDE
4. **Check PATH**: Ensure Rust is in your PATH

### Visual Studio Build Tools Not Found (Windows)

**Symptoms**:
- Error: "link.exe not found"
- Error: "MSVC linker not found"

**Solutions**:
1. **Install Build Tools**:
   - Download from [Microsoft](https://visualstudio.microsoft.com/downloads/)
   - Install "Desktop development with C++" workload
   - Include Windows 10 SDK
2. **Restart**: Restart computer after installation
3. **Check PATH**: Build tools should be in PATH automatically

### Node.js Not Found

**Symptoms**:
- Error: "node not found"
- Error: "npm not found"

**Solutions**:
1. **Install Node.js**: Download from [nodejs.org](https://nodejs.org/)
   - Use LTS version (18+)
2. **Verify**: Run `node --version` and `npm --version`
3. **Restart**: Close and reopen terminal

### Build Fails: "Cannot find module"

**Symptoms**:
- Error: "Cannot find module '...'"
- Error: "Module not found"

**Solutions**:
1. **Install Dependencies**: Run `npm install`
2. **Clear Cache**: Run `npm cache clean --force`
3. **Delete node_modules**: Delete `node_modules` and `package-lock.json`, then `npm install`
4. **Check Node Version**: Ensure Node.js 18+

---

## Docker Issues

### Docker Not Detected

**Symptoms**:
- Red warning in top bar
- "Docker not installed" message

**Solutions**:
1. **Install Docker Desktop**:
   - Windows: [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
   - macOS: [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
2. **Start Docker Desktop**: Open Docker Desktop application
3. **Wait**: Wait for Docker to fully start (whale icon in system tray)
4. **Restart DeployoFlow**: Close and reopen app
5. **Verify**: Check Docker status in top bar

### Docker Not Running

**Symptoms**:
- Yellow warning in top bar
- "Docker daemon not running" message

**Solutions**:
1. **Start Docker Desktop**: Open Docker Desktop
2. **Wait**: Wait for Docker to start (may take 30-60 seconds)
3. **Check System Tray**: Look for Docker whale icon
4. **Restart Docker**: Right-click Docker icon → Restart
5. **Check Logs**: View Docker Desktop logs if issues persist

### Docker Command Fails

**Symptoms**:
- Error: "docker command not found"
- Error: "docker: command not recognized"

**Solutions**:
1. **Check PATH**: Ensure Docker is in system PATH
2. **Restart**: Restart terminal/IDE after Docker installation
3. **Verify**: Run `docker --version` in terminal
4. **Reinstall**: Reinstall Docker Desktop if needed

### Docker Permission Denied (Linux)

**Symptoms**:
- Error: "permission denied"
- Error: "cannot connect to Docker daemon"

**Solutions**:
1. **Add User to Docker Group**:
   ```bash
   sudo usermod -aG docker $USER
   ```
2. **Logout/Login**: Log out and log back in
3. **Verify**: Run `docker ps` without sudo

**Note**: Linux support is deferred post-MVP, but this helps if testing.

---

## Build Issues

### Build Fails: "Cannot find Dockerfile"

**Symptoms**:
- Error: "Cannot find Dockerfile"
- Error: "Dockerfile not found"

**Solutions**:
1. **Check Context Path**: Verify context path is correct
2. **Check Dockerfile**: Ensure Dockerfile exists in context directory
3. **Specify Dockerfile**: Enter Dockerfile path explicitly (e.g., `docker/Dockerfile`)
4. **Verify Path**: Check that path exists and is accessible

### Build Fails: "Permission Denied"

**Symptoms**:
- Error: "permission denied"
- Error: "access denied"

**Solutions**:
1. **Check Permissions**: Ensure Docker has access to context directory
2. **Run as Admin** (Windows): Run Docker Desktop as administrator
3. **Check File Permissions**: Verify files are readable
4. **Move Project**: Try moving project to different location

### Build Slow

**Symptoms**:
- Build takes very long
- No progress for extended time

**Solutions**:
1. **Check Context Size**: Large context directories slow builds
2. **Use .dockerignore**: Exclude unnecessary files
3. **Check Network**: Slow network affects layer downloads
4. **Check Docker Resources**: Increase Docker Desktop resources (Settings → Resources)
5. **Clear Cache**: Try `docker builder prune` to clear build cache

### Build Output Not Showing

**Symptoms**:
- No build output in UI
- Build seems stuck

**Solutions**:
1. **Wait**: Build may take time to start
2. **Check Docker**: Ensure Docker is running
3. **Check Logs**: Look for errors in Activity Drawer
4. **Restart**: Close and reopen DeployoFlow
5. **Try Terminal**: Build in terminal to compare

### Build Succeeds but Image Not Found

**Symptoms**:
- Build completes but image doesn't appear
- Error when trying to use image

**Solutions**:
1. **Check Tag**: Verify image tag format is correct
2. **List Images**: Run `docker images` in terminal
3. **Check Docker**: Ensure Docker is running properly
4. **Rebuild**: Try rebuilding with different tag

---

## Registry Issues

### Push Fails: "Authentication Failed"

**Symptoms**:
- Error: "authentication failed"
- Error: "unauthorized"

**Solutions**:
1. **Check Credentials**: Verify username/password are correct
2. **Re-enter Credentials**: Delete and re-add in credentials modal
3. **Test Login**: Try `docker login` in terminal
4. **Check Token** (GHCR): Verify token has `write:packages` scope
5. **Check Expiration**: Tokens may have expired

### Push Fails: "Image Not Found"

**Symptoms**:
- Error: "image not found"
- Error: "tag does not exist"

**Solutions**:
1. **Build First**: Ensure image is built locally
2. **Check Tag**: Verify image tag matches
3. **List Images**: Run `docker images` to see available images
4. **Rebuild**: Rebuild image if needed

### Push Slow or Stuck

**Symptoms**:
- Progress bar doesn't move
- Push seems frozen

**Solutions**:
1. **Be Patient**: Large images take time
2. **Check Network**: Verify internet connection
3. **Check Registry**: Registry may be slow or down
4. **Retry**: Cancel and try again
5. **Check Docker**: Ensure Docker is running properly

### Progress Not Showing

**Symptoms**:
- No progress bar
- No progress messages

**Solutions**:
1. **Wait**: Progress may take moment to start
2. **Check Docker**: Ensure Docker is running
3. **Restart**: Close and reopen DeployoFlow
4. **Check Logs**: Look for errors in Activity Drawer

### Credentials Not Saving

**Symptoms**:
- Credentials don't persist
- Need to re-enter credentials

**Solutions**:
1. **Check Keychain**: Verify OS keychain is accessible
2. **Check Permissions**: Ensure app has keychain access
3. **Windows**: Check Windows Credential Manager
4. **macOS**: Check Keychain Access app
5. **Re-enter**: Try re-entering credentials

---

## Deployment Issues

### Deployment Fails: "Image Not Found"

**Symptoms**:
- Error: "image not found"
- Error: "failed to pull image"

**Solutions**:
1. **Push to Registry**: Image must be in accessible registry
2. **Check Image Path**: Verify image path is correct
3. **Verify Access**: Ensure platform can access registry
4. **Test Pull**: Try pulling image manually
5. **Check Registry**: Ensure registry is accessible

### Deployment Fails: "Authentication Failed"

**Symptoms**:
- Error: "authentication required"
- Error: "unauthorized"

**Solutions**:
1. **Check API Token**: Verify API token is correct
2. **Re-enter Credentials**: Delete and re-add in credentials modal
3. **Check Permissions**: Ensure token has deployment permissions
4. **Test API**: Try API call manually
5. **Check Expiration**: Token may have expired

### Deployment Fails: "Service Name Already Exists"

**Symptoms**:
- Error: "service name already exists"
- Error: "name conflict"

**Solutions**:
1. **Choose Different Name**: Use unique service name
2. **Check Platform**: Verify name isn't taken on platform
3. **Delete Old Service**: Remove old service if exists
4. **Use Namespace**: Some platforms support namespaces

### Deployment Stuck or Slow

**Symptoms**:
- Deployment takes very long
- Status doesn't change

**Solutions**:
1. **Be Patient**: Deployments can take 5-10 minutes
2. **Check Platform Status**: Verify platform isn't down
3. **Check Logs**: View logs in platform dashboard
4. **Retry**: Cancel and try again
5. **Check Network**: Ensure stable internet connection

### Environment Variables Not Working

**Symptoms**:
- App doesn't see environment variables
- Variables not set

**Solutions**:
1. **Check Format**: Verify key-value format is correct
2. **No Spaces**: Ensure no spaces around `=`
3. **Restart Service**: Some platforms require restart
4. **Check Logs**: Verify variables in platform logs
5. **Re-deploy**: Try redeploying with variables

### Service Not Accessible

**Symptoms**:
- Deployment succeeds but URL doesn't work
- 404 or connection error

**Solutions**:
1. **Wait**: Service may need time to start
2. **Check Health**: Verify service is healthy in dashboard
3. **Check Port**: Ensure app listens on correct port
4. **Check Logs**: View logs for errors
5. **Test Locally**: Verify app works locally first
6. **Check Platform**: Verify platform is operational

---

## UI Issues

### App Won't Start

**Symptoms**:
- App doesn't launch
- Blank screen
- Crash on startup

**Solutions**:
1. **Check Logs**: Look for error messages
2. **Restart**: Close and reopen app
3. **Reinstall**: Uninstall and reinstall
4. **Check Dependencies**: Ensure all prerequisites are installed
5. **Check Console**: Look for errors in developer console (if available)

### UI Not Updating

**Symptoms**:
- Changes don't appear
- Status doesn't update

**Solutions**:
1. **Refresh**: Try refreshing or restarting app
2. **Check Events**: Verify events are being received
3. **Check Console**: Look for JavaScript errors
4. **Clear Cache**: Clear app cache if possible
5. **Restart**: Close and reopen app

### Buttons Not Working

**Symptoms**:
- Buttons don't respond
- Clicks don't register

**Solutions**:
1. **Check Loading**: Ensure operation isn't in progress
2. **Check Errors**: Look for error messages
3. **Restart**: Close and reopen app
4. **Check Permissions**: Ensure app has necessary permissions
5. **Check Console**: Look for JavaScript errors

### Logs Not Streaming

**Symptoms**:
- Logs don't update
- Streaming indicator not showing

**Solutions**:
1. **Check Container**: Ensure container is running
2. **Check Docker**: Ensure Docker is running
3. **Restart Stream**: Close and reopen log viewer
4. **Check Events**: Verify events are being received
5. **Restart App**: Close and reopen DeployoFlow

---

## Performance Issues

### App Slow or Laggy

**Symptoms**:
- UI is slow to respond
- Operations take long

**Solutions**:
1. **Check Resources**: Ensure sufficient RAM/CPU
2. **Close Other Apps**: Free up system resources
3. **Check Docker**: Ensure Docker isn't using too many resources
4. **Clear Activity**: Clear activity history if large
5. **Restart**: Close and reopen app

### High Memory Usage

**Symptoms**:
- App uses lots of memory
- System becomes slow

**Solutions**:
1. **Clear Logs**: Clear build/push logs
2. **Clear Activity**: Clear activity history
3. **Close Log Viewers**: Close unused log viewers
4. **Restart**: Close and reopen app periodically
5. **Check Docker**: Docker may be using resources

### Network Issues

**Symptoms**:
- Slow registry pushes
- Slow deployments
- Timeouts

**Solutions**:
1. **Check Connection**: Verify internet connection
2. **Check Firewall**: Ensure firewall isn't blocking
3. **Check Proxy**: Configure proxy if needed
4. **Try Different Network**: Test on different network
5. **Check Platform**: Platform may be slow or down

---

## Getting Help

### Before Asking for Help

1. **Check This Guide**: Review relevant section
2. **Check Logs**: Look for error messages
3. **Check Activity**: Review Activity Drawer for clues
4. **Try Restarting**: Close and reopen app
5. **Check Prerequisites**: Ensure all prerequisites are installed

### Information to Provide

When reporting issues, include:
- **OS**: Windows/macOS version
- **Docker Version**: `docker --version`
- **Error Message**: Exact error text
- **Steps to Reproduce**: What you did before error
- **Screenshots**: If applicable
- **Logs**: Any error logs from Activity Drawer

### Additional Resources

- [USER_GUIDE.md](./USER_GUIDE.md) - Detailed usage guide
- [GETTING_STARTED.md](./GETTING_STARTED.md) - Installation guide
- [FEATURES.md](./FEATURES.md) - Complete feature list

---

## Common Solutions Summary

### Quick Fixes

1. **Restart Docker**: Often fixes Docker-related issues
2. **Restart App**: Fixes many UI and state issues
3. **Re-enter Credentials**: Fixes authentication issues
4. **Check Prerequisites**: Ensure all tools are installed
5. **Clear Cache**: Clear build cache or app cache

### When All Else Fails

1. **Reinstall Docker**: Reinstall Docker Desktop
2. **Reinstall App**: Uninstall and reinstall DeployoFlow
3. **Check System**: Ensure system meets requirements
4. **Check Logs**: Review all logs for clues
5. **Fresh Start**: Start with new project to isolate issue

---

## Platform-Specific Issues

### Render

- **Free Tier Limits**: 750 hours/month
- **Sleep**: Free services sleep after inactivity
- **Rate Limits**: API has rate limits

### Railway

- **Free Credit**: $5/month, may run out
- **Billing**: Check billing if deployments fail
- **Regions**: Some regions may have issues

### Fly.io

- **Free Tier**: 3 shared VMs
- **Regions**: Some regions may be slow
- **CLI Required**: Some operations require Fly CLI

---

For more help, check the other documentation files or review the codebase.

