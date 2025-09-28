export type ApplicationStatus = 'running' | 'stopped' | 'unknown';
export type ApplicationHealthStatus = 'healthy' | 'unhealthy' | 'stopped' | 'unknown';
export type TaskAction = 'start' | 'stop';
export type TaskStatus = 'pending' | 'completed' | 'failed' | 'cancelled' | 'missed';

export interface Application {
  id: number;
  name: string;
  status: ApplicationStatus;
  startTime: number | null;
  restartCount: number;
  lastHealthCheck: number | null;
  healthStatus: ApplicationHealthStatus;
  autoRestart: boolean;
  type: string;
  url?: string;
  healthEndpoint?: string;
}

export interface ApplicationHealth extends Omit<Application, 'startTime'> {
  uptime: number;
  restartCount: number;
  lastHealthCheck: number | null;
  autoRestart: boolean;
  responseTime?: number;
  statusCode?: number;
  error?: string;
}

export interface ScheduledTask {
  id: number;
  appId: number;
  appName: string;
  action: TaskAction;
  dateTime: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  error?: string;
}

export interface MemoryMetrics {
  used: number;
  total: number;
  percentage: number;
}

export interface DiskMetrics {
  used: number;
  total: number;
  percentage: number;
}

export interface NetworkMetrics {
  rx: number;
  tx: number;
}

export interface GpuMetrics {
  usage: number;
  temperature: number;
  memory: MemoryMetrics;
  power: number;
  clock: number;
  available: boolean;
  name: string;
  driver: string;
  isJetson: boolean;
}

export interface SystemMetrics {
  cpu: {
    usage: number;
    temperature: number;
  };
  memory: MemoryMetrics;
  disk: DiskMetrics;
  network: NetworkMetrics;
  gpu: GpuMetrics;
  uptime: number;
  timestamp: number;
}

export interface SystemInfo {
  system: {
    manufacturer: string;
    model: string;
    serial: string;
  };
  cpu: {
    manufacturer: string;
    brand: string;
    cores: number;
    physicalCores: number;
    speed: string;
  };
  os: {
    platform: string;
    distro: string;
    release: string;
    arch: string;
    hostname: string;
  };
  node: string;
  npm: string;
}

export interface ThermalZone {
  temperature: number;
  zone: string;
}

export interface ThermalResponse {
  thermal?: Record<string, ThermalZone>;
  timestamp?: number;
  isJetson?: boolean;
}

export interface HealthSummaryStats {
  total: number;
  running: number;
  stopped: number;
  healthy: number;
  autoRestartEnabled: number;
  urlBased: number;
}

export interface HealthSummary {
  applications: ApplicationHealth[];
  stats: HealthSummaryStats;
}

export interface ApiResponse<T> {
  success: boolean;
  app?: Application;
  data?: T;
  message?: string;
}
