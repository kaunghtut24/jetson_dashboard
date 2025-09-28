# GPU Monitoring for Edge Device Dashboard

## Overview
The dashboard now includes comprehensive GPU monitoring capabilities specifically designed for **Jetson Orin Nano Developer Kit** and **NVIDIA GPUs**. This includes real-time GPU utilization, thermal monitoring, memory usage, and power consumption tracking.

## 🎮 **GPU Monitoring Features**

### **1. Real-time GPU Metrics**
- **GPU Utilization**: Real-time usage percentage
- **GPU Temperature**: Thermal monitoring with color-coded alerts
- **GPU Memory**: VRAM usage and availability (for discrete GPUs)
- **Power Consumption**: Power draw monitoring (where available)
- **Clock Speeds**: Graphics and memory clock frequencies

### **2. Jetson-Specific Monitoring**
- **Tegra GPU Support**: Native support for Jetson Orin Nano GPU
- **Thermal Zone Monitoring**: Multiple thermal sensors across the SoC
- **Shared Memory Handling**: Proper handling of unified memory architecture
- **Power Efficiency Tracking**: Optimized for edge computing scenarios

### **3. NVIDIA GPU Support**
- **nvidia-smi Integration**: Full support for desktop/server NVIDIA GPUs
- **Multi-GPU Detection**: Automatic detection of multiple GPUs
- **Driver Information**: GPU driver version and compatibility
- **Advanced Metrics**: Fan speed, clock speeds, power limits

## 🌡️ **Thermal Monitoring**

### **Comprehensive Temperature Tracking**
The dashboard monitors multiple thermal zones:
- **GPU Temperature**: Direct GPU die temperature
- **CPU Temperature**: Processor thermal monitoring
- **Thermal Zones**: All available system thermal sensors
- **Tegra Zones**: Jetson-specific thermal monitoring points

### **Temperature Alerts**
- 🟢 **Normal**: < 65°C
- 🟡 **Warm**: 65-80°C  
- 🔴 **Hot**: > 80°C

## 🔧 **Technical Implementation**

### **GPU Detection Methods**

#### **Method 1: nvidia-smi (Preferred)**
```bash
nvidia-smi --query-gpu=name,driver_version,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,clocks.gr --format=csv,noheader,nounits
```

#### **Method 2: Jetson-Specific Files**
```bash
# GPU Load
cat /sys/devices/gpu.0/load

# GPU Clock Rate
cat /sys/kernel/debug/bpmp/debug/clk/gpcclk/rate

# Thermal Zones
find /sys/class/thermal -name "type" -exec cat {} \;
```

#### **Method 3: Thermal Zone Detection**
```bash
# Find all thermal zones
cat /sys/class/thermal/thermal_zone*/type

# Read temperatures
cat /sys/class/thermal/thermal_zone*/temp
```

### **API Endpoints**

#### **GET /api/system/metrics**
Returns comprehensive system metrics including GPU:
```json
{
  "gpu": {
    "usage": 45,
    "temperature": 62,
    "memory": {
      "used": 2.1,
      "total": 8.0,
      "percentage": 26
    },
    "power": 85.5,
    "clock": 1200,
    "available": true,
    "name": "NVIDIA GeForce RTX 3080",
    "driver": "525.60.11",
    "isJetson": false
  }
}
```

#### **GET /api/system/gpu**
Detailed GPU-specific information:
```json
{
  "name": "Jetson GPU",
  "driver": "Jetson Driver",
  "temperature": 58,
  "usage": 32,
  "memory": { "used": 0, "total": 0, "percentage": 0 },
  "power": 0,
  "clock": 0,
  "available": true,
  "isJetson": true,
  "clocks": {
    "graphics": 1200,
    "memory": 1500
  },
  "fanSpeed": 0
}
```

#### **GET /api/system/thermal**
Comprehensive thermal monitoring:
```json
{
  "thermal": {
    "gpu": { "temperature": 58, "zone": "1" },
    "cpu": { "temperature": 52, "zone": "0" },
    "tegra-gpu": { "temperature": 60, "zone": "2" },
    "tegra-cpu": { "temperature": 54, "zone": "3" }
  },
  "timestamp": 1640995200000,
  "isJetson": true
}
```

