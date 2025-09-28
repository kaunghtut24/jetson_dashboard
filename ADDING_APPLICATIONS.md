# Adding Applications to the Edge Device Dashboard

## Overview
The dashboard supports two types of applications:
1. **Service-based**: Applications managed by systemd, Docker, or scripts
2. **URL-based**: Web applications accessible via HTTP/HTTPS

## Method 1: Using the Configuration UI (Recommended)

### Step 1: Access the Dashboard
1. Open your browser and go to `http://localhost:5173`
2. Scroll down to the "Application Configuration" section

### Step 2: Add Your Application
Copy and paste this JSON configuration, replacing the existing content:

```json
[
  {
    "id": 1,
    "name": "Inference Server",
    "status": "stopped",
    "type": "service"
  },
  {
    "id": 2,
    "name": "Data Logger",
    "status": "running",
    "type": "service"
  },
  {
    "id": 3,
    "name": "Camera Streamer",
    "status": "stopped",
    "type": "service"
  },
  {
    "id": 4,
    "name": "System Monitor",
    "status": "running",
    "type": "service"
  },
  {
    "id": 5,
    "name": "My Web Application",
    "status": "unknown",
    "type": "url",
    "url": "http://localhost:8080",
    "healthEndpoint": "http://localhost:8080/health"
  },
  {
    "id": 6,
    "name": "Remote Application",
    "status": "unknown",
    "type": "url",
    "url": "http://100.91.216.64:8080",
    "healthEndpoint": "http://100.91.216.64:8080/api/health"
  }
]
```

### Step 3: Apply Configuration
Click the "Apply Configuration" button to save your changes.

## Configuration Properties

### Required Properties
- `id`: Unique number for the application
- `name`: Display name for the application
- `status`: Initial status ("running", "stopped", or "unknown")
- `type`: Application type ("service" or "url")

### URL-based Applications (Additional Properties)
- `url`: The main URL of your application
- `healthEndpoint`: (Optional) Specific health check endpoint

### Service-based Applications
- No additional properties required
- Control commands are simulated (can be replaced with real systemd/docker commands)

## Health Monitoring

### URL-based Applications
- The dashboard automatically pings your application every 10 seconds
- Health status is determined by HTTP response:
  - **Healthy**: HTTP 200-299 response
  - **Unhealthy**: HTTP 400+ response or connection issues
  - **Stopped**: Connection timeout or network error

### Custom Health Endpoints
If your application has a dedicated health endpoint (recommended):
```json
{
  "id": 5,
  "name": "My API",
  "status": "unknown",
  "type": "url",
  "url": "http://localhost:8080",
  "healthEndpoint": "http://localhost:8080/api/health"
}
```

## Examples for Different Scenarios

### Local Development Server
```json
{
  "id": 10,
  "name": "Development Server",
  "status": "unknown",
  "type": "url",
  "url": "http://localhost:8080"
}
```

### Remote Application with Health Check
```json
{
  "id": 11,
  "name": "Production API",
  "status": "unknown",
  "type": "url",
  "url": "http://100.91.216.64:8080",
  "healthEndpoint": "http://100.91.216.64:8080/health"
}
```

### Docker Container (Service-based)
```json
{
  "id": 12,
  "name": "Docker App",
  "status": "stopped",
  "type": "service",
  "dockerContainer": "my-app-container"
}
```

## Features Available

### For URL-based Applications:
- ✅ Real-time health monitoring
- ✅ Response time tracking
- ✅ HTTP status code monitoring
- ✅ Automatic status detection
- ✅ Clickable links to access the application
- ❌ Start/Stop control (not applicable for external URLs)

### For Service-based Applications:
- ✅ Start/Stop control (simulated, can be made real)
- ✅ Restart functionality
- ✅ Auto-restart configuration
- ✅ Uptime tracking
- ✅ Health status monitoring

## Troubleshooting

### Application Shows as "Stopped" or "Unhealthy"
1. **Check if the application is actually running**
   - Try accessing the URL directly in your browser
   - Verify the port and IP address are correct

2. **Network connectivity issues**
   - Ensure the dashboard server can reach the application
   - Check firewall settings
   - Verify the application accepts connections from the dashboard server

3. **Health endpoint issues**
   - Make sure the health endpoint returns HTTP 200
   - Remove the `healthEndpoint` property to use the main URL instead

### CORS Issues
If your application blocks requests from the dashboard:
1. Configure your application to allow requests from the dashboard domain
2. Or remove the `healthEndpoint` and rely on basic connectivity checks

## Next Steps

After adding your application:
1. Monitor its health status in the "Application Health" section
2. Set up auto-restart if needed (for service-based apps)
3. Use the scheduling feature to plan maintenance
4. Monitor system resources to ensure optimal performance
