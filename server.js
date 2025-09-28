import express from 'express';
import path from 'path';
import { exec } from 'child_process';
import { WebSocketServer } from 'ws';
import si from 'systeminformation';
import { fileURLToPath } from 'url';
import fetch from 'node-fetch';
import fs from 'fs/promises';
import { existsSync, mkdirSync } from 'fs';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const DEFAULT_DATA_DIR = path.join(__dirname, 'data');
const TASKS_FILE = process.env.TASKS_FILE ? path.resolve(process.env.TASKS_FILE) : path.join(DEFAULT_DATA_DIR, 'tasks.json');
const DATA_DIR = path.dirname(TASKS_FILE);
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);
const METRICS_INTERVAL_MS = Number.parseInt(process.env.METRICS_INTERVAL_MS ?? '2000', 10);
const SCHEDULER_TOLERANCE_MS = Number.parseInt(process.env.SCHEDULER_TOLERANCE_MS ?? '1000', 10);
const COMMAND_TIMEOUT_MS = Number.parseInt(process.env.COMMAND_TIMEOUT_MS ?? '10000', 10);
const CONTROL_COMMAND_TEMPLATE = process.env.CONTROL_COMMAND_TEMPLATE ?? '';

if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
}

const app = express();

// --- IN-MEMORY DATABASE (SIMULATION) --- //
// This is our temporary "database". In a real application, this would be
// replaced with a persistent database (e.g., SQLite, PostgreSQL) or by
// querying the system's state directly.
let applications = [
    {
        id: 1,
        name: 'Inference Server',
        status: 'stopped',
        startTime: null,
        restartCount: 0,
        lastHealthCheck: null,
        healthStatus: 'unknown',
        autoRestart: false,
        type: 'service' // systemd service, docker, etc.
    },
    {
        id: 2,
        name: 'Data Logger',
        status: 'running',
        startTime: Date.now() - 3600000, // 1 hour ago
        restartCount: 2,
        lastHealthCheck: Date.now(),
        healthStatus: 'healthy',
        autoRestart: true,
        type: 'service'
    },
    {
        id: 3,
        name: 'Camera Streamer',
        status: 'stopped',
        startTime: null,
        restartCount: 0,
        lastHealthCheck: null,
        healthStatus: 'unknown',
        autoRestart: false,
        type: 'service'
    },
    {
        id: 4,
        name: 'System Monitor',
        status: 'running',
        startTime: Date.now() - 7200000, // 2 hours ago
        restartCount: 0,
        lastHealthCheck: Date.now(),
        healthStatus: 'healthy',
        autoRestart: true,
        type: 'service'
    },
    {
        id: 5,
        name: 'Web Application',
        status: 'unknown',
        startTime: null,
        restartCount: 0,
        lastHealthCheck: null,
        healthStatus: 'unknown',
        autoRestart: false,
        type: 'url',
        url: 'http://localhost:8080',
        healthEndpoint: 'http://localhost:8080/health' // optional health check endpoint
    }
];
const buildControlCommand = (app, action) => {
    if (CONTROL_COMMAND_TEMPLATE) {
        return CONTROL_COMMAND_TEMPLATE
            .replace('{id}', String(app.id))
            .replace('{name}', app.name)
            .replace('{action}', action);
    }

    return `echo "Simulating: ${action} ${app.name}"`;
};

const updateApplicationLifecycle = (app, action) => {
    if (action === 'start') {
        app.status = 'running';
        app.startTime = Date.now();
        app.healthStatus = 'healthy';
        app.lastHealthCheck = Date.now();
    } else {
        app.status = 'stopped';
        app.startTime = null;
        app.healthStatus = 'stopped';
        app.lastHealthCheck = Date.now();
    }
};

const performApplicationAction = (app, action) => {
    return new Promise((resolve, reject) => {
        if (action !== 'start' && action !== 'stop') {
            reject(new Error('Invalid action specified'));
            return;
        }

        const command = buildControlCommand(app, action);
        console.log(`CONTROL: Executing '${action}' for application '${app.name}'`);

        exec(command, { timeout: COMMAND_TIMEOUT_MS }, (error, stdout, stderr) => {
            if (error) {
                console.error(`Execution error for command "${command}": ${error.message}`);
                reject(new Error(stderr || error.message));
                return;
            }

            if (stderr) {
                console.warn(`Command stderr for "${command}": ${stderr}`);
            }

            console.log(`Command output for "${command}": ${stdout}`);
            updateApplicationLifecycle(app, action);
            resolve(app);
        });
    });
};