## 🚀 **Dashboard Features**

### **GPU Monitor Section**
- Real-time GPU utilization graph
- Temperature monitoring with alerts
- Memory usage visualization
- Power consumption tracking
- GPU information display

### **Thermal Monitor Section**
- Multi-zone temperature display
- Color-coded thermal alerts
- Jetson-specific thermal zones
- Historical temperature trends

### **WebSocket Updates**
- Real-time GPU metrics every 2 seconds
- Live thermal monitoring
- Automatic GPU detection
- Connection status indicators

## 🔧 **Setup Instructions**

### **For Jetson Orin Nano**
1. **Enable GPU Monitoring**:
   ```bash
   # Check if GPU files are accessible
   ls -la /sys/devices/gpu.0/
   ls -la /sys/class/thermal/thermal_zone*/
   ```

2. **Install nvidia-smi** (Optional but recommended):
   ```bash
   sudo apt update
   sudo apt install nvidia-utils-535  # or latest version
   ```

3. **Verify GPU Detection**:
   ```bash
   nvidia-smi  # Should show Jetson GPU info
   ```

### **For Desktop/Server NVIDIA GPUs**
1. **Install NVIDIA Drivers**:
   ```bash
   # Ubuntu/Debian
   sudo apt install nvidia-driver-535
   
   # Or download from NVIDIA website
   ```

2. **Verify nvidia-smi**:
   ```bash
   nvidia-smi
   ```

3. **Check GPU Detection**:
   ```bash
   curl http://localhost:3000/api/system/gpu
   ```

## 📊 **Monitoring Best Practices**

### **Temperature Management**
- **Normal Operation**: Keep GPU < 65°C for optimal performance
- **Thermal Throttling**: Expect performance reduction > 80°C
- **Critical Temperature**: > 90°C may cause shutdowns

### **Performance Optimization**
- Monitor GPU utilization for workload optimization
- Track memory usage to prevent OOM errors
- Use power monitoring for energy efficiency
- Monitor clock speeds for performance tuning

### **Jetson-Specific Tips**
- Use thermal monitoring to prevent overheating
- Monitor power consumption for battery applications
- Track GPU utilization for AI workload optimization
- Use fan control based on thermal data

## 🔍 **Troubleshooting**

### **GPU Not Detected**
1. **Check nvidia-smi availability**:
   ```bash
   which nvidia-smi
   nvidia-smi
   ```

2. **Verify GPU files on Jetson**:
   ```bash
   ls /sys/devices/gpu.0/
   cat /sys/devices/gpu.0/load
   ```

3. **Check thermal zones**:
   ```bash
   ls /sys/class/thermal/thermal_zone*/
   cat /sys/class/thermal/thermal_zone*/type
   ```

### **Thermal Monitoring Issues**
1. **Permission errors**: Run with appropriate permissions
2. **Missing thermal zones**: Some systems may not expose all zones
3. **Incorrect readings**: Verify thermal zone mappings

### **Performance Issues**
1. **High GPU temperature**: Check cooling and thermal paste
2. **Low GPU utilization**: Optimize workload distribution
3. **Memory issues**: Monitor VRAM usage and optimize models

## 🎯 **Next Steps**

The GPU monitoring system is now fully integrated and provides:
- ✅ Real-time GPU utilization tracking
- ✅ Comprehensive thermal monitoring
- ✅ Jetson Orin Nano specific optimizations
- ✅ NVIDIA GPU support with nvidia-smi
- ✅ Multi-zone thermal monitoring
- ✅ WebSocket live updates
- ✅ Power and clock monitoring
- ✅ Visual alerts and color coding

Your edge device dashboard now has professional-grade GPU monitoring capabilities suitable for AI workloads, computer vision applications, and high-performance computing tasks on both Jetson and desktop platforms!
