import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ScheduleTaskPayload } from './api';
import {
  Application,
  ApplicationHealth,
  HealthSummary,
  ScheduledTask,
  SystemInfo,
  SystemMetrics,
  TaskAction,
  ThermalResponse,
} from './types';
import SystemMonitor from './components/SystemMonitor';
import ThermalMonitor from './components/ThermalMonitor';
import ApplicationHealthMonitor from './components/ApplicationHealthMonitor';
import ApplicationControl from './components/ApplicationControl';
import ScheduledTasksPanel from './components/ScheduledTasksPanel';
import ConfigurationEditor from './components/ConfigurationEditor';
import ScheduleTaskModal from './components/ScheduleTaskModal';
import UserGuide from './components/UserGuide';

const sortTasks = (tasks: ScheduledTask[]): ScheduledTask[] =>
  [...tasks].sort(
    (a, b) => new Date(a.dateTime).getTime() - new Date(b.dateTime).getTime(),
  );

const toApplicationHealth = (app: Application): ApplicationHealth => ({
  id: app.id,
  name: app.name,
  status: app.status,
  healthStatus: app.healthStatus,
  uptime: app.startTime ? Date.now() - app.startTime : 0,
  restartCount: app.restartCount,
  lastHealthCheck: app.lastHealthCheck,
  autoRestart: app.autoRestart,
  type: app.type,
  url: app.url,
  healthEndpoint: app.healthEndpoint,
});

const isValidAppConfig = (value: unknown): value is Application[] =>
  Array.isArray(value) && value.every((item) => typeof item.id === 'number' && typeof item.name === 'string' && typeof item.status === 'string');

