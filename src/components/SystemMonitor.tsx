import React from 'react';
import { SystemMetrics, SystemInfo } from '../types';
import MetricCard from './MetricCard';

interface SystemMonitorProps {
  metrics: SystemMetrics | null;
  systemInfo: SystemInfo | null;
}

const getPercentColor = (value: number, thresholds: [number, number]): 'red' | 'yellow' | 'green' => {
  if (value > thresholds[1]) return 'red';
  if (value > thresholds[0]) return 'yellow';
  return 'green';
};

const formatUptime = (seconds: number): string => {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const SystemMonitor: React.FC<SystemMonitorProps> = ({ metrics, systemInfo }) => {
  if (!metrics) {
    return (
      <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
        <h2 className="text-2xl font-semibold mb-4 text-white border-b border-gray-600 pb-2">
          System Monitor
        </h2>
        <div className="text-center text-gray-400">Loading system metrics...</div>
      </div>
    );
  }

  const cpuColor = getPercentColor(metrics.cpu.usage, [60, 80]);
  const memoryColor = getPercentColor(metrics.memory.percentage, [70, 85]);
  const diskColor = getPercentColor(metrics.disk.percentage, [75, 90]);
  const gpu = metrics.gpu;
  const gpuUsageColor = getPercentColor(gpu.usage, [60, 80]);

  return (
    <div className="bg-gray-800 p-6 rounded-lg shadow-lg border border-gray-700">
      <h2 className="text-2xl font-semibold mb-6 text-white border-b border-gray-600 pb-2">
        System Monitor
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard
          title="CPU Usage"
          value={metrics.cpu.usage}
          unit="%"
          percentage={metrics.cpu.usage}
          icon="🔥"
          color={cpuColor}
        />
        <MetricCard
          title="Memory"
          value={metrics.memory.used}
          unit={`GB / ${metrics.memory.total}GB`}
          percentage={metrics.memory.percentage}
          icon="💾"
          color={memoryColor}
        />
        <MetricCard
          title="Disk Space"
          value={metrics.disk.used}
          unit={`GB / ${metrics.disk.total}GB`}
          percentage={metrics.disk.percentage}
          icon="💿"
          color={diskColor}
        />
        <MetricCard title="Uptime" value={formatUptime(metrics.uptime)} unit="" icon="⏱️" color="blue" />
      </div>

      {metrics.cpu.temperature > 0 && (
        <div className="mb-4">
          <MetricCard
            title="CPU Temperature"
            value={metrics.cpu.temperature}
            unit="°C"
            icon="🌡️"
            color={getPercentColor(metrics.cpu.temperature, [50, 70])}
          />
        </div>
      )}

      {gpu.available ? (
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
            🎮 GPU Monitor
            {gpu.isJetson && <span className="text-green-400 text-sm">(Jetson)</span>}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              title="GPU Usage"
              value={gpu.usage}
              unit="%"
              percentage={gpu.usage}
              icon="⚡"
              color={gpuUsageColor}
            />
            <MetricCard
              title="GPU Temperature"
              value={gpu.temperature}
              unit="°C"
              icon="🌡️"
              color={getPercentColor(gpu.temperature, [65, 80])}
            />
            {gpu.memory.total > 0 && (
              <MetricCard
                title="GPU Memory"
                value={gpu.memory.used}
                unit={`GB / ${gpu.memory.total}GB`}
                percentage={gpu.memory.percentage}
                icon="🧠"
                color={getPercentColor(gpu.memory.percentage, [70, 85])}
              />
            )}
            {gpu.power > 0 && (
              <MetricCard
                title="GPU Power"
                value={gpu.power}
                unit="W"
                icon="⚡"
                color={getPercentColor(gpu.power, [100, 200])}
              />
            )}
          </div>
          <div className="mt-4 p-4 bg-gray-700 rounded-lg">
            <h4 className="text-lg font-semibold text-white mb-2">GPU Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-300">Name:</span>
                <div className="text-white font-medium">{gpu.name}</div>
              </div>
              {gpu.driver && (
                <div>
                  <span className="text-gray-300">Driver:</span>
                  <div className="text-white font-medium">{gpu.driver}</div>
                </div>
              )}
              {gpu.clock > 0 && (
                <div>
                  <span className="text-gray-300">Clock:</span>
                  <div className="text-white font-medium">{gpu.clock} MHz</div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-6 p-4 bg-gray-700 rounded-lg border border-gray-600">
          <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">🎮 GPU Monitor</h3>
          <p className="text-gray-400">No GPU detected or GPU monitoring not available</p>
          <p className="text-gray-500 text-sm mt-1">
            For Jetson devices: ensure GPU support is enabled. For NVIDIA GPUs: install nvidia-smi.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 bg-gray-700 rounded-lg">
          <h3 className="text-lg font-semibold text-white mb-2">Network</h3>
          <div className="space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-300">RX:</span>
              <span className="text-white">{metrics.network.rx} MB</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">TX:</span>
              <span className="text-white">{metrics.network.tx} MB</span>
            </div>
          </div>
        </div>

        {systemInfo && (
          <div className="p-4 bg-gray-700 rounded-lg">
            <h3 className="text-lg font-semibold text-white mb-2">System Info</h3>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-300">OS:</span>
                <span className="text-white">{systemInfo.os.distro}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">CPU:</span>
                <span className="text-white">{systemInfo.cpu.cores} cores</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-300">Node:</span>
                <span className="text-white">v{systemInfo.node}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemMonitor;