let scheduledTasks = [];
let nextTaskId = 1;
const taskTimers = new Map();

const sortTasksInPlace = () => {
    scheduledTasks.sort((a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime());
};

const persistTasks = async () => {
    try {
        await fs.writeFile(TASKS_FILE, JSON.stringify(scheduledTasks, null, 2));
    } catch (error) {
        console.error('Failed to persist scheduled tasks:', error);
    }
};

const loadTasksFromDisk = async () => {
    try {
        const data = await fs.readFile(TASKS_FILE, 'utf-8');
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed.map(task => ({
            ...task,
            status: task.status ?? 'pending',
            createdAt: task.createdAt ?? new Date().toISOString(),
            updatedAt: task.updatedAt ?? new Date().toISOString(),
        }));
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        console.error('Failed to load scheduled tasks:', error);
        return [];
    }
};

const updateTaskById = (taskId, updater) => {
    const index = scheduledTasks.findIndex(task => task.id === taskId);
    if (index === -1) {
        return null;
    }
    const updatedTask = updater({ ...scheduledTasks[index] });
    scheduledTasks[index] = {
        ...scheduledTasks[index],
        ...updatedTask,
        updatedAt: new Date().toISOString(),
    };
    return scheduledTasks[index];
};

const markTaskStatus = async (taskId, status, extra = {}) => {
    const updated = updateTaskById(taskId, task => ({ ...task, status, ...extra }));
    if (updated) {
        await persistTasks();
    }
    return updated;
};

const clearTaskTimer = (taskId) => {
    const timer = taskTimers.get(taskId);
    if (timer) {
        clearTimeout(timer);
        taskTimers.delete(taskId);
    }
};

const handleTaskExecution = async (taskId) => {
    clearTaskTimer(taskId);
    const task = scheduledTasks.find(t => t.id === taskId);
    if (!task || task.status !== 'pending') {
        return;
    }

    const app = applications.find(a => a.id === task.appId);
    if (!app) {
        await markTaskStatus(taskId, 'failed', { error: 'Application not found' });
        return;
    }

    try {
        await performApplicationAction(app, task.action);
        console.log(`TASK EXECUTED: ${task.action} action applied to '${app.name}' from task ${taskId}`);
        await markTaskStatus(taskId, 'completed', { completedAt: new Date().toISOString() });
    } catch (error) {
        await markTaskStatus(taskId, 'failed', { error: error?.message ?? String(error) });
    }
};

const scheduleTaskExecution = (task) => {
    clearTaskTimer(task.id);

    if (task.status !== 'pending') {
        return;
    }

    const runAt = new Date(task.dateTime).getTime();
    if (Number.isNaN(runAt)) {
        console.warn(`Task ${task.id} has invalid dateTime. Marking as failed.`);
        void markTaskStatus(task.id, 'failed', { error: 'Invalid dateTime' });
        return;
    }

    const delay = runAt - Date.now();
    if (delay <= SCHEDULER_TOLERANCE_MS) {
        if (delay < -SCHEDULER_TOLERANCE_MS) {
            void markTaskStatus(task.id, 'missed', { error: 'Scheduled time already passed' });
            return;
        }
        void handleTaskExecution(task.id);
        return;
    }

    const timer = setTimeout(() => {
        void handleTaskExecution(task.id);
    }, delay);

    taskTimers.set(task.id, timer);
};

const initializeTaskStore = async () => {
    scheduledTasks = await loadTasksFromDisk();
    sortTasksInPlace();
    nextTaskId = scheduledTasks.reduce((maxId, task) => Math.max(maxId, task.id), 0) + 1;
    scheduledTasks.forEach(scheduleTaskExecution);
};

// System monitoring data storage
let systemMetrics = {
    cpu: { usage: 0, temperature: 0 },
    memory: { used: 0, total: 0, percentage: 0 },
    disk: { used: 0, total: 0, percentage: 0 },
    network: { rx: 0, tx: 0 },
    gpu: {
        usage: 0,
        temperature: 0,
        memory: { used: 0, total: 0, percentage: 0 },
        power: 0,
        clock: 0,
        available: false,
        name: '',
        driver: ''
    },
    uptime: 0,
    timestamp: Date.now()
};

// --- GPU MONITORING FUNCTIONS --- //

// Function to get GPU information using nvidia-smi
async function getNvidiaGpuInfo() {
    return new Promise((resolve) => {
        exec('nvidia-smi --query-gpu=name,driver_version,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,clocks.gr --format=csv,noheader,nounits', (error, stdout, stderr) => {
            if (error) {
                console.log('nvidia-smi not available or no NVIDIA GPU detected');
                resolve(null);
                return;
            }

            try {
                const lines = stdout.trim().split('\n');
                const gpus = lines.map(line => {
                    const [name, driver, temp, usage, memUsed, memTotal, power, clock] = line.split(', ');
                    return {
                        name: name.trim(),
                        driver: driver.trim(),
                        temperature: parseInt(temp) || 0,
                        usage: parseInt(usage) || 0,
                        memory: {
                            used: parseInt(memUsed) || 0,
                            total: parseInt(memTotal) || 0,
                            percentage: memTotal ? Math.round((parseInt(memUsed) / parseInt(memTotal)) * 100) : 0
                        },
                        power: parseFloat(power) || 0,
                        clock: parseInt(clock) || 0
                    };
                });
                resolve(gpus[0] || null); // Return first GPU
            } catch (parseError) {
                console.error('Error parsing nvidia-smi output:', parseError);
                resolve(null);
            }
        });
    });
}

// Function to get Jetson-specific thermal information
async function getJetsonThermalInfo() {
    return new Promise((resolve) => {
        exec('find /sys/class/thermal -name "type" -exec cat {} \\; -exec echo " {}" \\; 2>/dev/null', (error, stdout) => {
            if (error) {
                resolve({});
                return;
            }

            const thermalZones = {};
            const lines = stdout.trim().split('\n');

            for (let i = 0; i < lines.length; i += 2) {
                const type = lines[i];
                const path = lines[i + 1];
                if (type && path) {
                    const zoneNumber = path.match(/thermal_zone(\d+)/)?.[1];
                    if (zoneNumber) {
                        thermalZones[type.toLowerCase()] = zoneNumber;
                    }
                }
            }

            resolve(thermalZones);
        });
    });
}

// Function to get Jetson-specific GPU information
async function getJetsonGpuInfo() {
    try {
        const thermalZones = await getJetsonThermalInfo();

        return await new Promise((resolve) => {
            exec('cat /sys/devices/gpu.0/load 2>/dev/null || cat /sys/kernel/debug/bpmp/debug/clk/gpcclk/rate 2>/dev/null || echo "0"', (error, stdout) => {
                let gpuLoad = 0;
                const output = stdout.trim();

                if (output && !Number.isNaN(Number(output))) {
                    const value = parseInt(output, 10);
                    if (value > 1_000_000) {
                        gpuLoad = Math.min(Math.round((value / 1_000_000_000) * 100), 100);
                    } else {
                        gpuLoad = value;
                    }
                }

                let gpuTempZone = thermalZones['gpu'] || thermalZones['gpu-therm'] || thermalZones['tegra-gpu'];
                if (!gpuTempZone) {
                    gpuTempZone = '1';
                }

                exec(`cat /sys/class/thermal/thermal_zone${gpuTempZone}/temp 2>/dev/null || echo "0"`, (tempError, tempStdout) => {
                    const temperature = parseInt(tempStdout.trim(), 10) / 1000 || 0;

                    resolve({
                        usage: gpuLoad,
                        temperature: Math.round(temperature),
                        isJetson: true,
                        name: 'Jetson GPU',
                        thermalZones
                    });
                });
            });
        });
    } catch (error) {
        return { usage: 0, temperature: 0, isJetson: true, name: 'Jetson GPU' };
    }
}

// Function to get comprehensive GPU information
async function getGpuInfo() {
    try {
        // First try nvidia-smi (works for both desktop and Jetson with nvidia-smi installed)
        const nvidiaInfo = await getNvidiaGpuInfo();
        if (nvidiaInfo) {
            return {
                ...nvidiaInfo,
                available: true,
                isJetson: nvidiaInfo.name.toLowerCase().includes('jetson') || nvidiaInfo.name.toLowerCase().includes('tegra')
            };
        }

        // Fallback to Jetson-specific monitoring
        const jetsonInfo = await getJetsonGpuInfo();
        if (jetsonInfo && jetsonInfo.usage > 0) {
            return {
                name: 'Jetson GPU',
                driver: 'Jetson Driver',
                temperature: jetsonInfo.temperature,
                usage: jetsonInfo.usage,
                memory: { used: 0, total: 0, percentage: 0 }, // Shared memory on Jetson
                power: 0,
                clock: 0,
                available: true,
                isJetson: true
            };
        }

        // No GPU detected
        return {
            name: 'No GPU detected',
            driver: '',
            temperature: 0,
            usage: 0,
            memory: { used: 0, total: 0, percentage: 0 },
            power: 0,
            clock: 0,
            available: false,
            isJetson: false
        };
    } catch (error) {
        console.error('Error getting GPU info:', error);
        return {
            name: 'GPU Error',
            driver: '',
            temperature: 0,
            usage: 0,
            memory: { used: 0, total: 0, percentage: 0 },
            power: 0,
            clock: 0,
            available: false,
            isJetson: false
        };
    }
}

const collectSystemMetrics = async () => {
    const [cpu, mem, disk, network, temp, gpu] = await Promise.all([
        si.currentLoad(),
        si.mem(),
        si.fsSize(),
        si.networkStats(),
        si.cpuTemperature(),
        getGpuInfo()
    ]);

    return {
        cpu: {
            usage: Math.round(cpu.currentLoad),
            temperature: temp.main || 0
        },
        memory: {
            used: Math.round((mem.used / 1024 / 1024 / 1024) * 100) / 100,
            total: Math.round((mem.total / 1024 / 1024 / 1024) * 100) / 100,
            percentage: Math.round((mem.used / mem.total) * 100)
        },
        disk: {
            used: disk[0] ? Math.round((disk[0].used / 1024 / 1024 / 1024) * 100) / 100 : 0,
            total: disk[0] ? Math.round((disk[0].size / 1024 / 1024 / 1024) * 100) / 100 : 0,
            percentage: disk[0] ? Math.round(disk[0].use) : 0
        },
        network: {
            rx: network[0] ? Math.round((network[0].rx_bytes / 1024 / 1024) * 100) / 100 : 0,
            tx: network[0] ? Math.round((network[0].tx_bytes / 1024 / 1024) * 100) / 100 : 0
        },
        gpu: {
            usage: gpu.usage,
            temperature: gpu.temperature,
            memory: {
                used: Math.round((gpu.memory.used / 1024) * 100) / 100,
                total: Math.round((gpu.memory.total / 1024) * 100) / 100,
                percentage: gpu.memory.percentage
            },
            power: gpu.power,
            clock: gpu.clock,
            available: gpu.available,
            name: gpu.name,
            driver: gpu.driver,
            isJetson: gpu.isJetson
        },
        uptime: Math.round(process.uptime()),
        timestamp: Date.now()
    };
};

// --- MIDDLEWARE --- //
app.use(express.json()); // To parse JSON request bodies
app.use(express.static(path.join(__dirname))); // Serve static files from the root directory

// --- API ENDPOINTS --- //

// GET /api/applications - Retrieve the current list of applications
app.get('/api/applications', (req, res) => {
    // ** HOW TO REPLACE SIMULATION **
    // In a real scenario, you might want to check the status of services
    // using system commands before sending the list.
    // For example, for a systemd service: `systemctl is-active my-service`
    // You could loop through your known services and update their status here.
    console.log('GET /api/applications - Responding with current app list');
    res.json(applications);
});

// POST /api/applications - Update the application list from the config editor
app.post('/api/applications', (req, res) => {
    const newApps = req.body;
    // Basic validation
    if (!Array.isArray(newApps) || !newApps.every(app => 'id' in app && 'name' in app && 'status' in app)) {
        return res.status(400).json({ error: 'Invalid application configuration format.' });
    }
    applications = newApps;
    console.log('POST /api/applications - Application list updated');
    res.json(applications);
});


// POST /api/applications/:id/control - Start or stop an application
app.post('/api/applications/:id/control', async (req, res) => {
    const appId = parseInt(req.params.id, 10);
    const { action } = req.body; // 'start' or 'stop'

    const app = applications.find(a => a.id === appId);
    if (!app) {
        return res.status(404).json({ error: 'Application not found' });
    }
    
    if (action !== 'start' && action !== 'stop') {
        return res.status(400).json({ error: 'Invalid action specified' });
    }
    
    try {
        await performApplicationAction(app, action);
        res.json({ success: true, app });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// GET /api/tasks - Retrieve all scheduled tasks
app.get('/api/tasks', (req, res) => {
    console.log('GET /api/tasks - Responding with scheduled tasks');
    sortTasksInPlace();
    res.json(scheduledTasks.map(task => ({ ...task })));
});

// POST /api/tasks - Schedule a new task
app.post('/api/tasks', async (req, res) => {
    const { appId, appName, action, dateTime } = req.body;
    if (!appId || !appName || !action || !dateTime) {
        return res.status(400).json({ error: 'Missing task details' });
    }

    if (action !== 'start' && action !== 'stop') {
        return res.status(400).json({ error: 'Invalid action. Must be "start" or "stop".' });
    }

    const app = applications.find(a => a.id === appId);
    if (!app) {
        return res.status(404).json({ error: `Application ${appId} not found` });
    }

    const runAt = new Date(dateTime);
    if (Number.isNaN(runAt.getTime())) {
        return res.status(400).json({ error: 'Invalid dateTime provided' });
    }

    const newTask = {
        id: nextTaskId++,
        appId,
        appName: appName ?? app.name,
        action,
        dateTime: runAt.toISOString(),
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    scheduledTasks.push(newTask);
    sortTasksInPlace();
    scheduleTaskExecution(newTask);
    await persistTasks();

    console.log('POST /api/tasks - Scheduled new task:', newTask);

    res.status(201).json(newTask);
});

// DELETE /api/tasks/:id - Delete a scheduled task
app.delete('/api/tasks/:id', async (req, res) => {
    const taskId = parseInt(req.params.id, 10);
    const taskIndex = scheduledTasks.findIndex(t => t.id === taskId);

    if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }

    const [removedTask] = scheduledTasks.splice(taskIndex, 1);
    clearTaskTimer(taskId);
    sortTasksInPlace();
    await persistTasks();

    console.log(`DELETE /api/tasks - Deleted task with ID: ${taskId}`);

    res.json({ success: true, task: { ...removedTask, status: 'cancelled' } });
});

// --- APPLICATION HEALTH MONITORING ENDPOINTS --- //

// Function to check URL-based application health
async function checkUrlHealth(app) {
    if (app.type !== 'url' || !app.url) {
        return { status: 'unknown', healthStatus: 'unknown' };
    }

    try {
        const healthUrl = app.healthEndpoint || app.url;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

        const response = await fetch(healthUrl, {
            method: 'GET',
            signal: controller.signal,
            headers: {
                'User-Agent': 'EdgeDevice-Dashboard/1.0'
            }
        });

        clearTimeout(timeoutId);

        if (response.ok) {
            return {
                status: 'running',
                healthStatus: 'healthy',
                responseTime: Date.now() - app.lastHealthCheck,
                statusCode: response.status
            };
        } else {
            return {
                status: 'running',
                healthStatus: 'unhealthy',
                responseTime: Date.now() - app.lastHealthCheck,
                statusCode: response.status,
                error: `HTTP ${response.status}`
            };
        }
    } catch (error) {
        return {
            status: 'stopped',
            healthStatus: 'unhealthy',
            error: error.message.includes('abort') ? 'Timeout' : error.message
        };
    }
}

// GET /api/applications/:id/health - Get health status of an application
app.get('/api/applications/:id/health', async (req, res) => {
    const appId = parseInt(req.params.id, 10);
    const app = applications.find(a => a.id === appId);

    if (!app) {
        return res.status(404).json({ error: 'Application not found' });
    }

    let healthCheck;

    if (app.type === 'url') {
        // For URL-based applications, perform actual health check
        const healthResult = await checkUrlHealth(app);
        healthCheck = {
            id: app.id,
            name: app.name,
            status: healthResult.status,
            healthStatus: healthResult.healthStatus,
            uptime: app.startTime ? Date.now() - app.startTime : 0,
            restartCount: app.restartCount,
            lastHealthCheck: Date.now(),
            autoRestart: app.autoRestart,
            url: app.url,
            responseTime: healthResult.responseTime,
            statusCode: healthResult.statusCode,
            error: healthResult.error
        };

        // Update the app's status based on health check
        app.status = healthResult.status;
        app.healthStatus = healthResult.healthStatus;
    } else {
        // For service-based applications, simulate health check
        healthCheck = {
            id: app.id,
            name: app.name,
            status: app.status,
            healthStatus: app.status === 'running' ? 'healthy' : 'stopped',
            uptime: app.startTime ? Date.now() - app.startTime : 0,
            restartCount: app.restartCount,
            lastHealthCheck: Date.now(),
            autoRestart: app.autoRestart
        };
    }

    // Update the app's health info
    app.lastHealthCheck = healthCheck.lastHealthCheck;
    app.healthStatus = healthCheck.healthStatus;

    res.json(healthCheck);
});

// POST /api/applications/:id/restart - Restart an application
app.post('/api/applications/:id/restart', async (req, res) => {
    const appId = parseInt(req.params.id, 10);
    const app = applications.find(a => a.id === appId);

    if (!app) {
        return res.status(404).json({ error: 'Application not found' });
    }

    console.log(`RESTART: Restarting application '${app.name}' (ID: ${appId})`);
    try {
        if (app.status === 'running') {
            await performApplicationAction(app, 'stop');
        }

        await performApplicationAction(app, 'start');
        app.restartCount += 1;

        res.json({ success: true, app });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// POST /api/applications/:id/auto-restart - Toggle auto-restart for an application
app.post('/api/applications/:id/auto-restart', (req, res) => {
    const appId = parseInt(req.params.id, 10);
    const { enabled } = req.body;
    const app = applications.find(a => a.id === appId);

    if (!app) {
        return res.status(404).json({ error: 'Application not found' });
    }

    app.autoRestart = enabled;
    console.log(`AUTO-RESTART: ${enabled ? 'Enabled' : 'Disabled'} auto-restart for '${app.name}'`);

    res.json({ success: true, app });
});

// GET /api/applications/health-summary - Get health summary for all applications
app.get('/api/applications/health-summary', async (req, res) => {
    // Perform health checks for URL-based applications
    const healthPromises = applications.map(async (app) => {
        if (app.type === 'url') {
            const healthResult = await checkUrlHealth(app);
            app.status = healthResult.status;
            app.healthStatus = healthResult.healthStatus;
            app.lastHealthCheck = Date.now();
        }

        return {
            id: app.id,
            name: app.name,
            status: app.status,
            healthStatus: app.healthStatus,
            uptime: app.startTime ? Date.now() - app.startTime : 0,
            restartCount: app.restartCount,
            lastHealthCheck: app.lastHealthCheck,
            autoRestart: app.autoRestart,
            type: app.type,
            url: app.url
        };
    });

    const summary = await Promise.all(healthPromises);

    const stats = {
        total: applications.length,
        running: applications.filter(app => app.status === 'running').length,
        stopped: applications.filter(app => app.status === 'stopped').length,
        healthy: applications.filter(app => app.healthStatus === 'healthy').length,
        autoRestartEnabled: applications.filter(app => app.autoRestart).length,
        urlBased: applications.filter(app => app.type === 'url').length
    };

    res.json({ applications: summary, stats });
});

// --- SYSTEM MONITORING ENDPOINTS --- //

// GET /api/system/metrics - Get current system metrics
app.get('/api/system/metrics', async (req, res) => {
    try {
        const metrics = await collectSystemMetrics();
        systemMetrics = metrics;
        res.json(metrics);
    } catch (error) {
        console.error('Error getting system metrics:', error);
        res.status(500).json({ error: 'Failed to get system metrics' });
    }
});

// GET /api/system/info - Get static system information
app.get('/api/system/info', async (req, res) => {
    try {
        const [system, cpu, os, versions] = await Promise.all([
            si.system(),
            si.cpu(),
            si.osInfo(),
            si.versions()
        ]);

        const info = {
            system: {
                manufacturer: system.manufacturer,
                model: system.model,
                serial: system.serial
            },
            cpu: {
                manufacturer: cpu.manufacturer,
                brand: cpu.brand,
                cores: cpu.cores,
                physicalCores: cpu.physicalCores,
                speed: cpu.speed
            },
            os: {
                platform: os.platform,
                distro: os.distro,
                release: os.release,
                arch: os.arch,
                hostname: os.hostname
            },
            node: versions.node,
            npm: versions.npm
        };

        res.json(info);
    } catch (error) {
        console.error('Error getting system info:', error);
        res.status(500).json({ error: 'Failed to get system info' });
    }
});

// GET /api/system/gpu - Get detailed GPU information
app.get('/api/system/gpu', async (req, res) => {
    try {
        const gpuInfo = await getGpuInfo();

        // Get additional GPU details if available
        let detailedInfo = { ...gpuInfo };

        if (gpuInfo.available) {
            // Try to get more detailed GPU information
            exec('nvidia-smi --query-gpu=name,driver_version,temperature.gpu,utilization.gpu,memory.used,memory.total,power.draw,clocks.gr,clocks.mem,fan.speed --format=csv,noheader,nounits', (error, stdout) => {
                if (!error && stdout.trim()) {
                    const [name, driver, temp, usage, memUsed, memTotal, power, clockGr, clockMem, fanSpeed] = stdout.trim().split(', ');
                    detailedInfo = {
                        ...detailedInfo,
                        clocks: {
                            graphics: parseInt(clockGr) || 0,
                            memory: parseInt(clockMem) || 0
                        },
                        fanSpeed: parseInt(fanSpeed) || 0
                    };
                }
            });
        }

        res.json(detailedInfo);
    } catch (error) {
        console.error('Error getting GPU info:', error);
        res.status(500).json({ error: 'Failed to get GPU info' });
    }
});

// GET /api/system/thermal - Get comprehensive thermal information (especially for Jetson)
app.get('/api/system/thermal', async (req, res) => {
    try {
        const thermalInfo = {};

        // Get all thermal zones
        exec('find /sys/class/thermal -name "type" -exec cat {} \\; -exec echo " {}" \\; 2>/dev/null', (error, stdout) => {
            if (error) {
                res.json({ error: 'Thermal information not available' });
                return;
            }

            const lines = stdout.trim().split('\n');
            const thermalPromises = [];

            for (let i = 0; i < lines.length; i += 2) {
                const type = lines[i];
                const path = lines[i + 1];
                if (type && path) {
                    const zoneNumber = path.match(/thermal_zone(\d+)/)?.[1];
                    if (zoneNumber) {
                        thermalPromises.push(
                            new Promise((resolve) => {
                                exec(`cat /sys/class/thermal/thermal_zone${zoneNumber}/temp 2>/dev/null || echo "0"`, (error, tempStdout) => {
                                    const temperature = parseInt(tempStdout.trim()) / 1000 || 0;
                                    resolve({
                                        zone: type,
                                        temperature: Math.round(temperature),
                                        zoneNumber: zoneNumber
                                    });
                                });
                            })
                        );
                    }
                }
            }

            Promise.all(thermalPromises).then(results => {
                const thermal = {};
                results.forEach(result => {
                    thermal[result.zone] = {
                        temperature: result.temperature,
                        zone: result.zoneNumber
                    };
                });

                res.json({
                    thermal: thermal,
                    timestamp: Date.now(),
                    isJetson: Object.keys(thermal).some(key =>
                        key.includes('tegra') || key.includes('gpu') || key.includes('cpu')
                    )
                });
            });
        });
    } catch (error) {
        console.error('Error getting thermal info:', error);
        res.status(500).json({ error: 'Failed to get thermal info' });
    }
});

// --- SERVER START --- //
await initializeTaskStore();

try {
    systemMetrics = await collectSystemMetrics();
} catch (error) {
    console.warn('Initial metrics collection failed:', error.message ?? error);
}

const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

// --- WEBSOCKET SETUP FOR REAL-TIME MONITORING --- //
const wss = new WebSocketServer({ server });

wss.on('connection', (ws) => {
    console.log('Client connected for real-time monitoring');

    // Send initial system metrics
    ws.send(JSON.stringify({ type: 'metrics', data: systemMetrics }));

    ws.on('close', () => {
        console.log('Client disconnected from monitoring');
    });
});

// Function to broadcast system metrics to all connected clients
const broadcastMetrics = async () => {
    if (wss.clients.size === 0) {
        return;
    }

    try {
        const metrics = await collectSystemMetrics();
        systemMetrics = metrics;

        wss.clients.forEach((client) => {
            if (client.readyState === 1) {
                client.send(JSON.stringify({ type: 'metrics', data: metrics }));
            }
        });
    } catch (error) {
        console.error('Error broadcasting metrics:', error);
    }
};

// Broadcast metrics at configured interval
setInterval(broadcastMetrics, METRICS_INTERVAL_MS);
