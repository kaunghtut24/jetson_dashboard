import {
  Application,
  ApplicationHealth,
  ApiResponse,
  HealthSummary,
  ScheduledTask,
  SystemInfo,
  SystemMetrics,
  TaskAction,
  ThermalResponse,
} from './types';

const fetchJson = async <T>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, init);
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || response.statusText);
  }
  return response.json() as Promise<T>;
};

const fetchApplicationResponse = async (input: RequestInfo, init?: RequestInit): Promise<Application> => {
  const result = await fetchJson<ApiResponse<Application>>(input, init);
  if (!result.success || !result.app) {
    throw new Error(result.message || 'Application action failed');
  }
  return result.app;
};

export interface ScheduleTaskPayload {
  appId: number;
  appName: string;
  action: TaskAction;
  dateTime: string;
}

export const api = {
  getApplications: () => fetchJson<Application[]>('/api/applications'),
  getTasks: () => fetchJson<ScheduledTask[]>('/api/tasks'),
  controlApplication: (appId: number, action: TaskAction) =>
    fetchApplicationResponse(`/api/applications/${appId}/control`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action }),
    }),
  scheduleTask: (taskDetails: ScheduleTaskPayload) =>
    fetchJson<ScheduledTask>('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskDetails),
    }),
  deleteScheduledTask: (taskId: number) =>
    fetchJson<{ success: boolean; task?: ScheduledTask }>(`/api/tasks/${taskId}`, {
      method: 'DELETE',
    }),
  updateApplications: (apps: Application[]) =>
    fetchJson<Application[]>('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apps),
    }),
  getSystemMetrics: () => fetchJson<SystemMetrics>('/api/system/metrics'),
  getSystemInfo: () => fetchJson<SystemInfo>('/api/system/info'),
  getThermalInfo: () => fetchJson<ThermalResponse>('/api/system/thermal'),
  getHealthSummary: () => fetchJson<HealthSummary>('/api/applications/health-summary'),
  getApplicationHealth: (appId: number) =>
    fetchJson<ApplicationHealth>(`/api/applications/${appId}/health`),
  restartApplication: (appId: number) =>
    fetchApplicationResponse(`/api/applications/${appId}/restart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    }),
  toggleAutoRestart: (appId: number, enabled: boolean) =>
    fetchApplicationResponse(`/api/applications/${appId}/auto-restart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    }),
};
