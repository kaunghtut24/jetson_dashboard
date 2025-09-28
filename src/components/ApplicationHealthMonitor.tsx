import React from 'react';
import { ApplicationHealth } from '../types';
import { StatusIndicator } from './StatusIndicator';

interface ApplicationHealthMonitorProps {
  applications: ApplicationHealth[];
  onRestart: (appId: number) => void;
  onToggleAutoRestart: (appId: number, enabled: boolean) => void;
}

const formatUptime = (uptime: number) => {
  if (!uptime) return 'N/A';
  const seconds = Math.floor(uptime / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
};

const getHealthColor = (healthStatus: string) => {
  switch (healthStatus) {
    case 'healthy':
      return 'text-green-400';
    case 'stopped':
      return 'text-gray-400';
    case 'unhealthy':
      return 'text-red-400';
    default:
      return 'text-yellow-400';
  }
};

const getHealthIcon = (healthStatus: string) => {
  switch (healthStatus) {
    case 'healthy':
      return '✅';
    case 'stopped':
      return '⏹️';
    case 'unhealthy':
      return '❌';
    default:
      return '❓';
  }
};

export const ApplicationHealthMonitor: React.FC<ApplicationHealthMonitorProps> = ({
  applications,
  onRestart,
  onToggleAutoRestart,
}) => (
  <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
    <h2 className="text-2xl font-semibold mb-6 text-white border-b border-gray-600 pb-2">
      Application Health
    </h2>

    <div className="space-y-4">
      {applications.map((app) => (
        <div key={app.id} className="bg-gray-700 p-4 rounded-lg">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <StatusIndicator status={app.status} />
                <span className="font-medium text-lg text-white">{app.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg">{getHealthIcon(app.healthStatus)}</span>
                <span className={`text-sm font-medium ${getHealthColor(app.healthStatus)}`}>
                  {app.healthStatus || 'unknown'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Uptime:</span>
                <div className="text-white font-medium">{formatUptime(app.uptime)}</div>
              </div>
              <div>
                <span className="text-gray-400">Restarts:</span>
                <div className="text-white font-medium">{app.restartCount || 0}</div>
              </div>
              <div>
                <span className="text-gray-400">Auto-restart:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleAutoRestart(app.id, !app.autoRestart)}
                    className={`w-10 h-5 rounded-full transition-colors ${
                      app.autoRestart ? 'bg-green-500' : 'bg-gray-500'
                    }`}
                    aria-pressed={app.autoRestart}
                  >
                    <div
                      className={`w-4 h-4 bg-white rounded-full transition-transform ${
                        app.autoRestart ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => onRestart(app.id)}
                  disabled={app.status === 'stopped'}
                  className="px-3 py-1 rounded bg-orange-600 hover:bg-orange-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors"
                >
                  Restart
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default ApplicationHealthMonitor;
