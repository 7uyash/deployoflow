# Cloud Deployment Tutorial

Complete guide to deploying Docker containers to cloud platforms.

## Table of Contents

1. [Understanding Cloud Deployment](#understanding-cloud-deployment)
2. [Supported Platforms](#supported-platforms)
3. [Deployment Wizard Walkthrough](#deployment-wizard-walkthrough)
4. [Platform-Specific Guides](#platform-specific-guides)
5. [Environment Variables](#environment-variables)
6. [Monitoring Deployments](#monitoring-deployments)
7. [Troubleshooting](#troubleshooting)

---

## Understanding Cloud Deployment

### What is Cloud Deployment?

Cloud deployment means running your Docker container on a cloud platform's infrastructure. Instead of running containers on your local machine, they run on remote servers managed by the platform.

### Why Deploy to Cloud?

- **Accessibility**: Your app is accessible from anywhere
- **Scalability**: Platforms can scale your app automatically
- **Reliability**: Managed infrastructure with uptime guarantees
- **Global**: Deploy to regions worldwide

### Deployment Flow

```
1. Build Image Locally
   ↓
2. Push to Registry (optional but recommended)
   ↓
3. Configure Deployment (via wizard)
   ↓
4. Deploy to Platform
   ↓
5. Get Live URL
```

---

## Supported Platforms

### Render

- **URL**: [render.com](https://render.com)
- **Free Tier**: Yes (with limitations)
- **Regions**: Oregon, Frankfurt, Singapore, Mumbai
- **Best For**: Web services, APIs, static sites
- **Pricing**: Free tier + paid plans

### Railway

- **URL**: [railway.app](https://railway.app)
- **Free Tier**: Yes ($5 credit/month)
- **Regions**: US West, US East, EU West
- **Best For**: Full-stack apps, databases, microservices
- **Pricing**: Pay-as-you-go

### Fly.io

- **URL**: [fly.io](https://fly.io)
- **Free Tier**: Yes (3 shared VMs)
- **Regions**: IAD, SJC, LHR, CDG, NRT
- **Best For**: Global apps, edge computing
- **Pricing**: Free tier + usage-based

---

## Deployment Wizard Walkthrough

### Opening the Wizard

1. Go to **"Deploy Providers"** card
2. Click **"Deploy"** next to your platform (Render, Railway, or Fly.io)
3. **Wizard Opens**: Multi-step deployment configuration

### Step 1: Select Provider & Basic Config

#### Platform Selection
- **Pre-selected**: Based on which "Deploy" button you clicked
- **Can Change**: Dropdown to switch platforms
- **Note**: Changing platform resets configuration

#### Service Name
- **Required**: Unique name for your service
- **Format**: Lowercase, hyphens allowed (e.g., `my-web-app`)
- **Rules**:
  - No spaces
  - No special characters (except hyphens)
  - Must be unique on the platform
- **Examples**:
  - ✅ `my-app`
  - ✅ `web-api-v1`
  - ❌ `My App` (spaces)
  - ❌ `my_app` (underscores)

#### Docker Image
- **Required**: Full path to Docker image
- **Options**:
  - **Local Image**: `myapp:latest` (must be pushed to registry first)
  - **Docker Hub**: `username/myapp:latest`
  - **GHCR**: `ghcr.io/username/myapp:latest`
  - **ECR**: `{account}.dkr.ecr.{region}.amazonaws.com/myapp:latest`

**Important**: Image must be accessible from the cloud platform. Local-only images won't work.

#### Region (Optional)
- **Default**: Platform's default region
- **Select**: Choose closest to your users
- **Impact**: Affects latency and data residency

**Region Selection**:
- **Render**: Oregon (US), Frankfurt (EU), Singapore (Asia), Mumbai (India)
- **Railway**: US West, US East, EU West
- **Fly.io**: IAD (US East), SJC (US West), LHR (UK), CDG (France), NRT (Japan)

### Step 2: Environment Variables

#### Adding Variables

1. **Click "+ Add"**: Adds new variable row
2. **Enter Key**: Variable name (e.g., `DATABASE_URL`)
3. **Enter Value**: Variable value (e.g., `postgresql://...`)
4. **Remove**: Click "×" to remove variable

#### Common Environment Variables

**Database**:
```
DATABASE_URL=postgresql://user:pass@host:5432/dbname
REDIS_URL=redis://host:6379
```

**Application**:
```
NODE_ENV=production
PORT=3000
API_KEY=your-api-key
SECRET_KEY=your-secret-key
```

**Third-Party Services**:
```
STRIPE_SECRET_KEY=sk_live_...
SENDGRID_API_KEY=SG....
AWS_ACCESS_KEY_ID=...
```

#### Best Practices

1. **Never Commit Secrets**: Don't put secrets in code
2. **Use Environment Variables**: Configure via wizard
3. **Separate by Environment**: Different vars for dev/staging/prod
4. **Document Variables**: Keep list of required variables

### Step 3: Review & Deploy

#### Review Screen

Shows complete configuration:
- **Platform**: Selected platform
- **Service Name**: Your service name
- **Docker Image**: Full image path
- **Region**: Selected region (if any)
- **Environment Variables**: List of all variables

#### Verification Checklist

Before deploying:
- ✅ Service name is correct and unique
- ✅ Docker image exists and is accessible
- ✅ All required environment variables are set
- ✅ Region is appropriate for your users
- ✅ Credentials are configured for the platform

#### Deploying

1. **Click "Deploy"**: Starts deployment process
2. **Status Updates**: See deployment progress in wizard
3. **Wait**: Deployment takes 2-5 minutes typically
4. **Success**: Get deployment URL when complete

---

## Platform-Specific Guides

### Deploying to Render

#### Prerequisites

1. **Render Account**: Sign up at [render.com](https://render.com)
2. **API Token**: 
   - Go to Account Settings → API Keys
   - Create new API key
   - Copy token
3. **Configure Credentials**: Add Render API token in DeployoFlow

#### Deployment Steps

1. **Build Image**: Build your Docker image locally
2. **Push to Registry**: Push to Docker Hub or GHCR (recommended)
3. **Open Wizard**: Click "Deploy" next to Render
4. **Configure**:
   - Service name: `my-app`
   - Image: `username/myapp:latest` (from registry)
   - Region: Choose closest
   - Environment variables: Add required vars
5. **Deploy**: Click "Deploy" and wait

#### Render-Specific Notes

- **Auto-Deploy**: Render can auto-deploy on git push (not via DeployoFlow)
- **Free Tier**: Limited to 750 hours/month
- **Custom Domains**: Can add custom domain after deployment
- **Logs**: View logs in Render dashboard

#### Getting Your URL

After deployment:
- URL format: `https://my-app.onrender.com`
- Shown in deployment wizard
- Also in Render dashboard

### Deploying to Railway

#### Prerequisites

1. **Railway Account**: Sign up at [railway.app](https://railway.app)
2. **API Token**:
   - Go to Account Settings → API
   - Generate new token
   - Copy token
3. **Configure Credentials**: Add Railway API token

#### Deployment Steps

1. **Build Image**: Build locally
2. **Push to Registry**: Push to registry (optional, Railway can pull from Docker Hub)
3. **Open Wizard**: Click "Deploy" next to Railway
4. **Configure**:
   - Service name: `my-app`
   - Image: `username/myapp:latest`
   - Region: US West, US East, or EU West
   - Environment variables: Add vars
5. **Deploy**: Click "Deploy"

#### Railway-Specific Notes

- **Free Credit**: $5/month free credit
- **Pay-as-You-Go**: Charges based on usage
- **Database**: Can provision databases via Railway dashboard
- **Metrics**: View metrics in Railway dashboard

#### Getting Your URL

- URL format: `https://my-app.up.railway.app`
- Shown in deployment wizard
- Can add custom domain

### Deploying to Fly.io

#### Prerequisites

1. **Fly.io Account**: Sign up at [fly.io](https://fly.io)
2. **API Token**:
   - Install Fly CLI: `curl -L https://fly.io/install.sh | sh`
   - Run: `fly auth token`
   - Copy token
3. **Configure Credentials**: Add Fly.io API token

#### Deployment Steps

1. **Build Image**: Build locally
2. **Push to Registry**: Push to registry (Fly.io has its own registry)
3. **Open Wizard**: Click "Deploy" next to Fly.io
4. **Configure**:
   - Service name: `my-app`
   - Image: `username/myapp:latest` (or Fly.io registry)
   - Region: Choose from IAD, SJC, LHR, CDG, NRT
   - Environment variables: Add vars
5. **Deploy**: Click "Deploy"

#### Fly.io-Specific Notes

- **Global**: Can deploy to multiple regions
- **Edge Computing**: Runs close to users
- **Free Tier**: 3 shared VMs free
- **Scaling**: Easy horizontal scaling

#### Getting Your URL

- URL format: `https://my-app.fly.dev`
- Shown in deployment wizard
- Can add custom domain

---

## Environment Variables

### Why Environment Variables?

- **Configuration**: Different settings for different environments
- **Secrets**: Store sensitive data securely
- **Flexibility**: Change config without rebuilding image
- **Best Practice**: Industry standard for configuration

### Setting Environment Variables

#### In Deployment Wizard

1. **Step 2**: Environment Variables section
2. **Add Variable**: Click "+ Add"
3. **Enter Key-Value**: 
   - Key: `DATABASE_URL`
   - Value: `postgresql://...`
4. **Remove**: Click "×" to remove

#### Variable Naming

- **Convention**: UPPERCASE_WITH_UNDERSCORES
- **Examples**: 
  - `DATABASE_URL`
  - `API_KEY`
  - `NODE_ENV`
  - `REDIS_HOST`

### Common Variable Patterns

#### Database Connection
```
DATABASE_URL=postgresql://user:password@host:5432/dbname
```

#### API Keys
```
STRIPE_SECRET_KEY=sk_live_...
SENDGRID_API_KEY=SG....
```

#### Application Config
```
NODE_ENV=production
PORT=3000
LOG_LEVEL=info
```

#### Feature Flags
```
ENABLE_FEATURE_X=true
ENABLE_FEATURE_Y=false
```

### Security Best Practices

1. **Never Hardcode**: Don't put secrets in Dockerfile or code
2. **Use Variables**: Always use environment variables
3. **Rotate Regularly**: Update secrets periodically
4. **Least Privilege**: Only grant necessary permissions
5. **Separate Environments**: Different vars for dev/staging/prod

---

## Monitoring Deployments

### Deployment Status

#### In Wizard
- **Pending**: Deployment queued
- **Building**: Platform building container
- **Deploying**: Deploying to infrastructure
- **Live**: Service is running
- **Failed**: Deployment failed

#### Status Indicators
- 🟢 **Green**: Success/Live
- 🔵 **Blue**: In Progress
- 🔴 **Red**: Failed
- 🟡 **Yellow**: Warning

### Activity Drawer

1. **Open**: Click 🕘 Activity button
2. **Filter**: Select "Deploy" type
3. **View Events**: See all deployment operations
4. **Details**: Click event for more info

### Platform Dashboards

Each platform has its own dashboard:
- **Render**: [dashboard.render.com](https://dashboard.render.com)
- **Railway**: [railway.app/dashboard](https://railway.app/dashboard)
- **Fly.io**: [fly.io/dashboard](https://fly.io/dashboard)

**Use Dashboards For**:
- View logs
- Check metrics
- Manage services
- View billing

---

## Troubleshooting

### Deployment Fails: "Image Not Found"

**Symptoms**:
- Error: "image not found"
- Error: "failed to pull image"

**Solutions**:
1. **Push to Registry**: Make sure image is pushed to accessible registry
2. **Check Image Path**: Verify image path is correct
3. **Verify Access**: Ensure platform can access registry
4. **Test Pull**: Try pulling image manually

### Deployment Fails: "Authentication Failed"

**Symptoms**:
- Error: "authentication required"
- Error: "unauthorized"

**Solutions**:
1. **Check API Token**: Verify API token is correct
2. **Re-enter Credentials**: Delete and re-add in credentials modal
3. **Check Permissions**: Ensure token has deployment permissions
4. **Test API**: Try API call manually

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

### Environment Variables Not Working

**Symptoms**:
- App doesn't see environment variables
- Variables not set

**Solutions**:
1. **Check Format**: Verify key-value format is correct
2. **No Spaces**: Ensure no spaces around `=`
3. **Restart Service**: Some platforms require restart
4. **Check Logs**: Verify variables in platform logs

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

---

## Best Practices

### Pre-Deployment Checklist

- ✅ Image built and tested locally
- ✅ Image pushed to registry
- ✅ Credentials configured
- ✅ Environment variables set
- ✅ Service name is unique
- ✅ Region selected appropriately

### Deployment Strategy

1. **Test Locally**: Always test locally first
2. **Deploy to Staging**: Deploy to staging before production
3. **Monitor**: Watch deployment status and logs
4. **Verify**: Test deployed service after deployment
5. **Document**: Keep notes on deployment configuration

### Post-Deployment

1. **Verify URL**: Test deployed service
2. **Check Logs**: Review logs for errors
3. **Monitor Metrics**: Watch performance metrics
4. **Update Documentation**: Document deployment details
5. **Set Up Monitoring**: Configure alerts if available

---

## Next Steps

- Learn about [Docker Operations](./TUTORIAL_DOCKER.md)
- Explore [Registry Operations](./TUTORIAL_REGISTRY.md)
- Check [USER_GUIDE.md](./USER_GUIDE.md) for general usage