const App: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);
  const [configText, setConfigText] = useState('');
  const [configError, setConfigError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [appToSchedule, setAppToSchedule] = useState<Application | null>(null);
  const [systemMetrics, setSystemMetrics] = useState<SystemMetrics | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [thermalData, setThermalData] = useState<ThermalResponse | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [healthSummary, setHealthSummary] = useState<HealthSummary | null>(null);

  const refreshHealthSummary = useCallback(() => {
    api
      .getHealthSummary()
      .then(setHealthSummary)
      .catch((error) => console.error('Failed to refresh health summary:', error));
  }, []);

  useEffect(() => {
    const loadInitialData = async () => {
      const [appsResult, tasksResult, metricsResult, infoResult, healthResult, thermalResult] = await Promise.allSettled([
        api.getApplications(),
        api.getTasks(),
        api.getSystemMetrics(),
        api.getSystemInfo(),
        api.getHealthSummary(),
        api.getThermalInfo(),
      ]);

      if (appsResult.status === 'fulfilled') {
        setApplications(appsResult.value);
        setConfigText(JSON.stringify(appsResult.value, null, 2));
      }

      if (tasksResult.status === 'fulfilled') {
        setScheduledTasks(sortTasks(tasksResult.value));
      }

      if (metricsResult.status === 'fulfilled') {
        setSystemMetrics(metricsResult.value);
      }

      if (infoResult.status === 'fulfilled') {
        setSystemInfo(infoResult.value);
      }

      if (healthResult.status === 'fulfilled') {
        setHealthSummary(healthResult.value);
      }

      if (thermalResult.status === 'fulfilled') {
        setThermalData(thermalResult.value);
      }
    };

    loadInitialData().catch((error) => console.error('Failed to load initial data:', error));
  }, []);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      setWsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data as string);
        if (message.type === 'metrics') {
          setSystemMetrics(message.data);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setWsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(refreshHealthSummary, 10_000);
    return () => clearInterval(interval);
  }, [refreshHealthSummary]);

  useEffect(() => {
    const interval = setInterval(() => {
      api
        .getThermalInfo()
        .then(setThermalData)
        .catch(() => undefined);
    }, 30_000);

    return () => clearInterval(interval);
  }, []);

  const handleControl = useCallback(
    async (appId: number, action: TaskAction) => {
      try {
        const updatedApp = await api.controlApplication(appId, action);
        setApplications((prev) => prev.map((app) => (app.id === appId ? updatedApp : app)));
        refreshHealthSummary();
      } catch (error) {
        console.error(`Failed to ${action} application ${appId}:`, error);
      }
    },
    [refreshHealthSummary],
  );

  const handleScheduleTask = useCallback(async (taskDetails: ScheduleTaskPayload) => {
    try {
      const payload = {
        ...taskDetails,
        dateTime: new Date(taskDetails.dateTime).toISOString(),
      };
      const newTask = await api.scheduleTask(payload);
      setScheduledTasks((prev) => sortTasks([...prev, newTask]));
    } catch (error) {
      console.error('Failed to schedule task:', error);
    }
  }, []);

  const handleDeleteTask = useCallback(async (taskId: number) => {
    try {
      await api.deleteScheduledTask(taskId);
      setScheduledTasks((prev) => prev.filter((task) => task.id !== taskId));
    } catch (error) {
      console.error(`Failed to delete task ${taskId}:`, error);
    }
  }, []);

  const handleRestart = useCallback(
    async (appId: number) => {
      try {
        const updatedApp = await api.restartApplication(appId);
        setApplications((prev) => prev.map((app) => (app.id === appId ? updatedApp : app)));
        refreshHealthSummary();
      } catch (error) {
        console.error(`Failed to restart application ${appId}:`, error);
      }
    },
    [refreshHealthSummary],
  );

  const handleToggleAutoRestart = useCallback(
    async (appId: number, enabled: boolean) => {
      try {
        const updatedApp = await api.toggleAutoRestart(appId, enabled);
        setApplications((prev) => prev.map((app) => (app.id === appId ? updatedApp : app)));
        refreshHealthSummary();
      } catch (error) {
        console.error(`Failed to toggle auto-restart for ${appId}:`, error);
      }
    },
    [refreshHealthSummary],
  );

  const openScheduleModal = useCallback((app: Application) => {
    setAppToSchedule(app);
    setIsModalOpen(true);
  }, []);

  const closeScheduleModal = useCallback(() => {
    setAppToSchedule(null);
    setIsModalOpen(false);
  }, []);

  const handleApplyConfig = useCallback(() => {
    try {
      const parsed = JSON.parse(configText);
      if (!isValidAppConfig(parsed)) {
        throw new Error('Configuration must be an array of applications with id, name, and status.');
      }

      api
        .updateApplications(parsed)
        .then((updatedApps) => {
          setApplications(updatedApps);
          setConfigError('');
          setConfigText(JSON.stringify(updatedApps, null, 2));
        })
        .catch((error) => {
          setConfigError(`Server error: ${error.message}`);
        });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown configuration error';
      setConfigError(`Invalid JSON: ${message}`);
    }
  }, [configText]);

  const healthApplications: ApplicationHealth[] = useMemo(() => {
    if (healthSummary?.applications) {
      return healthSummary.applications;
    }

    return applications.map(toApplicationHealth);
  }, [healthSummary, applications]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200">
      <div className="container mx-auto p-4 md:p-8">
        <header className="text-center mb-10">
          <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
            Jetson Orin Nano <span className="text-blue-400">Control Panel</span>
          </h1>
          <p className="text-gray-400 mt-2">
            Real-time application management and system monitoring
            {wsConnected ? (
              <span className="ml-2 text-green-400">● Live</span>
            ) : (
              <span className="ml-2 text-red-400">● Offline</span>
            )}
          </p>
        </header>

        <div className="mb-8">
          <SystemMonitor metrics={systemMetrics} systemInfo={systemInfo} />
        </div>

        {thermalData?.thermal && Object.keys(thermalData.thermal).length > 0 && (
          <div className="mb-8">
            <ThermalMonitor thermalData={thermalData} />
          </div>
        )}

        <div className="mb-8">
          <ApplicationHealthMonitor
            applications={healthApplications}
            onRestart={handleRestart}
            onToggleAutoRestart={handleToggleAutoRestart}
          />
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <ApplicationControl applications={applications} onControl={handleControl} onSchedule={openScheduleModal} />

          <ScheduledTasksPanel tasks={scheduledTasks} onDelete={handleDeleteTask} />
        </main>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <ConfigurationEditor
            configText={configText}
            configError={configError}
            onConfigChange={setConfigText}
            onApplyConfig={handleApplyConfig}
          />
          <UserGuide />
        </div>

        <ScheduleTaskModal
          app={appToSchedule}
          isOpen={isModalOpen}
          onClose={closeScheduleModal}
          onSchedule={handleScheduleTask}
        />
      </div>
    </div>
  );
};

export default App;
